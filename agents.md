# AGENTS.md

## Project Overview
**Objective:** Build and deploy a fully functional Minimum Viable Product (MVP) of a web application using AI-assisted development tools.

## Core Requirements & Architecture

### 1. Frontend Development
- Build a responsive, user-friendly interface that works across desktop and mobile viewports.
- Include functional pages, forms, clear navigation, and interactive UI components.
- Ensure proper error handling, loading states, and form validation.

### 2. Backend Development
- Implement server-side logic, REST/API endpoints, and authentication (if required).
- Ensure clean, reliable frontend-backend integration.
- Validate all incoming requests and handle errors gracefully with appropriate HTTP status codes.

### 3. Database Integration (Supabase)
- Set up an active database connection to **Supabase** using the credentials defined in `.env`.
- Implement full CRUD operations (store, retrieve, update, and manage application data).
- Never hardcode database credentials or commit `.env` to version control.

### 4. AI Chatbot Integration (OpenRouter)
- Develop an AI-powered chatbot using the **OpenRouter API** key configured in `.env`.
- Integrate the chatbot into the application to provide intelligent, context-aware responses.
- Keep API keys strictly on the server side (never expose them in client-side code).

### 5. Hosting & Deployment
- Deploy the complete application online.
- Verify that the frontend, backend, Supabase database, and OpenRouter AI chatbot are all accessible and functional in the deployed environment.
- Ensure all required environment variables are configured in the hosting platform.

## Agent Guidelines
- **Security:** Never log, print, or commit `.env` secrets (Supabase keys, OpenRouter API keys).
- **Code Quality:** Write modular, maintainable code; keep frontend, backend, and service layers cleanly separated.
- **Verification:** Test API endpoints, database reads/writes, and chatbot responses locally before deployment, and re-verify after deploying.
