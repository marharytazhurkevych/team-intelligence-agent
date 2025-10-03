import { Client } from '@notionhq/client';
import { z } from 'zod';

const envSchema = z.object({
  NOTION_API_KEY: z.string(),
  NOTION_WORKSPACE_ID: z.string().optional(),
});

const env = envSchema.parse(process.env);

export class NotionService {
  private client: Client;

  constructor() {
    this.client = new Client({
      auth: env.NOTION_API_KEY,
    });
  }

  // Get all pages from a workspace
  async getWorkspacePages(workspaceId?: string): Promise<any[]> {
    try {
      const response = await this.client.search({
        filter: {
          property: 'object',
          value: 'page',
        },
        page_size: 100,
      });

      return response.results as any[];
    } catch (error) {
      console.error('Error fetching Notion pages:', error);
      throw error;
    }
  }

  // Get page content with blocks
  async getPageContent(pageId: string): Promise<{
    page: any;
    blocks: any[];
  }> {
    try {
      // Get page details
      const page = await this.client.pages.retrieve({ page_id: pageId });

      // Get page blocks
      const blocks = await this.getPageBlocks(pageId);

      return { page, blocks };
    } catch (error) {
      console.error('Error fetching page content:', error);
      throw error;
    }
  }

  // Get all blocks from a page (recursively)
  async getPageBlocks(pageId: string): Promise<any[]> {
    try {
      const blocks: any[] = [];
      let hasMore = true;
      let startCursor: string | undefined;

      while (hasMore) {
        const response = await this.client.blocks.children.list({
          block_id: pageId,
          start_cursor: startCursor,
          page_size: 100,
        });

        blocks.push(...response.results);

        hasMore = response.has_more;
        startCursor = response.next_cursor || undefined;
      }

      // Process child blocks recursively
      for (const block of blocks) {
        if (block.has_children) {
          block.children = await this.getPageBlocks(block.id);
        }
      }

      return blocks;
    } catch (error) {
      console.error('Error fetching page blocks:', error);
      throw error;
    }
  }

  // Extract text content from a block
  extractTextFromBlock(block: any): string {
    if (!block) return '';

    switch (block.type) {
      case 'paragraph':
        return this.extractRichText(block.paragraph.rich_text);
      case 'heading_1':
        return this.extractRichText(block.heading_1.rich_text);
      case 'heading_2':
        return this.extractRichText(block.heading_2.rich_text);
      case 'heading_3':
        return this.extractRichText(block.heading_3.rich_text);
      case 'bulleted_list_item':
        return this.extractRichText(block.bulleted_list_item.rich_text);
      case 'numbered_list_item':
        return this.extractRichText(block.numbered_list_item.rich_text);
      case 'to_do':
        return this.extractRichText(block.to_do.rich_text);
      case 'toggle':
        return this.extractRichText(block.toggle.rich_text);
      case 'quote':
        return this.extractRichText(block.quote.rich_text);
      case 'callout':
        return this.extractRichText(block.callout.rich_text);
      case 'code':
        return block.code.rich_text.map((text: any) => text.plain_text).join('');
      case 'table':
        return this.extractTableText(block.table);
      default:
        return '';
    }
  }

  // Extract text from rich text array
  private extractRichText(richText: any[]): string {
    if (!richText || !Array.isArray(richText)) return '';
    return richText.map((text: any) => text.plain_text).join('');
  }

  // Extract text from table
  private extractTableText(table: any): string {
    // This is a simplified version - you might want to implement full table parsing
    return '[Table content]';
  }

  // Get page title
  getPageTitle(page: any): string {
    if (!page.properties) return 'Untitled';

    // Try different title properties
    const titleProperty = page.properties.title || 
                         page.properties.Name || 
                         page.properties['Page Title'] ||
                         Object.values(page.properties).find((prop: any) => 
                           prop.type === 'title'
                         );

    if (titleProperty && titleProperty.title) {
      return this.extractRichText(titleProperty.title);
    }

    return 'Untitled';
  }

  // Get page URL
  getPageUrl(page: any): string {
    return page.url || `https://notion.so/${page.id.replace(/-/g, '')}`;
  }

  // Sync workspace to database
  async syncWorkspaceToDatabase(teamId: string): Promise<{
    pages: number;
    blocks: number;
  }> {
    const { KnowledgeService } = await import('./database');
    
    try {
      const pages = await this.getWorkspacePages();
      let totalBlocks = 0;

      for (const page of pages) {
        try {
          // Get page content
          const { page: pageDetails, blocks } = await this.getPageContent(page.id);
          
          // Create or update page in database
          const pageTitle = this.getPageTitle(pageDetails);
          const pageUrl = this.getPageUrl(pageDetails);
          const pageContent = blocks.map(block => this.extractTextFromBlock(block)).join('\n');

          // Check if page exists
          const existingPages = await KnowledgeService.findPagesByTeam(teamId);
          const existingPage = existingPages.find(p => p.notion_page_id === page.id);

          let pageId: string;
          if (existingPage) {
            // Update existing page
            await KnowledgeService.createPage({
              notion_page_id: page.id,
              title: pageTitle,
              content: pageContent,
              url: pageUrl,
              team_id: teamId,
              last_synced_at: new Date(),
            });
            pageId = existingPage.id;
          } else {
            // Create new page
            const newPage = await KnowledgeService.createPage({
              notion_page_id: page.id,
              title: pageTitle,
              content: pageContent,
              url: pageUrl,
              team_id: teamId,
              last_synced_at: new Date(),
            });
            pageId = newPage.id;
          }

          // Process blocks
          for (let i = 0; i < blocks.length; i++) {
            const block = blocks[i];
            const blockContent = this.extractTextFromBlock(block);
            
            if (blockContent.trim()) {
              await KnowledgeService.createBlock({
                notion_block_id: block.id,
                page_id: pageId,
                block_type: block.type,
                content: blockContent,
                position: i,
              });
              totalBlocks++;
            }
          }

        } catch (error) {
          console.error(`Error processing page ${page.id}:`, error);
          // Continue with other pages
        }
      }

      return {
        pages: pages.length,
        blocks: totalBlocks,
      };
    } catch (error) {
      console.error('Error syncing workspace:', error);
      throw error;
    }
  }
}
