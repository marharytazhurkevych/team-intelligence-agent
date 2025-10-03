#!/usr/bin/env node

// Script to create test content in Notion for Team Intelligence Agent
const { Client } = require('@notionhq/client');
require('dotenv').config();

const notion = new Client({
    auth: process.env.NOTION_API_KEY,
});

async function createTestContent() {
    console.log('📝 Creating test content in Notion...\n');

    try {
        // Get workspace pages to find a parent page
        const response = await notion.search({
            filter: {
                property: 'object',
                value: 'page',
            },
            page_size: 1,
        });

        if (response.results.length === 0) {
            console.log('❌ No pages found in workspace. Please create at least one page first.');
            return;
        }

        const parentPage = response.results[0];
        console.log(`📄 Using parent page: ${getPageTitle(parentPage)}`);

        // Create test pages
        const testPages = [
            {
                title: 'Team Intelligence Agent - Проект',
                content: [
                    {
                        type: 'heading_1',
                        text: 'Про проект'
                    },
                    {
                        type: 'paragraph',
                        text: 'Team Intelligence Agent - це система для роботи зі знаннями команди. Вона допомагає перетворювати хаос знань у структуровані відповіді.'
                    },
                    {
                        type: 'heading_2',
                        text: 'Основні функції'
                    },
                    {
                        type: 'bulleted_list_item',
                        text: 'Knowledge Q&A - система запитань-відповідей з цитатами'
                    },
                    {
                        type: 'bulleted_list_item',
                        text: 'SkillSmith - персональне навчання з AI'
                    },
                    {
                        type: 'bulleted_list_item',
                        text: 'Team Memory Agent - скринька ідей та нотаток'
                    }
                ]
            },
            {
                title: 'Team Intelligence Agent - Процеси',
                content: [
                    {
                        type: 'heading_1',
                        text: 'Робочі процеси'
                    },
                    {
                        type: 'paragraph',
                        text: 'Опис того, як працює наша команда та які процеси ми використовуємо.'
                    },
                    {
                        type: 'heading_2',
                        text: 'Розробка'
                    },
                    {
                        type: 'numbered_list_item',
                        text: 'Планування спринту'
                    },
                    {
                        type: 'numbered_list_item',
                        text: 'Розробка функціоналу'
                    },
                    {
                        type: 'numbered_list_item',
                        text: 'Тестування'
                    },
                    {
                        type: 'numbered_list_item',
                        text: 'Деплой'
                    },
                    {
                        type: 'heading_2',
                        text: 'Code Review'
                    },
                    {
                        type: 'paragraph',
                        text: 'Всі зміни коду повинні пройти code review перед мерджем в основну гілку.'
                    }
                ]
            },
            {
                title: 'Team Intelligence Agent - FAQ',
                content: [
                    {
                        type: 'heading_1',
                        text: 'Часто задавані питання'
                    },
                    {
                        type: 'heading_2',
                        text: 'Як налаштувати CI/CD pipeline?'
                    },
                    {
                        type: 'paragraph',
                        text: 'Для налаштування CI/CD pipeline використовуємо GitHub Actions. Створіть файл .github/workflows/ci.yml з конфігурацією для вашого проекту.'
                    },
                    {
                        type: 'heading_2',
                        text: 'Як працювати з базою даних?'
                    },
                    {
                        type: 'paragraph',
                        text: 'Використовуємо PostgreSQL з міграціями. Всі зміни схеми повинні бути в міграціях.'
                    },
                    {
                        type: 'heading_2',
                        text: 'Як додати новий API endpoint?'
                    },
                    {
                        type: 'paragraph',
                        text: '1. Створіть роут в папці routes/ 2. Додайте валідацію з Zod 3. Реалізуйте бізнес-логіку 4. Додайте тести'
                    }
                ]
            }
        ];

        for (const pageData of testPages) {
            try {
                console.log(`📝 Creating page: ${pageData.title}`);
                
                // Create page
                const page = await notion.pages.create({
                    parent: {
                        page_id: parentPage.id
                    },
                    properties: {
                        title: {
                            title: [
                                {
                                    text: {
                                        content: pageData.title
                                    }
                                }
                            ]
                        }
                    }
                });

                // Add content blocks
                for (const blockData of pageData.content) {
                    await notion.blocks.children.append({
                        block_id: page.id,
                        children: [createBlock(blockData)]
                    });
                }

                console.log(`   ✅ Created: ${pageData.title}`);
                
            } catch (error) {
                console.error(`   ❌ Error creating page ${pageData.title}:`, error.message);
            }
        }

        console.log('\n🎉 Test content created successfully!');
        console.log('💡 You can now sync this content with: node sync-notion.js');

    } catch (error) {
        console.error('❌ Failed to create test content:', error.message);
    }
}

function getPageTitle(page) {
    if (!page.properties) return 'Untitled';

    const titleProperty = page.properties.title || 
                         page.properties.Name || 
                         page.properties['Page Title'] ||
                         Object.values(page.properties).find((prop) => 
                           prop.type === 'title'
                         );

    if (titleProperty && titleProperty.title) {
        return titleProperty.title.map(text => text.plain_text).join('');
    }

    return 'Untitled';
}

function createBlock(blockData) {
    const textContent = {
        type: 'text',
        text: {
            content: blockData.text
        }
    };

    switch (blockData.type) {
        case 'heading_1':
            return {
                type: 'heading_1',
                heading_1: {
                    rich_text: [textContent]
                }
            };
        case 'heading_2':
            return {
                type: 'heading_2',
                heading_2: {
                    rich_text: [textContent]
                }
            };
        case 'paragraph':
            return {
                type: 'paragraph',
                paragraph: {
                    rich_text: [textContent]
                }
            };
        case 'bulleted_list_item':
            return {
                type: 'bulleted_list_item',
                bulleted_list_item: {
                    rich_text: [textContent]
                }
            };
        case 'numbered_list_item':
            return {
                type: 'numbered_list_item',
                numbered_list_item: {
                    rich_text: [textContent]
                }
            };
        default:
            return {
                type: 'paragraph',
                paragraph: {
                    rich_text: [textContent]
                }
            };
    }
}

// Run the script
createTestContent();
