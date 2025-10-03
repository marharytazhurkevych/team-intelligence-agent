import { query, transaction } from '../database/connection';
import {
  Team,
  User,
  KnowledgePage,
  KnowledgeBlock,
  QAQuery,
  QACitation,
  LearningModule,
  LearningQuiz,
  UserLearningProgress,
  UserQuizAttempt,
  TeamNote,
  NoteSuggestion,
  CreateTeamRequest,
  CreateUserRequest,
  CreateNoteRequest,
  CreateLearningModuleRequest,
  StartLearningRequest,
  SubmitQuizAnswerRequest
} from '../types/database';

// Team operations
export class TeamService {
  static async create(data: CreateTeamRequest): Promise<Team> {
    const result = await query<Team>(
      'INSERT INTO teams (name, notion_workspace_id) VALUES ($1, $2) RETURNING *',
      [data.name, data.notion_workspace_id]
    );
    return result[0];
  }

  static async findById(id: string): Promise<Team | null> {
    const result = await query<Team>('SELECT * FROM teams WHERE id = $1', [id]);
    return result[0] || null;
  }

  static async findAll(): Promise<Team[]> {
    return await query<Team>('SELECT * FROM teams ORDER BY created_at DESC');
  }
}

// User operations
export class UserService {
  static async create(data: CreateUserRequest): Promise<User> {
    const result = await query<User>(
      'INSERT INTO users (email, name, team_id, role, learning_goals) VALUES ($1, $2, $3, $4, $5) RETURNING *',
      [data.email, data.name, data.team_id, data.role, data.learning_goals]
    );
    return result[0];
  }

  static async findById(id: string): Promise<User | null> {
    const result = await query<User>('SELECT * FROM users WHERE id = $1', [id]);
    return result[0] || null;
  }

  static async findByEmail(email: string): Promise<User | null> {
    const result = await query<User>('SELECT * FROM users WHERE email = $1', [email]);
    return result[0] || null;
  }

  static async findByTeam(teamId: string): Promise<User[]> {
    return await query<User>('SELECT * FROM users WHERE team_id = $1 ORDER BY created_at DESC', [teamId]);
  }
}

// Knowledge operations
export class KnowledgeService {
  static async createPage(data: Omit<KnowledgePage, 'id' | 'created_at' | 'updated_at'>): Promise<KnowledgePage> {
    const result = await query<KnowledgePage>(
      'INSERT INTO knowledge_pages (notion_page_id, title, content, url, team_id) VALUES ($1, $2, $3, $4, $5) RETURNING *',
      [data.notion_page_id, data.title, data.content, data.url, data.team_id]
    );
    return result[0];
  }

  static async createBlock(data: Omit<KnowledgeBlock, 'id' | 'created_at' | 'updated_at'>): Promise<KnowledgeBlock> {
    const result = await query<KnowledgeBlock>(
      'INSERT INTO knowledge_blocks (notion_block_id, page_id, block_type, content, position) VALUES ($1, $2, $3, $4, $5) RETURNING *',
      [data.notion_block_id, data.page_id, data.block_type, data.content, data.position]
    );
    return result[0];
  }

  static async findPagesByTeam(teamId: string): Promise<KnowledgePage[]> {
    return await query<KnowledgePage>(
      'SELECT * FROM knowledge_pages WHERE team_id = $1 ORDER BY updated_at DESC',
      [teamId]
    );
  }

  static async findBlocksByPage(pageId: string): Promise<KnowledgeBlock[]> {
    return await query<KnowledgeBlock>(
      'SELECT * FROM knowledge_blocks WHERE page_id = $1 ORDER BY position ASC',
      [pageId]
    );
  }

  static async searchContent(teamId: string, searchTerm: string): Promise<Array<KnowledgeBlock & { page_title: string }>> {
    return await query<KnowledgeBlock & { page_title: string }>(
      `SELECT kb.*, kp.title as page_title 
       FROM knowledge_blocks kb 
       JOIN knowledge_pages kp ON kb.page_id = kp.id 
       WHERE kp.team_id = $1 AND to_tsvector('english', kb.content) @@ plainto_tsquery('english', $2)
       ORDER BY ts_rank(to_tsvector('english', kb.content), plainto_tsquery('english', $2)) DESC`,
      [teamId, searchTerm]
    );
  }
}

// Q&A operations
export class QAService {
  static async createQuery(data: Omit<QAQuery, 'id' | 'created_at'>): Promise<QAQuery> {
    const result = await query<QAQuery>(
      'INSERT INTO qa_queries (user_id, team_id, question, answer, confidence_score) VALUES ($1, $2, $3, $4, $5) RETURNING *',
      [data.user_id, data.team_id, data.question, data.answer, data.confidence_score]
    );
    return result[0];
  }

  static async createCitation(data: Omit<QACitation, 'id' | 'created_at'>): Promise<QACitation> {
    const result = await query<QACitation>(
      'INSERT INTO qa_citations (query_id, block_id, relevance_score) VALUES ($1, $2, $3) RETURNING *',
      [data.query_id, data.block_id, data.relevance_score]
    );
    return result[0];
  }

  static async findQueriesByTeam(teamId: string, limit = 50): Promise<QAQuery[]> {
    return await query<QAQuery>(
      'SELECT * FROM qa_queries WHERE team_id = $1 ORDER BY created_at DESC LIMIT $2',
      [teamId, limit]
    );
  }

  static async findCitationsByQuery(queryId: string): Promise<Array<QACitation & { block_content: string; page_title: string }>> {
    return await query<QACitation & { block_content: string; page_title: string }>(
      `SELECT qc.*, kb.content as block_content, kp.title as page_title
       FROM qa_citations qc
       JOIN knowledge_blocks kb ON qc.block_id = kb.id
       JOIN knowledge_pages kp ON kb.page_id = kp.id
       WHERE qc.query_id = $1
       ORDER BY qc.relevance_score DESC`,
      [queryId]
    );
  }
}

// Learning operations
export class LearningService {
  static async createModule(data: CreateLearningModuleRequest): Promise<LearningModule> {
    const result = await query<LearningModule>(
      'INSERT INTO learning_modules (title, description, duration_minutes, content, prerequisites, team_id) VALUES ($1, $2, $3, $4, $5, $6) RETURNING *',
      [data.title, data.description, data.duration_minutes, data.content, data.prerequisites, data.team_id]
    );
    return result[0];
  }

  static async createQuiz(data: Omit<LearningQuiz, 'id' | 'created_at'>): Promise<LearningQuiz> {
    const result = await query<LearningQuiz>(
      'INSERT INTO learning_quizzes (module_id, question, options, correct_answer, explanation) VALUES ($1, $2, $3, $4, $5) RETURNING *',
      [data.module_id, data.question, data.options, data.correct_answer, data.explanation]
    );
    return result[0];
  }

  static async findModulesByTeam(teamId: string): Promise<LearningModule[]> {
    return await query<LearningModule>(
      'SELECT * FROM learning_modules WHERE team_id = $1 ORDER BY created_at DESC',
      [teamId]
    );
  }

  static async findQuizzesByModule(moduleId: string): Promise<LearningQuiz[]> {
    return await query<LearningQuiz>(
      'SELECT * FROM learning_quizzes WHERE module_id = $1 ORDER BY created_at ASC',
      [moduleId]
    );
  }

  static async startLearning(data: StartLearningRequest): Promise<UserLearningProgress> {
    const result = await query<UserLearningProgress>(
      `INSERT INTO user_learning_progress (user_id, module_id, status, started_at) 
       VALUES ($1, $2, 'in_progress', NOW()) 
       ON CONFLICT (user_id, module_id) 
       DO UPDATE SET status = 'in_progress', started_at = NOW(), updated_at = NOW()
       RETURNING *`,
      [data.user_id, data.module_id]
    );
    return result[0];
  }

  static async updateProgress(userId: string, moduleId: string, progress: number): Promise<UserLearningProgress> {
    const result = await query<UserLearningProgress>(
      `UPDATE user_learning_progress 
       SET progress_percentage = $3, updated_at = NOW()
       WHERE user_id = $1 AND module_id = $2
       RETURNING *`,
      [userId, moduleId, progress]
    );
    return result[0];
  }

  static async completeModule(userId: string, moduleId: string): Promise<UserLearningProgress> {
    const result = await query<UserLearningProgress>(
      `UPDATE user_learning_progress 
       SET status = 'completed', progress_percentage = 100, completed_at = NOW(), updated_at = NOW()
       WHERE user_id = $1 AND module_id = $2
       RETURNING *`,
      [userId, moduleId]
    );
    return result[0];
  }

  static async submitQuizAnswer(data: SubmitQuizAnswerRequest): Promise<UserQuizAttempt> {
    // Get the correct answer first
    const quiz = await query<LearningQuiz>('SELECT correct_answer FROM learning_quizzes WHERE id = $1', [data.quiz_id]);
    const isCorrect = quiz[0]?.correct_answer === data.answer;

    const result = await query<UserQuizAttempt>(
      'INSERT INTO user_quiz_attempts (user_id, quiz_id, answer, is_correct) VALUES ($1, $2, $3, $4) RETURNING *',
      [data.user_id, data.quiz_id, data.answer, isCorrect]
    );
    return result[0];
  }

  static async getUserProgress(userId: string): Promise<UserLearningProgress[]> {
    return await query<UserLearningProgress>(
      'SELECT * FROM user_learning_progress WHERE user_id = $1 ORDER BY updated_at DESC',
      [userId]
    );
  }
}

// Team Memory operations
export class TeamMemoryService {
  static async createNote(data: CreateNoteRequest): Promise<TeamNote> {
    const result = await query<TeamNote>(
      'INSERT INTO team_notes (title, content, tags, priority, user_id, team_id) VALUES ($1, $2, $3, $4, $5, $6) RETURNING *',
      [data.title, data.content, data.tags, data.priority, data.user_id, data.team_id]
    );
    return result[0];
  }

  static async findNotesByTeam(teamId: string, status?: string): Promise<TeamNote[]> {
    let query_text = 'SELECT * FROM team_notes WHERE team_id = $1';
    const params = [teamId];
    
    if (status) {
      query_text += ' AND status = $2';
      params.push(status);
    }
    
    query_text += ' ORDER BY created_at DESC';
    
    return await query<TeamNote>(query_text, params);
  }

  static async findNotesByUser(userId: string): Promise<TeamNote[]> {
    return await query<TeamNote>(
      'SELECT * FROM team_notes WHERE user_id = $1 ORDER BY created_at DESC',
      [userId]
    );
  }

  static async updateNoteStatus(noteId: string, status: string): Promise<TeamNote> {
    const result = await query<TeamNote>(
      'UPDATE team_notes SET status = $2, updated_at = NOW() WHERE id = $1 RETURNING *',
      [noteId, status]
    );
    return result[0];
  }

  static async createSuggestion(data: Omit<NoteSuggestion, 'id' | 'created_at'>): Promise<NoteSuggestion> {
    const result = await query<NoteSuggestion>(
      'INSERT INTO note_suggestions (note_id, user_id, suggestion_type, reason) VALUES ($1, $2, $3, $4) RETURNING *',
      [data.note_id, data.user_id, data.suggestion_type, data.reason]
    );
    return result[0];
  }

  static async findSuggestionsByUser(userId: string): Promise<Array<NoteSuggestion & { note_content: string; note_title: string }>> {
    return await query<NoteSuggestion & { note_content: string; note_title: string }>(
      `SELECT ns.*, tn.content as note_content, tn.title as note_title
       FROM note_suggestions ns
       JOIN team_notes tn ON ns.note_id = tn.id
       WHERE ns.user_id = $1
       ORDER BY ns.created_at DESC`,
      [userId]
    );
  }
}
