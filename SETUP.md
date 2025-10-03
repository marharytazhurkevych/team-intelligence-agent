# Team Intelligence Agent - Setup Instructions

## Environment Variables

Create a `.env` file in the project root with the following variables:

```bash
# Database
DATABASE_URL=postgresql://username:password@localhost:5432/team_intelligence_agent

# API Configuration
PORT=8080

# Notion API
NOTION_API_KEY=your_notion_api_key_here
NOTION_WORKSPACE_ID=your_workspace_id_here

# OpenAI API
OPENAI_API_KEY=your_openai_api_key_here

# Legacy APIs (from reputation guardian)
SERPAPI_API_KEY=your_serpapi_key_here
REDDIT_CLIENT_ID=your_reddit_client_id
REDDIT_CLIENT_SECRET=your_reddit_client_secret
REDDIT_USER_AGENT=team-intelligence-agent/0.1 by script
```

## Database Setup

1. Install PostgreSQL
2. Create a database:
   ```sql
   CREATE DATABASE team_intelligence_agent;
   ```
3. The application will automatically run migrations on startup

## API Keys Setup

### Notion API
1. Go to https://www.notion.so/my-integrations
2. Create a new integration
3. Copy the API key
4. Share your Notion workspace with the integration

### OpenAI API
1. Go to https://platform.openai.com/api-keys
2. Create a new API key
3. Copy the key to your .env file

## Installation

### Option 1: Local Development

```bash
# Install dependencies
npm install

# Start development server
npm run dev:api
```

### Option 2: Docker (Recommended)

```bash
# Start with Docker Compose
docker-compose up -d

# View logs
docker-compose logs -f api
```

## Testing the API

```bash
# Run the test script
node test-api.js
```

## API Endpoints

The API will be available at `http://localhost:8080`

### Core Endpoints
- `GET /health` - Health check
- `POST /api/v1/teams` - Create team
- `POST /api/v1/users` - Create user
- `POST /api/v1/qa/ask` - Ask question
- `POST /api/v1/learning/modules/generate` - Generate learning module
- `POST /api/v1/memory/notes` - Create team note

### Legacy Endpoints
- `POST /api/v1/ingest` - Legacy reputation monitoring (from original project)
