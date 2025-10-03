import { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { TeamMemoryService } from '../services/database';
import { AIService } from '../services/ai';

const createNoteSchema = z.object({
  title: z.string().optional(),
  content: z.string().min(1),
  tags: z.array(z.string()).optional(),
  priority: z.enum(['low', 'medium', 'high']).optional(),
  user_id: z.string().uuid(),
  team_id: z.string().uuid(),
});

const updateNoteStatusSchema = z.object({
  note_id: z.string().uuid(),
  status: z.enum(['active', 'archived', 'needs_attention']),
});

const createSuggestionSchema = z.object({
  note_id: z.string().uuid(),
  user_id: z.string().uuid(),
  suggestion_type: z.string(),
  reason: z.string(),
});

export default async function memoryRoutes(app: FastifyInstance) {
  // Create a team note
  app.post('/memory/notes', async (req, reply) => {
    try {
      const parsed = createNoteSchema.safeParse(req.body);
      if (!parsed.success) {
        return reply.code(400).send({ error: parsed.error.flatten() });
      }

      const note = await TeamMemoryService.createNote(parsed.data);
      return reply.code(201).send(note);
    } catch (error) {
      app.log.error(error);
      return reply.code(500).send({ error: 'Failed to create note' });
    }
  });

  // Get team notes
  app.get('/memory/notes/:teamId', async (req, reply) => {
    try {
      const { teamId } = req.params as { teamId: string };
      const { status } = req.query as { status?: string };
      
      const notes = await TeamMemoryService.findNotesByTeam(teamId, status);
      return reply.send(notes);
    } catch (error) {
      app.log.error(error);
      return reply.code(500).send({ error: 'Failed to fetch team notes' });
    }
  });

  // Get user notes
  app.get('/memory/notes/user/:userId', async (req, reply) => {
    try {
      const { userId } = req.params as { userId: string };
      const notes = await TeamMemoryService.findNotesByUser(userId);
      return reply.send(notes);
    } catch (error) {
      app.log.error(error);
      return reply.code(500).send({ error: 'Failed to fetch user notes' });
    }
  });

  // Update note status
  app.put('/memory/notes/status', async (req, reply) => {
    try {
      const parsed = updateNoteStatusSchema.safeParse(req.body);
      if (!parsed.success) {
        return reply.code(400).send({ error: parsed.error.flatten() });
      }

      const { note_id, status } = parsed.data;
      const note = await TeamMemoryService.updateNoteStatus(note_id, status);
      
      return reply.send(note);
    } catch (error) {
      app.log.error(error);
      return reply.code(500).send({ error: 'Failed to update note status' });
    }
  });

  // Create a suggestion for a note
  app.post('/memory/suggestions', async (req, reply) => {
    try {
      const parsed = createSuggestionSchema.safeParse(req.body);
      if (!parsed.success) {
        return reply.code(400).send({ error: parsed.error.flatten() });
      }

      const suggestion = await TeamMemoryService.createSuggestion(parsed.data);
      return reply.code(201).send(suggestion);
    } catch (error) {
      app.log.error(error);
      return reply.code(500).send({ error: 'Failed to create suggestion' });
    }
  });

  // Get suggestions for a user
  app.get('/memory/suggestions/:userId', async (req, reply) => {
    try {
      const { userId } = req.params as { userId: string };
      const suggestions = await TeamMemoryService.findSuggestionsByUser(userId);
      return reply.send(suggestions);
    } catch (error) {
      app.log.error(error);
      return reply.code(500).send({ error: 'Failed to fetch suggestions' });
    }
  });

  // Analyze team notes and generate suggestions
  app.post('/memory/analyze/:teamId', async (req, reply) => {
    try {
      const { teamId } = req.params as { teamId: string };
      
      // Get all active notes for the team
      const notes = await TeamMemoryService.findNotesByTeam(teamId, 'active');
      
      if (notes.length === 0) {
        return reply.send({
          message: 'No active notes found for analysis',
          suggestions: [],
        });
      }

      // Use AI to analyze notes and generate suggestions
      const aiService = new AIService();
      const aiSuggestions = await aiService.analyzeTeamNotes(
        notes.map(note => ({
          id: note.id,
          title: note.title,
          content: note.content,
          tags: note.tags,
          created_at: note.created_at,
        }))
      );

      // Create suggestions in database
      const suggestions = [];
      for (const aiSuggestion of aiSuggestions) {
        if (aiSuggestion.confidence > 0.6) { // Only create high-confidence suggestions
          try {
            const suggestion = await TeamMemoryService.createSuggestion({
              note_id: aiSuggestion.note_id,
              user_id: notes.find(n => n.id === aiSuggestion.note_id)?.user_id || '',
              suggestion_type: aiSuggestion.suggestion_type,
              reason: aiSuggestion.reason,
            });
            suggestions.push(suggestion);
          } catch (error) {
            app.log.error(error, 'Failed to create suggestion');
          }
        }
      }

      return reply.send({
        message: `Analyzed ${notes.length} notes and generated ${suggestions.length} suggestions`,
        suggestions: suggestions.map(s => ({
          id: s.id,
          note_id: s.note_id,
          suggestion_type: s.suggestion_type,
          reason: s.reason,
          created_at: s.created_at,
        })),
      });
    } catch (error) {
      app.log.error(error);
      return reply.code(500).send({ error: 'Failed to analyze team notes' });
    }
  });

  // Search team notes
  app.get('/memory/search/:teamId', async (req, reply) => {
    try {
      const { teamId } = req.params as { teamId: string };
      const { q: searchTerm, tags } = req.query as { q?: string; tags?: string };
      
      if (!searchTerm && !tags) {
        return reply.code(400).send({ error: 'Search term or tags are required' });
      }

      // Get all notes for the team
      const allNotes = await TeamMemoryService.findNotesByTeam(teamId);
      
      let filteredNotes = allNotes;
      
      // Filter by search term
      if (searchTerm) {
        filteredNotes = filteredNotes.filter(note => 
          note.content.toLowerCase().includes(searchTerm.toLowerCase()) ||
          (note.title && note.title.toLowerCase().includes(searchTerm.toLowerCase()))
        );
      }
      
      // Filter by tags
      if (tags) {
        const tagArray = tags.split(',').map(tag => tag.trim());
        filteredNotes = filteredNotes.filter(note => 
          note.tags && note.tags.some(tag => tagArray.includes(tag))
        );
      }

      return reply.send({
        query: searchTerm,
        tags: tags ? tags.split(',').map(tag => tag.trim()) : undefined,
        results: filteredNotes.map(note => ({
          id: note.id,
          title: note.title,
          content: note.content,
          tags: note.tags,
          priority: note.priority,
          status: note.status,
          created_at: note.created_at,
        })),
      });
    } catch (error) {
      app.log.error(error);
      return reply.code(500).send({ error: 'Failed to search notes' });
    }
  });

  // Get note statistics for a team
  app.get('/memory/stats/:teamId', async (req, reply) => {
    try {
      const { teamId } = req.params as { teamId: string };
      
      const allNotes = await TeamMemoryService.findNotesByTeam(teamId);
      
      const stats = {
        total_notes: allNotes.length,
        active_notes: allNotes.filter(n => n.status === 'active').length,
        archived_notes: allNotes.filter(n => n.status === 'archived').length,
        needs_attention: allNotes.filter(n => n.status === 'needs_attention').length,
        priority_breakdown: {
          high: allNotes.filter(n => n.priority === 'high').length,
          medium: allNotes.filter(n => n.priority === 'medium').length,
          low: allNotes.filter(n => n.priority === 'low').length,
        },
        recent_notes: allNotes
          .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
          .slice(0, 5)
          .map(note => ({
            id: note.id,
            title: note.title,
            created_at: note.created_at,
          })),
      };

      return reply.send(stats);
    } catch (error) {
      app.log.error(error);
      return reply.code(500).send({ error: 'Failed to fetch note statistics' });
    }
  });
}
