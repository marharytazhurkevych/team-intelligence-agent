import { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { QAService, KnowledgeService } from '../services/database';
import { AIService } from '../services/ai';

const askQuestionSchema = z.object({
  question: z.string().min(1),
  user_id: z.string().uuid(),
  team_id: z.string().uuid(),
});

export default async function qaRoutes(app: FastifyInstance) {
  // Ask a question
  app.post('/qa/ask', async (req, reply) => {
    try {
      const parsed = askQuestionSchema.safeParse(req.body);
      if (!parsed.success) {
        return reply.code(400).send({ error: parsed.error.flatten() });
      }

      const { question, user_id, team_id } = parsed.data;

      // Search for relevant content in knowledge base
      const relevantBlocks = await KnowledgeService.searchContent(team_id, question);
      
      if (relevantBlocks.length === 0) {
        // No relevant content found
        const qaQuery = await QAService.createQuery({
          user_id,
          team_id,
          question,
          answer: "I don't have enough information in the knowledge base to answer this question. Please check if the information exists in your Notion workspace or try rephrasing your question.",
          confidence_score: 0.0,
        });

        return reply.send({
          answer: qaQuery.answer,
          confidence_score: qaQuery.confidence_score,
          citations: [],
          suggestions: [
            'Try rephrasing your question',
            'Check if the information exists in your Notion workspace',
            'Sync your Notion workspace to update the knowledge base',
          ],
        });
      }

      // Use AI to generate answer
      const aiService = new AIService();
      const aiResponse = await aiService.answerQuestion(
        question,
        relevantBlocks.map(block => ({
          id: block.id,
          content: block.content || '',
          page_title: block.page_title,
        }))
      );

      // Save the query and answer
      const qaQuery = await QAService.createQuery({
        user_id,
        team_id,
        question,
        answer: aiResponse.answer,
        confidence_score: aiResponse.confidence,
      });

      // Save citations
      for (const citation of aiResponse.citations) {
        if (citation.block_id) {
          await QAService.createCitation({
            query_id: qaQuery.id,
            block_id: citation.block_id,
            relevance_score: citation.relevance_score,
          });
        }
      }

      return reply.send({
        answer: aiResponse.answer,
        confidence_score: aiResponse.confidence,
        citations: aiResponse.citations.map(citation => ({
          block_id: citation.block_id,
          content: citation.content,
          relevance_score: citation.relevance_score,
        })),
        suggestions: aiResponse.suggestions,
      });
    } catch (error) {
      app.log.error(error);
      return reply.code(500).send({ error: 'Failed to process question' });
    }
  });

  // Get Q&A history for a team
  app.get('/qa/history/:teamId', async (req, reply) => {
    try {
      const { teamId } = req.params as { teamId: string };
      const limit = parseInt((req.query as any).limit || '50');
      
      const queries = await QAService.findQueriesByTeam(teamId, limit);
      
      // Get citations for each query
      const queriesWithCitations = await Promise.all(
        queries.map(async (query) => {
          const citations = await QAService.findCitationsByQuery(query.id);
          return {
            ...query,
            citations: citations.map(citation => ({
              block_id: citation.block_id,
              content: citation.block_content,
              page_title: citation.page_title,
              relevance_score: citation.relevance_score,
            })),
          };
        })
      );

      return reply.send(queriesWithCitations);
    } catch (error) {
      app.log.error(error);
      return reply.code(500).send({ error: 'Failed to fetch Q&A history' });
    }
  });

  // Get Q&A history for a specific user
  app.get('/qa/history/user/:userId', async (req, reply) => {
    try {
      const { userId } = req.params as { userId: string };
      const limit = parseInt((req.query as any).limit || '50');
      
      // Get all queries for the user
      const queries = await QAService.findQueriesByTeam('', limit); // This needs to be fixed
      const userQueries = queries.filter(q => q.user_id === userId);
      
      // Get citations for each query
      const queriesWithCitations = await Promise.all(
        userQueries.map(async (query) => {
          const citations = await QAService.findCitationsByQuery(query.id);
          return {
            ...query,
            citations: citations.map(citation => ({
              block_id: citation.block_id,
              content: citation.block_content,
              page_title: citation.page_title,
              relevance_score: citation.relevance_score,
            })),
          };
        })
      );

      return reply.send(queriesWithCitations);
    } catch (error) {
      app.log.error(error);
      return reply.code(500).send({ error: 'Failed to fetch user Q&A history' });
    }
  });

  // Search knowledge base
  app.get('/qa/search/:teamId', async (req, reply) => {
    try {
      const { teamId } = req.params as { teamId: string };
      const { q: searchTerm } = req.query as { q: string };
      
      if (!searchTerm) {
        return reply.code(400).send({ error: 'Search term is required' });
      }

      const results = await KnowledgeService.searchContent(teamId, searchTerm);
      
      return reply.send({
        query: searchTerm,
        results: results.map(result => ({
          block_id: result.id,
          content: result.content,
          page_title: result.page_title,
          block_type: result.block_type,
        })),
      });
    } catch (error) {
      app.log.error(error);
      return reply.code(500).send({ error: 'Failed to search knowledge base' });
    }
  });
}
