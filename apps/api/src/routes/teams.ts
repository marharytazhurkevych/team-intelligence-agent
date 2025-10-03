import { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { TeamService, UserService } from '../services/database';
import { NotionService } from '../services/notion';

const createTeamSchema = z.object({
  name: z.string().min(1),
  notion_workspace_id: z.string().optional(),
});

const createUserSchema = z.object({
  email: z.string().email(),
  name: z.string().min(1),
  team_id: z.string().uuid(),
  role: z.string().optional(),
  learning_goals: z.array(z.string()).optional(),
});

const syncNotionSchema = z.object({
  team_id: z.string().uuid(),
});

export default async function teamRoutes(app: FastifyInstance) {
  // Create a new team
  app.post('/teams', async (req, reply) => {
    try {
      const parsed = createTeamSchema.safeParse(req.body);
      if (!parsed.success) {
        return reply.code(400).send({ error: parsed.error.flatten() });
      }

      const team = await TeamService.create(parsed.data);
      return reply.code(201).send(team);
    } catch (error) {
      app.log.error(error);
      return reply.code(500).send({ error: 'Failed to create team' });
    }
  });

  // Get all teams
  app.get('/teams', async (req, reply) => {
    try {
      const teams = await TeamService.findAll();
      return reply.send(teams);
    } catch (error) {
      app.log.error(error);
      return reply.code(500).send({ error: 'Failed to fetch teams' });
    }
  });

  // Get team by ID
  app.get('/teams/:id', async (req, reply) => {
    try {
      const { id } = req.params as { id: string };
      const team = await TeamService.findById(id);
      
      if (!team) {
        return reply.code(404).send({ error: 'Team not found' });
      }

      return reply.send(team);
    } catch (error) {
      app.log.error(error);
      return reply.code(500).send({ error: 'Failed to fetch team' });
    }
  });

  // Create a new user
  app.post('/users', async (req, reply) => {
    try {
      const parsed = createUserSchema.safeParse(req.body);
      if (!parsed.success) {
        return reply.code(400).send({ error: parsed.error.flatten() });
      }

      // Check if team exists
      const team = await TeamService.findById(parsed.data.team_id);
      if (!team) {
        return reply.code(404).send({ error: 'Team not found' });
      }

      const user = await UserService.create(parsed.data);
      return reply.code(201).send(user);
    } catch (error) {
      app.log.error(error);
      return reply.code(500).send({ error: 'Failed to create user' });
    }
  });

  // Get users by team
  app.get('/teams/:teamId/users', async (req, reply) => {
    try {
      const { teamId } = req.params as { teamId: string };
      const users = await UserService.findByTeam(teamId);
      return reply.send(users);
    } catch (error) {
      app.log.error(error);
      return reply.code(500).send({ error: 'Failed to fetch users' });
    }
  });

  // Get user by ID
  app.get('/users/:id', async (req, reply) => {
    try {
      const { id } = req.params as { id: string };
      const user = await UserService.findById(id);
      
      if (!user) {
        return reply.code(404).send({ error: 'User not found' });
      }

      return reply.send(user);
    } catch (error) {
      app.log.error(error);
      return reply.code(500).send({ error: 'Failed to fetch user' });
    }
  });

  // Sync Notion workspace
  app.post('/teams/:teamId/sync-notion', async (req, reply) => {
    try {
      const { teamId } = req.params as { teamId: string };
      
      // Check if team exists
      const team = await TeamService.findById(teamId);
      if (!team) {
        return reply.code(404).send({ error: 'Team not found' });
      }

      const notionService = new NotionService();
      const result = await notionService.syncWorkspaceToDatabase(teamId);
      
      return reply.send({
        message: 'Notion workspace synced successfully',
        ...result,
      });
    } catch (error) {
      app.log.error(error);
      return reply.code(500).send({ error: 'Failed to sync Notion workspace' });
    }
  });
}
