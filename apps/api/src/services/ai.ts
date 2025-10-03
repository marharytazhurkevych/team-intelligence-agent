import OpenAI from 'openai';
import { z } from 'zod';

const envSchema = z.object({
  OPENAI_API_KEY: z.string(),
});

const env = envSchema.parse(process.env);

export interface AIResponse {
  answer: string;
  confidence: number;
  citations: Array<{
    content: string;
    relevance_score: number;
    block_id: string;
  }>;
  suggestions?: string[];
}

export class AIService {
  private client: OpenAI;

  constructor() {
    this.client = new OpenAI({
      apiKey: env.OPENAI_API_KEY,
    });
  }

  // Answer a question based on knowledge base
  async answerQuestion(
    question: string,
    relevantBlocks: Array<{
      id: string;
      content: string;
      page_title: string;
    }>
  ): Promise<AIResponse> {
    try {
      // Prepare context from relevant blocks
      const context = relevantBlocks
        .map((block, index) => `[${index + 1}] ${block.content}`)
        .join('\n\n');

      const systemPrompt = `You are a helpful assistant that answers questions based on the provided knowledge base. 

Rules:
1. Only answer based on the provided context
2. If the information is not in the context, say "I don't have enough information to answer this question"
3. Provide specific citations by referencing the block numbers [1], [2], etc.
4. Give a confidence score from 0.0 to 1.0 based on how certain you are
5. If the answer is incomplete, suggest what additional information might be helpful

Context:
${context}

Question: ${question}

Please respond in JSON format:
{
  "answer": "your answer here",
  "confidence": 0.85,
  "citations": [1, 2],
  "suggestions": ["suggestion1", "suggestion2"]
}`;

      const response = await this.client.chat.completions.create({
        model: 'gpt-4',
        messages: [
          {
            role: 'system',
            content: systemPrompt,
          },
        ],
        temperature: 0.1,
        max_tokens: 1000,
      });

      const content = response.choices[0]?.message?.content;
      if (!content) {
        throw new Error('No response from AI');
      }

      // Parse JSON response
      const aiResponse = JSON.parse(content);
      
      // Map citations to actual blocks
      const citations = aiResponse.citations?.map((citationIndex: number) => {
        const block = relevantBlocks[citationIndex - 1];
        return {
          content: block?.content || '',
          relevance_score: 0.8, // Default relevance score
          block_id: block?.id || '',
        };
      }) || [];

      return {
        answer: aiResponse.answer,
        confidence: aiResponse.confidence || 0.5,
        citations,
        suggestions: aiResponse.suggestions || [],
      };
    } catch (error) {
      console.error('Error in AI service:', error);
      
      // Fallback response
      return {
        answer: "I'm sorry, I encountered an error while processing your question. Please try again.",
        confidence: 0.0,
        citations: [],
        suggestions: ['Try rephrasing your question', 'Check if the information exists in your knowledge base'],
      };
    }
  }

  // Generate learning module content
  async generateLearningContent(
    title: string,
    description: string,
    duration: number,
    prerequisites: string[] = []
  ): Promise<{
    content: string;
    quiz_questions: Array<{
      question: string;
      options: string[];
      correct_answer: string;
      explanation: string;
    }>;
  }> {
    try {
      const systemPrompt = `You are an expert learning content creator. Create educational content for a learning module.

Module Details:
- Title: ${title}
- Description: ${description}
- Duration: ${duration} minutes
- Prerequisites: ${prerequisites.join(', ') || 'None'}

Please create:
1. Comprehensive learning content (suitable for ${duration} minutes of reading)
2. 3-5 quiz questions with multiple choice answers

Respond in JSON format:
{
  "content": "detailed learning content here...",
  "quiz_questions": [
    {
      "question": "What is...?",
      "options": ["Option A", "Option B", "Option C", "Option D"],
      "correct_answer": "Option A",
      "explanation": "Explanation of why this is correct..."
    }
  ]
}`;

      const response = await this.client.chat.completions.create({
        model: 'gpt-4',
        messages: [
          {
            role: 'system',
            content: systemPrompt,
          },
        ],
        temperature: 0.7,
        max_tokens: 2000,
      });

      const content = response.choices[0]?.message?.content;
      if (!content) {
        throw new Error('No response from AI');
      }

      return JSON.parse(content);
    } catch (error) {
      console.error('Error generating learning content:', error);
      throw error;
    }
  }

  // Analyze team notes and generate suggestions
  async analyzeTeamNotes(notes: Array<{
    id: string;
    title?: string;
    content: string;
    tags?: string[];
    created_at: Date;
  }>): Promise<Array<{
    note_id: string;
    suggestion_type: 'revisit' | 'archive' | 'develop' | 'connect';
    reason: string;
    confidence: number;
  }>> {
    try {
      const notesText = notes
        .map((note, index) => `[${index + 1}] ${note.title || 'Untitled'}: ${note.content}`)
        .join('\n\n');

      const systemPrompt = `You are a team productivity assistant. Analyze these team notes and suggest actions.

Notes:
${notesText}

For each note, suggest one of these actions:
- "revisit": The note contains important information that should be reviewed
- "archive": The note is outdated or no longer relevant
- "develop": The note contains a good idea that should be expanded
- "connect": The note relates to other topics and should be connected

Respond in JSON format:
[
  {
    "note_id": "note_id_here",
    "suggestion_type": "revisit",
    "reason": "explanation of why this suggestion",
    "confidence": 0.8
  }
]`;

      const response = await this.client.chat.completions.create({
        model: 'gpt-4',
        messages: [
          {
            role: 'system',
            content: systemPrompt,
          },
        ],
        temperature: 0.3,
        max_tokens: 1500,
      });

      const content = response.choices[0]?.message?.content;
      if (!content) {
        throw new Error('No response from AI');
      }

      return JSON.parse(content);
    } catch (error) {
      console.error('Error analyzing team notes:', error);
      return [];
    }
  }

  // Generate personalized learning recommendations
  async generateLearningRecommendations(
    userGoals: string[],
    completedModules: string[],
    availableModules: Array<{
      id: string;
      title: string;
      description?: string;
      prerequisites?: string[];
    }>
  ): Promise<Array<{
    module_id: string;
    reason: string;
    priority: 'high' | 'medium' | 'low';
  }>> {
    try {
      const systemPrompt = `You are a learning recommendation engine. Based on user goals and completed modules, recommend next learning modules.

User Goals: ${userGoals.join(', ')}
Completed Modules: ${completedModules.join(', ')}
Available Modules: ${availableModules.map(m => `${m.title}: ${m.description || ''}`).join('\n')}

Recommend modules in order of priority. Consider:
1. Alignment with user goals
2. Prerequisites (user should have completed required modules)
3. Logical learning progression

Respond in JSON format:
[
  {
    "module_id": "module_id_here",
    "reason": "explanation of why this module is recommended",
    "priority": "high"
  }
]`;

      const response = await this.client.chat.completions.create({
        model: 'gpt-4',
        messages: [
          {
            role: 'system',
            content: systemPrompt,
          },
        ],
        temperature: 0.5,
        max_tokens: 1000,
      });

      const content = response.choices[0]?.message?.content;
      if (!content) {
        throw new Error('No response from AI');
      }

      return JSON.parse(content);
    } catch (error) {
      console.error('Error generating learning recommendations:', error);
      return [];
    }
  }
}
