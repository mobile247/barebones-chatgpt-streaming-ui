// server.js
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const OpenAI = require('openai');
const app = express();
const PORT = process.env.PORT || 8000;

// Middleware
app.use(cors());
app.use(express.json());

// Initialize OpenAI client
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

// Streaming chat endpoint
app.post('/api/chat-stream', async (req, res) => {
  try {
    const { message, chatHistory } = req.body;
    
    // Format messages for OpenAI API
    const messages = [
      { role: 'system', content: 'You are a helpful assistant.' },
      ...chatHistory,
      { role: 'user', content: message }
    ];
    
    // Set up SSE headers
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no'); // Disable Nginx buffering if using Nginx
    
    // Create streaming completion
    const stream = await openai.chat.completions.create({
      model: 'gpt-3.5-turbo',
      messages: messages,
      stream: true,
    });
    
    // Set a timeout to keep the connection alive
    let keepAliveInterval = setInterval(() => {
      res.write(':\n\n'); // Empty comment to keep connection alive
    }, 15000);
    
    // Ensure proper cleanup of the interval
    req.on('close', () => {
      clearInterval(keepAliveInterval);
    });
    
    // Stream the response chunks
    for await (const chunk of stream) {
      const content = chunk.choices[0]?.delta?.content || '';
      if (content) {
        // Send chunk as SSE event
        res.write(`data: ${JSON.stringify({ content })}\n\n`);
        // Flush the data immediately
        if (res.flush) {
          res.flush();
        }
      }
    }
    
    // Send end event and close connection
    res.write('data: [DONE]\n\n');
    clearInterval(keepAliveInterval);
    res.end();
  } catch (error) {
    console.error('Error calling OpenAI API:', error);
    
    // Only send error response if headers haven't been sent yet
    if (!res.headersSent) {
      res.status(500).json({ error: 'An error occurred' });
    } else {
      res.write(`data: ${JSON.stringify({ error: 'An error occurred' })}\n\n`);
      res.end();
    }
  }
});

// Regular non-streaming endpoint (keeping for backup)
app.post('/api/chat', async (req, res) => {
  try {
    const { message, chatHistory } = req.body;
    
    // Format messages for OpenAI API
    const messages = [
      { role: 'system', content: 'You are a helpful assistant.' },
      ...chatHistory,
      { role: 'user', content: message }
    ];
    
    // Call OpenAI API
    const completion = await openai.chat.completions.create({
      model: 'gpt-3.5-turbo',
      messages: messages,
    });
    
    // Send response back to client
    res.json({ 
      reply: completion.choices[0].message.content,
      role: 'assistant'
    });
  } catch (error) {
    console.error('Error calling OpenAI API:', error);
    res.status(500).json({ error: 'Failed to process your request' });
  }
});

// Start server
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});