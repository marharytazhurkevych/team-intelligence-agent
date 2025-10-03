# 🧠 Team Intelligence Agent

**Team Intelligence Agent** - це помічник, який перетворює хаос знань і думок на конкретні відповіді і кроки для людей і команди.

## 🎯 Основні функції

### 1. Knowledge Q&A (Обов'язковий)
- Запит про продукт/процес/політику → відповідь з чіткими посиланнями на Notion-сторінки/блоки
- Рівень впевненості для кожної відповіді
- Честне "не знаю" + релевантні підказки, якщо даних бракує
- Підтримка різноструктурованих даних з вкладеннями та зовнішніми посиланнями

### 2. SkillSmith - Персональне навчання (Додатковий)
- Короткі спринти з матеріалів education-бібліотеки (модулі ≤30 хв)
- Міні-квізи/практики після модулів
- Журнал прогресу
- Персоналізовані рекомендації

### 3. Team Memory Agent (Додатковий)
- Легка скринька ідей/нотаток (командний інбокс)
- Агент періодично повертає їх власникам/команді
- Аналіз актуальності: "це варто допиляти", "це втратило актуальність"
- З'єднання пов'язаних ідей

## 🏗️ Архітектура

```
Frontend (HTML/JS) 
    ↓
API Gateway (Fastify)
    ↓
Core Services:
- Knowledge Service (Q&A)
- Learning Service (SkillSmith) 
- Memory Service (Team Memory)
    ↓
External APIs:
- Notion API
- OpenAI API
    ↓
Database (PostgreSQL)
```

## 🚀 Швидкий старт

### 1. Встановлення залежностей

```bash
npm install
```

### 2. Налаштування бази даних

Створіть PostgreSQL базу даних:

```sql
CREATE DATABASE team_intelligence_agent;
```

### 3. Налаштування змінних середовища

Створіть файл `.env` в корені проекту:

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
```

### 4. Запуск сервера

```bash
npm run dev:api
```

API буде доступний на `http://localhost:8080`

### 5. Відкриття frontend

Відкрийте файл `frontend/index.html` у браузері або запустіть локальний сервер:

```bash
cd frontend
python -m http.server 8000
```

Frontend буде доступний на `http://localhost:8000`

## 📚 API Документація

### Команди та користувачі

#### Створити команду
```http
POST /api/v1/teams
Content-Type: application/json

{
  "name": "Моя команда",
  "notion_workspace_id": "optional_workspace_id"
}
```

#### Створити користувача
```http
POST /api/v1/users
Content-Type: application/json

{
  "email": "user@example.com",
  "name": "Іван Іванов",
  "team_id": "team_uuid",
  "role": "Developer",
  "learning_goals": ["React", "Node.js"]
}
```

### Knowledge Q&A

#### Задати питання
```http
POST /api/v1/qa/ask
Content-Type: application/json

{
  "question": "Як налаштувати CI/CD pipeline?",
  "user_id": "user_uuid",
  "team_id": "team_uuid"
}
```

#### Синхронізувати Notion workspace
```http
POST /api/v1/teams/{teamId}/sync-notion
```

### Навчання (SkillSmith)

#### Створити навчальний модуль з AI
```http
POST /api/v1/learning/modules/generate
Content-Type: application/json

{
  "title": "Основи React",
  "description": "Вивчення основ React",
  "duration_minutes": 30,
  "team_id": "team_uuid"
}
```

#### Почати навчання
```http
POST /api/v1/learning/start
Content-Type: application/json

{
  "user_id": "user_uuid",
  "module_id": "module_uuid"
}
```

### Team Memory

#### Створити нотатку
```http
POST /api/v1/memory/notes
Content-Type: application/json

{
  "title": "Ідея для нового функціоналу",
  "content": "Детальний опис ідеї...",
  "tags": ["ідея", "важливо"],
  "priority": "high",
  "user_id": "user_uuid",
  "team_id": "team_uuid"
}
```

#### Аналізувати нотатки команди
```http
POST /api/v1/memory/analyze/{teamId}
```

## 🔧 Налаштування API ключів

### Notion API
1. Перейдіть на https://www.notion.so/my-integrations
2. Створіть нову інтеграцію
3. Скопіюйте API ключ
4. Поділіться вашим Notion workspace з інтеграцією

### OpenAI API
1. Перейдіть на https://platform.openai.com/api-keys
2. Створіть новий API ключ
3. Скопіюйте ключ до вашого .env файлу

## 📊 База даних

Система автоматично створює та оновлює базу даних при запуску. Основні таблиці:

- `teams` - команди
- `users` - користувачі
- `knowledge_pages` - сторінки з Notion
- `knowledge_blocks` - блоки контенту
- `qa_queries` - запити та відповіді
- `learning_modules` - навчальні модулі
- `team_notes` - нотатки команди

## 🎨 Frontend

Frontend надає зручний веб-інтерфейс для:
- Задання питань та отримання відповідей
- Створення навчальних модулів
- Управління нотатками команди
- Налаштування команд та користувачів

## 🔄 Робочий процес

1. **Налаштування**: Створіть команду та користувачів
2. **Синхронізація**: Підключіть Notion workspace
3. **Knowledge Q&A**: Задавайте питання про ваші знання
4. **Навчання**: Створюйте та проходьте модулі
5. **Memory**: Зберігайте та аналізуйте ідеї команди

## 🚀 Переваги для бізнесу

- **Менше часу на "де це лежить?"** - швидкий пошук по базі знань
- **Швидший онбординг** - структуровані навчальні модулі
- **Постійний розвиток** - персоналізовані рекомендації
- **Жива пам'ять команди** - ідеї не зникають
- **Автоматизація** - AI аналіз та пропозиції

## 🛠️ Розробка

### Структура проекту
```
apps/
  api/
    src/
      database/     # База даних та міграції
      routes/       # API роути
      services/     # Бізнес-логіка
      types/        # TypeScript типи
frontend/           # Веб-інтерфейс
```

### Команди розробки
```bash
npm run dev:api     # Запуск API в режимі розробки
npm run build:api   # Збірка API
npm run start:api   # Запуск продакшн API
```

## 📝 Ліцензія

MIT License

## 🤝 Внесок

Вітаються pull requests та issues для покращення системи!

---

**Team Intelligence Agent** - перетворює хаос знань у структуровані відповіді! 🧠✨
