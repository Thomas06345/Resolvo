# Resolvo - Campus Issue Management System

Resolvo is a full-stack web application designed for campus issue management. It uses an MVC architecture on the backend and provides a clean, role-based dashboard for students and faculty.

## Features
- **Role-Based Access**:
  - **Student**: Submit issues (Academic, Facility, Complaint) and track status.
  - **Faculty Advisor**: View issues from their assigned class/department and resolve or escalate them.
  - **HoD**: Handle escalated issues from their department.
  - **Admin**: Final authority for resolving high-level campus issues.
- **Issue Lifecycle**:
  - **Status Tracking**: Pending → In Progress → Resolved.
  - **Escalation Flow**: Faculty Advisor → HoD → Admin.
- **Authentication**: Secure Signup and Login using JWT.
- **MVC Pattern**: Backend logic separated into Models, Views (Routes), and Controllers.

## Tech Stack
- **Frontend**: HTML, CSS, JavaScript (Fetch API).
- **Backend**: Node.js, Express.js.
- **Database**: MongoDB (Mongoose).
- **Security**: Bcrypt.js (password hashing), JWT (token-based auth).

## Folder Structure
- `backend/`: Server logic, models, controllers, and routes.
- `frontend/`: UI files (HTML, CSS, JS).

## Getting Started

### Prerequisites
- Node.js installed.
- MongoDB Atlas account or local MongoDB instance.

### Installation

1.  **Backend Setup**:
    - `cd backend`
    - `npm install`
    - Configure `.env` with your `PORT`, `MONGO_URI`, and `JWT_SECRET`.
    - Start the server: `node server.js`.

2.  **Frontend Setup**:
    - Open `frontend/index.html` in your browser.

## Usage
- **Students**: Signup with your details (Department, Class, Batch). Submit an issue via the "Submit Issue" page.
- **Faculty/Admin**: Log in to view issues assigned to your role. Use the dashboard to update status or escalate unresolved issues.
