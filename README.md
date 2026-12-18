
# TaskFlow – MERN Stack Task Management Application

TaskFlow is a full-stack task management application built using the MERN stack. It helps users organize, manage, and track their daily tasks through a secure and responsive dashboard.

## Features

- User registration and login
- JWT-based authentication
- Secure password hashing using bcrypt
- User-specific task management
- Create, read, update and delete tasks
- Task priority management
- Task status tracking
- Search and filter tasks
- Task statistics dashboard
- MongoDB Atlas database integration
- Responsive user interface

## Technology Stack

### Frontend
- React.js
- Vite
- CSS
- Axios
- Lucide React

### Backend
- Node.js
- Express.js
- MongoDB
- Mongoose
- JSON Web Tokens
- bcrypt

## Project Structure

TaskFlow/
├── frontend/
├── backend/
├── .gitignore
└── README.md

## Installation and Setup

### 1. Clone the repository

git clone https://github.com/akanksha11-nim/TaskFlow.git

### 2. Backend setup

cd backend
npm install

Create a .env file:

PORT=5000
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_secret_key
CORS_ORIGINS=http://localhost:5173

`JWT_SECRET` must be at least 32 characters. `MONGO_URI` must use the
`mongodb://` or `mongodb+srv://` scheme. `CORS_ORIGINS` is a comma-separated
allowlist of exact HTTP(S) frontend origins; in production it must be set to
the deployed frontend origin(s). For local non-production use, the backend
defaults to `http://localhost:5173` if `CORS_ORIGINS` is omitted.

Start backend:

npm run dev

### 3. Frontend setup

Open another terminal:

cd frontend
npm install

Create your frontend environment file if required. Set `VITE_API_URL` to the
backend API base URL for deployments; the development default is
`http://localhost:5000/api`.

VITE_API_URL=http://localhost:5000/api

Start frontend:

npm run dev

## Database

MongoDB Atlas is used to store:
- User accounts
- Tasks
- Task ownership and status information

## Authentication

JWT is used to authenticate users and bcrypt is used to hash passwords.

## Future Enhancements

- Productivity analytics
- Calendar integration
- Kanban board
- Task reminders
- Dark mode
- User profile management

## Author

Developed as a full-stack MERN stack project.