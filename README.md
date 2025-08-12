# ChatGPT Interface with Streaming Responses

A simple, lightweight chat interface to OpenAI's ChatGPT API using React with Vite for the frontend and Node.js for the backend. Features real-time streaming responses for a more interactive experience.

## Features

- **Real-time Streaming**: See ChatGPT's responses appear character by character
- **Clean, Minimalist UI**: Simple, user-friendly interface
- **Fallback Mechanism**: Automatically falls back to regular API if streaming fails
- **Mobile-Friendly**: Responsive design works on all screen sizes

## Project Structure

```
barebones-chatgpt-streaming-ui/
├── .gitignore           # Git ignore file
├── backend/             # Node.js backend
│   ├── .env             # Environment variables (not in git)
│   ├── package.json     # Backend dependencies
│   └── server.js        # Express server with streaming support
└── frontend/            # React + Vite frontend
    ├── public/          # Public assets
    ├── src/             # Source files
    │   ├── App.jsx      # Main component
    │   ├── App.css      # App styles
    │   ├── ChatInterface.jsx  # Chat component with streaming
    │   ├── ChatInterface.css  # Chat component styles
    │   ├── main.jsx     # Entry point
    │   └── index.css    # Global styles
    ├── vite.config.js   # Vite configuration
    └── package.json     # Frontend dependencies
```

## Setup Instructions

### Backend Setup

1. Create a .env file in the backend directory or copy from .env.sample:
   ```
   OPENAI_API_KEY=your_openai_api_key_here
   PORT=8000
   ```
   
2. Replace `your_openai_api_key_here` with your actual OpenAI API key.

3. Install dependencies:
   ```
   npm init -y
   npm install express cors dotenv openai
   npm install nodemon --save-dev
   ```

### Frontend Setup

1. Install dependencies:
   ```
   npm install
   ```

## Running the Application

1. Start the backend:
   ```
   cd backend
   npm run dev
   ```

2. In a separate terminal, start the frontend:
   ```
   cd frontend
   npm run dev
   ```

3. Open your browser and navigate to http://localhost:5173 (Vite's default port)

The backend will run on port 8000 to avoid conflicts with macOS AirPlay Receiver service (which often uses port 5000).

## Usage

1. Type your message in the input field
2. Press Enter or click the Send button
3. Watch as ChatGPT's response streams in real-time

## Notes

- This is a proof of concept and does not include features like persistent chat history or user authentication
- The application uses the gpt-3.5-turbo model by default (can be changed in server.js)
- Ensure your OpenAI API key is valid and has sufficient credits
- The streaming implementation uses fetch API and native stream processing, which is more modern than EventSource
