import React, { useState, useRef, useEffect } from 'react';
import './ChatInterface.css';

function ChatInterface() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [streamingMessage, setStreamingMessage] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const messageEndRef = useRef(null);
  const inputRef = useRef(null);
  const abortControllerRef = useRef(null);
  const completeMessageRef = useRef('');

  // Auto-scroll to bottom when messages update
  useEffect(() => {
    messageEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, streamingMessage]);
  
  // Focus on input field initially
  useEffect(() => {
    inputRef.current?.focus();
  }, []);
  
  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, []);

  // Send message and stream response
  const handleSend = async () => {
    if (!input.trim()) return;
    
    // Add user message to chat
    const userMessage = { content: input, role: 'user' };
    setMessages(prev => [...prev, userMessage]);
    
    // Format chat history for API
    const chatHistory = messages.map(msg => ({
      role: msg.role,
      content: msg.content
    }));
    
    // Clear input and show loading state
    const userInput = input; // Store for potential fallback
    setInput('');
    setIsLoading(true);
    setIsStreaming(true);
    setStreamingMessage('');
    completeMessageRef.current = '';
    
    // Cancel any existing requests
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    
    // Create a new AbortController
    abortControllerRef.current = new AbortController();
    
    try {
      // Create POST request for streaming
      const fetchOptions = {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ 
          message: userInput,
          chatHistory: chatHistory
        }),
        signal: abortControllerRef.current.signal
      };
      
      // Use fetch to set up the connection
      const response = await fetch('http://localhost:8000/api/chat-stream', fetchOptions);
      
      // If the server doesn't support SSE, try the normal endpoint
      if (!response.ok) {
        throw new Error('Streaming not supported');
      }
      
      // Read the response as a stream
      const reader = response.body.getReader();
      const decoder = new TextDecoder('utf-8');
      let buffer = '';
      
      while (true) {
        const { done, value } = await reader.read();
        
        if (done) {
          // Add the final message to the messages array
          if (completeMessageRef.current) {
            setMessages(prev => [...prev, { 
              content: completeMessageRef.current, 
              role: 'assistant' 
            }]);
          }
          setIsStreaming(false);
          setStreamingMessage('');
          break;
        }
        
        // Decode the chunk and add to buffer
        buffer += decoder.decode(value, { stream: true });
        
        // Process complete SSE messages
        const lines = buffer.split('\n\n');
        buffer = lines.pop() || ''; // Keep the last incomplete line in buffer
        
        for (const line of lines) {
          if (line.startsWith('data: ')) {
            const data = line.substring(6);
            
            // Check if it's the end marker
            if (data === '[DONE]') {
              // Do not add to messages here - we'll do it after the stream is done
              break;
            }
            
            try {
              const parsed = JSON.parse(data);
              if (parsed.content) {
                completeMessageRef.current += parsed.content;
                setStreamingMessage(completeMessageRef.current);
              }
            } catch (e) {
              console.error('Error parsing SSE data:', e);
            }
          }
        }
      }
    } catch (error) {
      console.error('Error:', error);
      
      // Only attempt fallback if it wasn't an abort
      if (error.name !== 'AbortError') {
        // Fall back to non-streaming API
        try {
          const fallbackOptions = {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({ 
              message: userInput,
              chatHistory: chatHistory
            })
          };
          
          const response = await fetch('http://localhost:8000/api/chat', fallbackOptions);
          
          if (!response.ok) {
            throw new Error('Network response was not ok');
          }
          
          const data = await response.json();
          
          // Add assistant response to chat
          setMessages(prev => [...prev, { 
            content: data.reply, 
            role: 'assistant' 
          }]);
        } catch (fallbackError) {
          console.error('Fallback error:', fallbackError);
          // Add error message to chat
          setMessages(prev => [...prev, { 
            content: 'Sorry, there was an error processing your request.', 
            role: 'assistant' 
          }]);
        }
      }
    } finally {
      // Only reset loading state if this is still the active request
      setIsLoading(false);
      setIsStreaming(false);
      inputRef.current?.focus();
    }
  };

  // Handle key press (Enter to send)
  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="chat-container">
      <h1 className="chat-title">ChatGPT Interface</h1>
      
      {/* Chat messages */}
      <div className="messages-container">
        {messages.map((msg, index) => (
          <div 
            key={index} 
            className={`message ${msg.role === 'user' ? 'user-message' : 'assistant-message'}`}
          >
            <div className="message-header">
              {msg.role === 'user' ? 'You' : 'ChatGPT'}
            </div>
            <div className="message-content">{msg.content}</div>
          </div>
        ))}
        
        {/* Streaming message - only show if actively streaming */}
        {streamingMessage && isStreaming && (
          <div className="message assistant-message">
            <div className="message-header">ChatGPT</div>
            <div className="message-content">{streamingMessage}</div>
          </div>
        )}
        
        {/* Loading indicator (only shown if not streaming yet) */}
        {isLoading && !streamingMessage && (
          <div className="message assistant-message">
            <div className="message-header">ChatGPT</div>
            <div className="message-content">Thinking...</div>
          </div>
        )}
        
        <div ref={messageEndRef} />
      </div>
      
      {/* Input area */}
      <div className="input-container">
        <input
          type="text"
          ref={inputRef}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyPress}
          placeholder="Type your message here..."
          className="message-input"
          disabled={isLoading}
        />
        <button
          onClick={handleSend}
          disabled={isLoading || !input.trim()}
          className="send-button"
        >
          Send
        </button>
      </div>
    </div>
  );
}

export default ChatInterface;