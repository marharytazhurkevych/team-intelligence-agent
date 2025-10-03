#!/usr/bin/env node

// Script to sync Notion workspace with Team Intelligence Agent
const { Client } = require('@notionhq/client');
const { Pool } = require('pg');
require('dotenv').config();

const notion = new Client({
    auth: process.env.NOTION_API_KEY,
});

const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
});

async function syncNotionWorkspace(teamId) {
    console.log('🔄 Starting Notion workspace sync...\n');

    try {
        // Get all pages from Notion
        console.log('📄 Fetching pages from Notion...');
        const response = await notion.search({
            filter: {
                property: 'object',
                value: 'page',
            },
            page_size: 100,
        });

        console.log(`Found ${response.results.length} pages`);

        let totalBlocks = 0;

        for (const page of response.results) {
            try {
                console.log(`\n📝 Processing page: ${getPageTitle(page)}`);
                
                // Get page content
                const blocks = await notion.blocks.children.list({
                    block_id: page.id,
                    page_size: 100,
                });

                // Extract page title and content
                const pageTitle = getPageTitle(page);
                const pageContent = blocks.results
                    .map(block => extractTextFromBlock(block))
                    .filter(text => text.trim())
                    .join('\n');

                // Insert or update page in database
                const pageResult = await pool.query(`
                    INSERT INTO knowledge_pages (notion_page_id, title, content, url, team_id, last_synced_at)
                    VALUES ($1, $2, $3, $4, $5, NOW())
                    ON CONFLICT (notion_page_id) 
                    DO UPDATE SET 
                        title = EXCLUDED.title,
                        content = EXCLUDED.content,
                        last_synced_at = NOW()
                    RETURNING id
                `, [page.id, pageTitle, pageContent, page.url, teamId]);

                const pageId = pageResult.rows[0].id;

                // Process blocks
                for (let i = 0; i < blocks.results.length; i++) {
                    const block = blocks.results[i];
                    const blockContent = extractTextFromBlock(block);
                    
                    if (blockContent.trim()) {
                        await pool.query(`
                            INSERT INTO knowledge_blocks (notion_block_id, page_id, block_type, content, position)
                            VALUES ($1, $2, $3, $4, $5)
                            ON CONFLICT (notion_block_id)
                            DO UPDATE SET
                                content = EXCLUDED.content,
                                position = EXCLUDED.position
                        `, [block.id, pageId, block.type, blockContent, i]);
                        
                        totalBlocks++;
                    }
                }

                console.log(`   ✅ Processed ${blocks.results.length} blocks`);

            } catch (error) {
                console.error(`   ❌ Error processing page ${page.id}:`, error.message);
            }
        }

        console.log(`\n🎉 Sync completed!`);
        console.log(`   📄 Pages: ${response.results.length}`);
        console.log(`   📝 Blocks: ${totalBlocks}`);
        console.log(`   🏢 Team ID: ${teamId}`);

    } catch (error) {
        console.error('❌ Sync failed:', error.message);
    } finally {
        await pool.end();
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

function extractTextFromBlock(block) {
    if (!block) return '';

    switch (block.type) {
        case 'paragraph':
            return block.paragraph.rich_text.map(text => text.plain_text).join('');
        case 'heading_1':
            return block.heading_1.rich_text.map(text => text.plain_text).join('');
        case 'heading_2':
            return block.heading_2.rich_text.map(text => text.plain_text).join('');
        case 'heading_3':
            return block.heading_3.rich_text.map(text => text.plain_text).join('');
        case 'bulleted_list_item':
            return block.bulleted_list_item.rich_text.map(text => text.plain_text).join('');
        case 'numbered_list_item':
            return block.numbered_list_item.rich_text.map(text => text.plain_text).join('');
        case 'to_do':
            return block.to_do.rich_text.map(text => text.plain_text).join('');
        case 'toggle':
            return block.toggle.rich_text.map(text => text.plain_text).join('');
        case 'quote':
            return block.quote.rich_text.map(text => text.plain_text).join('');
        case 'callout':
            return block.callout.rich_text.map(text => text.plain_text).join('');
        case 'code':
            return block.code.rich_text.map(text => text.plain_text).join('');
        default:
            return '';
    }
}

// Get team ID from command line or use default
const teamId = process.argv[2] || 'team-123';

console.log(`🧠 Team Intelligence Agent - Notion Sync`);
console.log(`🏢 Team ID: ${teamId}\n`);

syncNotionWorkspace(teamId);
