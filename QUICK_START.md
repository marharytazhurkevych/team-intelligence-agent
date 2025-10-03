# 🚀 Швидкий старт з Notion

## ⚡ За 5 хвилин до робочої системи

### 1. Отримайте Notion API ключ (2 хвилини)

1. **Відкрийте**: https://www.notion.so/my-integrations
2. **Натисніть**: "New integration"
3. **Заповніть**:
   - Name: `Team Intelligence Agent`
   - Workspace: ваш workspace
4. **Скопіюйте** API ключ (починається з `secret_`)

### 2. Оновіть .env файл (30 секунд)

```bash
# Відкрийте .env файл та замініть:
NOTION_API_KEY=secret_your_actual_key_here
NOTION_WORKSPACE_ID=your-workspace-id
```

### 3. Поділіться сторінками (1 хвилина)

1. **Відкрийте** будь-яку сторінку в Notion
2. **Натисніть** "Share" (праворуч вгорі)
3. **Натисніть** "Invite"
4. **Знайдіть** "Team Intelligence Agent"
5. **Натисніть** "Invite"

### 4. Створіть тестовий контент (1 хвилина)

```bash
# Створіть тестові сторінки в Notion
node create-test-content.js
```

### 5. Синхронізуйте з базою даних (30 секунд)

```bash
# Запустіть PostgreSQL (якщо не запущений)
brew services start postgresql

# Створіть базу даних
createdb team_intelligence_agent

# Синхронізуйте Notion
node sync-notion.js team-123
```

### 6. Запустіть повну систему

```bash
# Зупиніть демо сервер
pkill -f "test-server.js"

# Запустіть повну систему
npm run dev:api
```

### 7. Тестуйте Knowledge Q&A!

1. **Відкрийте** frontend/index.html
2. **Створіть** команду та користувача
3. **Задайте** питання: "Як налаштувати CI/CD pipeline?"
4. **Отримайте** реальну відповідь з ваших Notion сторінок!

## 🎯 Що ви отримаєте

- ✅ **Реальні відповіді** з ваших Notion сторінок
- ✅ **Цитати** з конкретних блоків
- ✅ **Рівень впевненості** AI
- ✅ **Пропозиції** при відсутності інформації

## 🔧 Troubleshooting

### "NOTION_API_KEY not set"
- Перевірте .env файл
- Переконайтеся, що ключ починається з `secret_`

### "Unauthorized"
- Поділіться сторінками з інтеграцією
- Перевірте, чи інтеграція має доступ до workspace

### "No pages found"
- Створіть хоча б одну сторінку в Notion
- Поділіться нею з інтеграцією

## 🎉 Готово!

Тепер у вас є повнофункціональна система з реальними даними з Notion!
