#!/usr/bin/env node

// Simple test server for Team Intelligence Agent demo
const http = require('http');
const url = require('url');

const PORT = 8080;

// Mock data for demonstration
const mockData = {
  teams: [
    {
      id: 'team-123',
      name: 'Demo Team',
      notion_workspace_id: 'demo-workspace',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    }
  ],
  users: [
    {
      id: 'user-123',
      email: 'demo@example.com',
      name: 'Demo User',
      team_id: 'team-123',
      role: 'Developer',
      learning_goals: ['React', 'Node.js'],
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    }
  ],
  modules: [
    {
      id: 'module-123',
      title: 'Основи React',
      description: 'Вивчення основ React для початківців',
      duration_minutes: 30,
      content: 'Це тестовий контент для модуля React...',
      team_id: 'team-123',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      quiz_count: 3
    }
  ],
  notes: [
    {
      id: 'note-123',
      title: 'Ідея для нового функціоналу',
      content: 'Додати темну тему до нашого додатку',
      tags: ['ідея', 'UI', 'важливо'],
      priority: 'high',
      status: 'active',
      user_id: 'user-123',
      team_id: 'team-123',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    }
  ]
};

const server = http.createServer((req, res) => {
  const parsedUrl = url.parse(req.url, true);
  const path = parsedUrl.pathname;
  const method = req.method;

  // Set CORS headers
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.setHeader('Content-Type', 'application/json');

  // Handle preflight requests
  if (method === 'OPTIONS') {
    res.writeHead(200);
    res.end();
    return;
  }

  // Health check
  if (path === '/health') {
    res.writeHead(200);
    res.end(JSON.stringify({ status: 'ok', message: 'Team Intelligence Agent Demo Server' }));
    return;
  }

  // API routes
  if (path.startsWith('/api/v1/')) {
    const apiPath = path.replace('/api/v1/', '');

    // Teams
    if (apiPath === 'teams' && method === 'POST') {
      const newTeam = {
        id: 'team-' + Date.now(),
        name: 'Demo Team ' + Date.now(),
        notion_workspace_id: 'demo-workspace',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };
      mockData.teams.push(newTeam);
      res.writeHead(201);
      res.end(JSON.stringify(newTeam));
      return;
    }

    if (apiPath === 'teams' && method === 'GET') {
      res.writeHead(200);
      res.end(JSON.stringify(mockData.teams));
      return;
    }

    // Users
    if (apiPath === 'users' && method === 'POST') {
      const newUser = {
        id: 'user-' + Date.now(),
        email: 'demo@example.com',
        name: 'Demo User',
        team_id: 'team-123',
        role: 'Developer',
        learning_goals: ['React', 'Node.js'],
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };
      mockData.users.push(newUser);
      res.writeHead(201);
      res.end(JSON.stringify(newUser));
      return;
    }

    // Q&A
    if (apiPath === 'qa/ask' && method === 'POST') {
      const response = {
        answer: "Це демонстраційна відповідь. У реальній системі тут була б відповідь на основі вашої бази знань з Notion.",
        confidence_score: 0.85,
        citations: [
          {
            block_id: 'block-123',
            content: 'Приклад цитати з вашої бази знань...',
            relevance_score: 0.9
          }
        ],
        suggestions: [
          'Синхронізуйте ваш Notion workspace для отримання реальних відповідей',
          'Спробуйте перефразувати ваше питання',
          'Перевірте, чи інформація існує в вашій базі знань'
        ]
      };
      res.writeHead(200);
      res.end(JSON.stringify(response));
      return;
    }

    // Learning modules
    if (apiPath === 'learning/modules/generate' && method === 'POST') {
      const newModule = {
        id: 'module-' + Date.now(),
        title: 'AI Generated Module',
        description: 'Модуль, створений за допомогою AI',
        duration_minutes: 30,
        content: 'Це AI-згенерований контент для навчального модуля...',
        team_id: 'team-123',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        quiz_count: 5
      };
      mockData.modules.push(newModule);
      res.writeHead(201);
      res.end(JSON.stringify(newModule));
      return;
    }

    // Team notes
    if (apiPath === 'memory/notes' && method === 'POST') {
      const newNote = {
        id: 'note-' + Date.now(),
        title: 'Demo Note',
        content: 'Це демонстраційна нотатка',
        tags: ['demo', 'test'],
        priority: 'medium',
        status: 'active',
        user_id: 'user-123',
        team_id: 'team-123',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };
      mockData.notes.push(newNote);
      res.writeHead(201);
      res.end(JSON.stringify(newNote));
      return;
    }

    // 404 for unknown API routes
    res.writeHead(404);
    res.end(JSON.stringify({ error: 'API endpoint not found' }));
    return;
  }

  // 404 for other routes
  res.writeHead(404);
  res.end(JSON.stringify({ error: 'Not found' }));
});

server.listen(PORT, () => {
  console.log(`🧠 Team Intelligence Agent Demo Server running on http://localhost:${PORT}`);
  console.log(`📊 Health check: http://localhost:${PORT}/health`);
  console.log(`🎯 API endpoints: http://localhost:${PORT}/api/v1/`);
  console.log('');
  console.log('🎉 Ready for demonstration!');
  console.log('💡 Open frontend/index.html in your browser to test the interface');
});

// Graceful shutdown
process.on('SIGINT', () => {
  console.log('\n🛑 Shutting down demo server...');
  server.close(() => {
    console.log('✅ Demo server stopped');
    process.exit(0);
  });
});
