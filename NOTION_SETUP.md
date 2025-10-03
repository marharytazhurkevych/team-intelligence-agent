# 📝 Налаштування Notion для Team Intelligence Agent

## 🔑 Крок 1: Отримання Notion API ключа

1. **Перейдіть на Notion Integrations:**
   - Відкрийте https://www.notion.so/my-integrations
   - Натисніть "New integration"

2. **Створіть інтеграцію:**
   - **Name**: Team Intelligence Agent
   - **Logo**: (опціонально)
   - **Associated workspace**: Виберіть ваш workspace
   - Натисніть "Submit"

3. **Скопіюйте API ключ:**
   - Після створення ви побачите "Internal Integration Token"
   - Скопіюйте цей ключ (починається з `secret_`)

## 🏢 Крок 2: Налаштування Workspace

1. **Поділіться сторінками з інтеграцією:**
   - Відкрийте будь-яку сторінку в Notion
   - Натисніть "Share" (праворуч вгорі)
   - Натисніть "Invite" та знайдіть вашу інтеграцію
   - Натисніть "Invite"

2. **Отримайте Workspace ID:**
   - Відкрийте будь-яку сторінку в Notion
   - URL виглядає так: `https://www.notion.so/your-workspace/Page-Name-abc123def456`
   - `your-workspace` - це ваш Workspace ID

## ⚙️ Крок 3: Оновлення .env файлу

Додайте до вашого `.env` файлу:

```bash
NOTION_API_KEY=secret_your_actual_api_key_here
NOTION_WORKSPACE_ID=your-workspace-id-here
```

## 🧪 Крок 4: Тестування підключення

```bash
# Запустіть тестовий скрипт
node test-notion.js
```

## 📚 Крок 5: Створення тестового контенту

Створіть в Notion кілька сторінок з інформацією:

1. **Сторінка "Проект"** - опис вашого проекту
2. **Сторінка "Процеси"** - як працює команда
3. **Сторінка "Політики"** - правила та процедури
4. **Сторінка "FAQ"** - часто задавані питання

## 🔄 Крок 6: Синхронізація з базою даних

Після налаштування API ключів:

1. Запустіть повну систему (не демо)
2. Створіть команду через API
3. Викличте endpoint синхронізації Notion
4. Тестуйте Knowledge Q&A з реальними даними
