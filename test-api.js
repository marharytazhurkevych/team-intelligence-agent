#!/usr/bin/env node

// Simple API test script for Team Intelligence Agent
const API_BASE = 'http://localhost:8080/api/v1';

async function testAPI() {
    console.log('🧠 Testing Team Intelligence Agent API...\n');

    try {
        // Test health endpoint
        console.log('1. Testing health endpoint...');
        const healthResponse = await fetch('http://localhost:8080/health');
        const healthData = await healthResponse.json();
        console.log('✅ Health check:', healthData);
        console.log('');

        // Test creating a team
        console.log('2. Creating a test team...');
        const teamResponse = await fetch(`${API_BASE}/teams`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                name: 'Test Team',
                notion_workspace_id: 'test-workspace'
            })
        });
        const teamData = await teamResponse.json();
        console.log('✅ Team created:', teamData);
        const teamId = teamData.id;
        console.log('');

        // Test creating a user
        console.log('3. Creating a test user...');
        const userResponse = await fetch(`${API_BASE}/users`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                email: 'test@example.com',
                name: 'Test User',
                team_id: teamId,
                role: 'Developer',
                learning_goals: ['React', 'Node.js']
            })
        });
        const userData = await userResponse.json();
        console.log('✅ User created:', userData);
        const userId = userData.id;
        console.log('');

        // Test creating a learning module
        console.log('4. Creating a learning module...');
        const moduleResponse = await fetch(`${API_BASE}/learning/modules`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                title: 'Test Module',
                description: 'A test learning module',
                duration_minutes: 15,
                content: 'This is test content for the module.',
                team_id: teamId
            })
        });
        const moduleData = await moduleResponse.json();
        console.log('✅ Module created:', moduleData);
        console.log('');

        // Test creating a team note
        console.log('5. Creating a team note...');
        const noteResponse = await fetch(`${API_BASE}/memory/notes`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                title: 'Test Idea',
                content: 'This is a test idea for the team memory system.',
                tags: ['test', 'idea'],
                priority: 'medium',
                user_id: userId,
                team_id: teamId
            })
        });
        const noteData = await noteResponse.json();
        console.log('✅ Note created:', noteData);
        console.log('');

        // Test asking a question (this will fail without Notion data, but we can test the endpoint)
        console.log('6. Testing Q&A endpoint...');
        try {
            const qaResponse = await fetch(`${API_BASE}/qa/ask`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    question: 'What is this system about?',
                    user_id: userId,
                    team_id: teamId
                })
            });
            const qaData = await qaResponse.json();
            console.log('✅ Q&A response:', qaData);
        } catch (error) {
            console.log('⚠️  Q&A test failed (expected without Notion data):', error.message);
        }
        console.log('');

        console.log('🎉 All basic API tests completed successfully!');
        console.log('');
        console.log('📋 Test Summary:');
        console.log(`   Team ID: ${teamId}`);
        console.log(`   User ID: ${userId}`);
        console.log(`   Module ID: ${moduleData.id}`);
        console.log(`   Note ID: ${noteData.id}`);
        console.log('');
        console.log('💡 You can now use these IDs in the frontend interface!');

    } catch (error) {
        console.error('❌ Test failed:', error.message);
        console.log('');
        console.log('🔧 Make sure the API server is running:');
        console.log('   npm run dev:api');
    }
}

// Run the test
testAPI();
