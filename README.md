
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
- Productivity Analytics Dashboard
  - Total, completed, pending, in-progress and overdue task statistics
  - Overall task completion percentage
  - Weekly productivity chart showing completed tasks per day (Monday–Sunday)
  - Analytics limited to the authenticated user's tasks
- Calendar View
  - Monthly calendar with previous and next month navigation
  - Tasks displayed on their respective due dates
  - Task status indicators
  - View tasks by selecting a date
  - Create and edit tasks directly from the calendar
- Kanban Board
  - Three columns: Pending, In Progress and Completed
  - Drag-and-drop task status management
- Dark Mode
  - Toggle between light and dark themes
  - Theme preference saved in local storage
- In-App Notifications
  - Notifications for overdue tasks
  - Upcoming task due-date reminders
  - Unread notification count
  - Mark individual notifications or all notifications as read
- MongoDB Atlas database integration
- Responsive user interface

## Application Screenshots

### Login Page
![Login Page](screenshots/login.png)

### Registration Page
![Registration Page](screenshots/register.png)

### Dashboard
![Dashboard](screenshots/dashboard.png)

### Add/Edit Task
![Task Form](screenshots/addtask.png)

### Dashboard Task
![Task Form](screenshots/dashboardtasks.png)

### Analytics Task
![Task Form](screenshots/analytics.png)

### Kanban Board
![Task Form](screenshots/kanbanboard.png)

### Calendar Task
![Task Form](screenshots/calendar.png)

### Darkmode Task
![Task Form](screenshots/darkmode.png)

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
cd TaskFlow

### 2. Backend setup

cd backend
npm install

Copy-Item .env.example .env

Open the newly created backend/.env file and update the following values with your own configuration:

PORT=5000
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_secret_key_at_least_32_characters_long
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

## Testing and Verification

### Backend Testing
- 40 backend tests passed.
- Authentication and authorization tested.
- Input validation tested.
- Task CRUD operations tested.
- Error handling tested.
- Task completion timestamp behavior tested.

### Frontend Testing
- ESLint checks passed without errors.
- Registration and login tested.
- Task creation, editing and deletion tested.
- User-specific task isolation verified.
- Dashboard analytics tested.
- Calendar View tested.
- Kanban Board drag-and-drop tested.
- Dark Mode tested.
- In-App Notifications tested.

### Security Verification
- CORS allowlist manually tested.
- Helmet security headers verified.
- Production dependency audit completed with zero reported vulnerabilities.

## AI-Assisted Development – Code0

Code0 was used during development to understand the project, assist with implementation, identify issues and improve application security.

### Development Activities

1. **Project Understanding:** Used Code0 to analyze the existing project structure, frontend, backend APIs and database integration.

2. **Testing and Debugging:** Used Code0 to review application workflows, improve test coverage and resolve frontend lint issues.

3. **Input Validation:** Used Code0 to improve server-side validation for authentication and task-related inputs.

4. **Authentication Security:** Used Code0 to strengthen JWT authentication, password handling and login rate limiting.

5. **Error Handling and Configuration:** Used Code0 to implement centralized error handling, environment validation, CORS configuration and Helmet security headers.

6. **Productivity Analytics Dashboard:** Used Code0 to implement task statistics, completion percentage and a Monday–Sunday weekly productivity chart. It also added server-managed completion timestamps and tests while preserving user-specific task access.

The Calendar View, Kanban Board, Dark Mode and In-App Notifications were implemented manually with guidance and code review, rather than using Code0 for their implementation.

### Independent Verification

The generated changes were reviewed and tested independently. Backend tests, frontend lint checks, authentication workflows, task operations, user isolation, CORS responses and security headers were verified.

## Known Limitations

- The application currently uses a local development configuration by default.
- Production deployment requires configuring the backend, frontend and MongoDB connection.
- The development dependency audit reports two moderate vulnerabilities in the nodemon/minimatch dependency chain; production dependencies have zero reported vulnerabilities.

## Future Enhancements

- Email notifications and reminders
- Task collaboration and sharing
- Recurring tasks
- Export task reports
- Cloud deployment and production hosting

## Author

Developed as a full-stack MERN stack project.
