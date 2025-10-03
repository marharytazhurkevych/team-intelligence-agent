import { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { LearningService } from '../services/database';
import { AIService } from '../services/ai';

const createModuleSchema = z.object({
  title: z.string().min(1),
  description: z.string().optional(),
  duration_minutes: z.number().min(1).max(60),
  content: z.string().optional(),
  prerequisites: z.array(z.string()).optional(),
  team_id: z.string().uuid(),
});

const startLearningSchema = z.object({
  user_id: z.string().uuid(),
  module_id: z.string().uuid(),
});

const updateProgressSchema = z.object({
  user_id: z.string().uuid(),
  module_id: z.string().uuid(),
  progress: z.number().min(0).max(100),
});

const submitQuizSchema = z.object({
  user_id: z.string().uuid(),
  quiz_id: z.string().uuid(),
  answer: z.string(),
});

const generateModuleSchema = z.object({
  title: z.string().min(1),
  description: z.string().optional(),
  duration_minutes: z.number().min(1).max(60),
  prerequisites: z.array(z.string()).optional(),
  team_id: z.string().uuid(),
});

export default async function learningRoutes(app: FastifyInstance) {
  // Create a learning module
  app.post('/learning/modules', async (req, reply) => {
    try {
      const parsed = createModuleSchema.safeParse(req.body);
      if (!parsed.success) {
        return reply.code(400).send({ error: parsed.error.flatten() });
      }

      const module = await LearningService.createModule(parsed.data);
      return reply.code(201).send(module);
    } catch (error) {
      app.log.error(error);
      return reply.code(500).send({ error: 'Failed to create learning module' });
    }
  });

  // Generate learning module with AI
  app.post('/learning/modules/generate', async (req, reply) => {
    try {
      const parsed = generateModuleSchema.safeParse(req.body);
      if (!parsed.success) {
        return reply.code(400).send({ error: parsed.error.flatten() });
      }

      const { title, description, duration_minutes, prerequisites, team_id } = parsed.data;

      // Generate content with AI
      const aiService = new AIService();
      const generatedContent = await aiService.generateLearningContent(
        title,
        description || '',
        duration_minutes,
        prerequisites || []
      );

      // Create module with generated content
      const module = await LearningService.createModule({
        title,
        description,
        duration_minutes,
        content: generatedContent.content,
        prerequisites,
        team_id,
      });

      // Create quiz questions
      for (const quizData of generatedContent.quiz_questions) {
        await LearningService.createQuiz({
          module_id: module.id,
          question: quizData.question,
          options: quizData.options,
          correct_answer: quizData.correct_answer,
          explanation: quizData.explanation,
        });
      }

      return reply.code(201).send({
        ...module,
        quiz_count: generatedContent.quiz_questions.length,
      });
    } catch (error) {
      app.log.error(error);
      return reply.code(500).send({ error: 'Failed to generate learning module' });
    }
  });

  // Get learning modules for a team
  app.get('/learning/modules/:teamId', async (req, reply) => {
    try {
      const { teamId } = req.params as { teamId: string };
      const modules = await LearningService.findModulesByTeam(teamId);
      return reply.send(modules);
    } catch (error) {
      app.log.error(error);
      return reply.code(500).send({ error: 'Failed to fetch learning modules' });
    }
  });

  // Get learning module details with quizzes
  app.get('/learning/modules/:moduleId/details', async (req, reply) => {
    try {
      const { moduleId } = req.params as { moduleId: string };
      
      // Get module details
      const modules = await LearningService.findModulesByTeam(''); // This needs to be fixed
      const module = modules.find(m => m.id === moduleId);
      
      if (!module) {
        return reply.code(404).send({ error: 'Learning module not found' });
      }

      // Get quizzes
      const quizzes = await LearningService.findQuizzesByModule(moduleId);
      
      return reply.send({
        ...module,
        quizzes: quizzes.map(quiz => ({
          id: quiz.id,
          question: quiz.question,
          options: quiz.options,
          explanation: quiz.explanation,
        })),
      });
    } catch (error) {
      app.log.error(error);
      return reply.code(500).send({ error: 'Failed to fetch module details' });
    }
  });

  // Start learning a module
  app.post('/learning/start', async (req, reply) => {
    try {
      const parsed = startLearningSchema.safeParse(req.body);
      if (!parsed.success) {
        return reply.code(400).send({ error: parsed.error.flatten() });
      }

      const progress = await LearningService.startLearning(parsed.data);
      return reply.send(progress);
    } catch (error) {
      app.log.error(error);
      return reply.code(500).send({ error: 'Failed to start learning' });
    }
  });

  // Update learning progress
  app.put('/learning/progress', async (req, reply) => {
    try {
      const parsed = updateProgressSchema.safeParse(req.body);
      if (!parsed.success) {
        return reply.code(400).send({ error: parsed.error.flatten() });
      }

      const { user_id, module_id, progress } = parsed.data;
      const updatedProgress = await LearningService.updateProgress(user_id, module_id, progress);
      
      return reply.send(updatedProgress);
    } catch (error) {
      app.log.error(error);
      return reply.code(500).send({ error: 'Failed to update progress' });
    }
  });

  // Complete a module
  app.post('/learning/complete', async (req, reply) => {
    try {
      const parsed = startLearningSchema.safeParse(req.body);
      if (!parsed.success) {
        return reply.code(400).send({ error: parsed.error.flatten() });
      }

      const { user_id, module_id } = parsed.data;
      const progress = await LearningService.completeModule(user_id, module_id);
      
      return reply.send(progress);
    } catch (error) {
      app.log.error(error);
      return reply.code(500).send({ error: 'Failed to complete module' });
    }
  });

  // Submit quiz answer
  app.post('/learning/quiz/submit', async (req, reply) => {
    try {
      const parsed = submitQuizSchema.safeParse(req.body);
      if (!parsed.success) {
        return reply.code(400).send({ error: parsed.error.flatten() });
      }

      const attempt = await LearningService.submitQuizAnswer(parsed.data);
      return reply.send(attempt);
    } catch (error) {
      app.log.error(error);
      return reply.code(500).send({ error: 'Failed to submit quiz answer' });
    }
  });

  // Get user learning progress
  app.get('/learning/progress/:userId', async (req, reply) => {
    try {
      const { userId } = req.params as { userId: string };
      const progress = await LearningService.getUserProgress(userId);
      return reply.send(progress);
    } catch (error) {
      app.log.error(error);
      return reply.code(500).send({ error: 'Failed to fetch learning progress' });
    }
  });

  // Get learning recommendations for a user
  app.get('/learning/recommendations/:userId', async (req, reply) => {
    try {
      const { userId } = req.params as { userId: string };
      
      // Get user details and progress
      const progress = await LearningService.getUserProgress(userId);
      const completedModules = progress
        .filter(p => p.status === 'completed')
        .map(p => p.module_id);
      
      // Get all available modules (this needs to be improved)
      const allModules = await LearningService.findModulesByTeam(''); // This needs to be fixed
      
      // Generate recommendations with AI
      const aiService = new AIService();
      const recommendations = await aiService.generateLearningRecommendations(
        [], // User goals - this should come from user profile
        completedModules,
        allModules.map(m => ({
          id: m.id,
          title: m.title,
          description: m.description,
          prerequisites: m.prerequisites,
        }))
      );

      return reply.send(recommendations);
    } catch (error) {
      app.log.error(error);
      return reply.code(500).send({ error: 'Failed to generate recommendations' });
    }
  });
}
