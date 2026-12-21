# RAG Chat UI

A standalone local web UI for the existing FastAPI RAG backend.
Requires Node.js 18+ (no npm packages or installation needed).

## Run
1. Extract this ZIP.
2. In VS Code, open your original backend folder (D:\Games\RAG_Projectv1). Start Ollama and run FastAPI using your usual terminal command, e.g. uvicorn main:app --host 127.0.0.1 --port 8000
3. Double-click start.bat in the extracted UI folder, or run node server.js there.
4. Open http://127.0.0.1:3000.
5. Open Connection settings, enter http://127.0.0.1:8000 (or your current HTTPS trycloudflare.com URL) and your original X-API-Key. Save. Ask a question.

For a remote teammate, they can run their own extracted copy and enter your active Cloudflare tunnel URL and privately shared key.

## How it works
Browser -> local Node HTTP server -> POST /query on your FastAPI backend.
The Node proxy keeps the UI and browser requests on one origin, avoiding browser CORS errors without changing FastAPI. The API expects {"question":"..."} and X-API-Key. It returns answer, retrieved_chunks, and similarity_scores.
The frontend displays the answer and optional expandable source chunks. Scores are shown exactly as calculated by the API; they are not necessarily percentages or confidence values.

The API key is held only in the active browser tab's memory and sent to the local proxy for requests. Chat history (including retrieved chunks) and the API URL are stored locally in the browser. Delete chats using the sidebar.
History is only visual: the original REST endpoint accepts one question, not a conversation.
Test connection checks reachability, not key validity. Saved key is verified by a real query.

To stop the UI, close its terminal or press Ctrl+C. Stop FastAPI separately when finished.
