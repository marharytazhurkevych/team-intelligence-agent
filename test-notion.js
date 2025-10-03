#!/usr/bin/env node

// Test script for Notion integration
const { Client } = require('@notionhq/client');
require('dotenv').config();

async function testNotionConnection() {
    console.log('🔍 Testing Notion connection...\n');

    // Check if API key is set
    if (!process.env.NOTION_API_KEY || process.env.NOTION_API_KEY === 'your_notion_api_key_here') {
        console.log('❌ NOTION_API_KEY not set in .env file');
        console.log('📝 Please follow the setup instructions in NOTION_SETUP.md');
        return;
    }

    try {
        // Initialize Notion client
        const notion = new Client({
            auth: process.env.NOTION_API_KEY,
        });

        console.log('✅ Notion client initialized');

        // Test search for pages
        console.log('🔍 Searching for pages...');
        const response = await notion.search({
            filter: {
                property: 'object',
                value: 'page',
            },
            page_size: 5,
        });

        console.log(`📄 Found ${response.results.length} pages:`);
        
        for (const page of response.results) {
            console.log(`   - ${page.id}: ${getPageTitle(page)}`);
        }

        if (response.results.length > 0) {
            console.log('\n🧪 Testing page content retrieval...');
            const firstPage = response.results[0];
            
            // Get page content
            const blocks = await notion.blocks.children.list({
                block_id: firstPage.id,
                page_size: 10,
            });

            console.log(`📝 Found ${blocks.results.length} blocks in first page`);
            
            // Extract text from first few blocks
            for (let i = 0; i < Math.min(3, blocks.results.length); i++) {
                const block = blocks.results[i];
                const text = extractTextFromBlock(block);
                if (text) {
                    console.log(`   Block ${i + 1}: ${text.substring(0, 100)}...`);
                }
            }
        }

        console.log('\n✅ Notion connection test successful!');
        console.log('🎉 Your Notion workspace is ready for Team Intelligence Agent');

    } catch (error) {
        console.error('❌ Notion connection failed:', error.message);
        
        if (error.message.includes('unauthorized')) {
            console.log('\n💡 Possible solutions:');
            console.log('   1. Check if your API key is correct');
            console.log('   2. Make sure you shared pages with the integration');
            console.log('   3. Verify the integration has access to your workspace');
        }
    }
}

function getPageTitle(page) {
    if (!page.properties) return 'Untitled';

    // Try different title properties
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

// Run the test
testNotionConnection();
