// Database types for Team Intelligence Agent

export interface Team {
  id: string;
  name: string;
  notion_workspace_id?: string;
  created_at: Date;
  updated_at: Date;
}

export interface User {
  id: string;
  email: string;
  name: string;
  team_id: string;
  role?: string;
  learning_goals?: string[];
  created_at: Date;
  updated_at: Date;
}

export interface KnowledgePage {
  id: string;
  notion_page_id: string;
  title: string;
  content?: string;
  url?: string;
  team_id: string;
  last_synced_at: Date;
  created_at: Date;
  updated_at: Date;
}

export interface KnowledgeBlock {
  id: string;
  notion_block_id: string;
  page_id: string;
  block_type?: string;
  content?: string;
  position?: number;
  created_at: Date;
  updated_at: Date;
}

export interface QAQuery {
  id: string;
  user_id: string;
  team_id: string;
  question: string;
  answer?: string;
  confidence_score?: number;
  created_at: Date;
}

export interface QACitation {
  id: string;
  query_id: string;
  block_id: string;
  relevance_score?: number;
  created_at: Date;
}

export interface LearningModule {
  id: string;
  title: string;
  description?: string;
  duration_minutes: number;
  content?: string;
  prerequisites?: string[];
  team_id: string;
  created_at: Date;
  updated_at: Date;
}

export interface LearningQuiz {
  id: string;
  module_id: string;
  question: string;
  options?: any;
  correct_answer?: string;
  explanation?: string;
  created_at: Date;
}

export interface UserLearningProgress {
  id: string;
  user_id: string;
  module_id: string;
  status: 'not_started' | 'in_progress' | 'completed';
  progress_percentage: number;
  started_at?: Date;
  completed_at?: Date;
  created_at: Date;
  updated_at: Date;
}

export interface UserQuizAttempt {
  id: string;
  user_id: string;
  quiz_id: string;
  answer?: string;
  is_correct?: boolean;
  attempted_at: Date;
}

export interface TeamNote {
  id: string;
  user_id: string;
  team_id: string;
  title?: string;
  content: string;
  tags?: string[];
  status: 'active' | 'archived' | 'needs_attention';
  priority: 'low' | 'medium' | 'high';
  created_at: Date;
  updated_at: Date;
}

export interface NoteSuggestion {
  id: string;
  note_id: string;
  user_id: string;
  suggestion_type?: string;
  reason?: string;
  created_at: Date;
}

// Request/Response types
export interface CreateTeamRequest {
  name: string;
  notion_workspace_id?: string;
}

export interface CreateUserRequest {
  email: string;
  name: string;
  team_id: string;
  role?: string;
  learning_goals?: string[];
}

export interface AskQuestionRequest {
  question: string;
  user_id: string;
  team_id: string;
}

export interface AskQuestionResponse {
  answer: string;
  confidence_score: number;
  citations: Array<{
    block_id: string;
    content: string;
    relevance_score: number;
    notion_url?: string;
  }>;
  suggestions?: string[];
}

export interface CreateNoteRequest {
  title?: string;
  content: string;
  tags?: string[];
  priority?: 'low' | 'medium' | 'high';
  user_id: string;
  team_id: string;
}

export interface CreateLearningModuleRequest {
  title: string;
  description?: string;
  duration_minutes: number;
  content?: string;
  prerequisites?: string[];
  team_id: string;
}

export interface StartLearningRequest {
  user_id: string;
  module_id: string;
}

export interface SubmitQuizAnswerRequest {
  user_id: string;
  quiz_id: string;
  answer: string;
}
