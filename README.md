# Resolvo - Class-based Issue Resolution System

Resolvo is a full-stack web application designed for class-based feedback and issue resolution. It automatically assigns issues to the relevant Faculty Advisor and provides a clear escalation path to HoD and Administration.

## Features
- **Structured ID Registration**: Automatically identifies users based on their student/faculty ID.
- **Issue Submission**: Students can submit issues with titles and descriptions.
- **Automated Assignment**: Issues are first assigned to the Faculty Advisor based on the student's department and section.
- **Escalation Path**: Advisors can escalate unresolved issues to the HoD, who can further escalate them to the Administration.
- **Issue Tracking**: Users can view the status (Pending, Resolved, Escalated) and history of their issues.

## Tech Stack
- **Frontend**: HTML, CSS, JavaScript (Fetch API)
- **Backend**: Node.js, Express.js
- **Database**: MongoDB (Mongoose)
- **Authentication**: JWT, Bcrypt.js

## Getting Started

### Prerequisites
- Node.js installed
- MongoDB installed and running

### Installation

1. **Backend Setup**:
   - Navigate to the `backend` folder:
     ```bash
     cd backend
     ```
   - Install dependencies:
     ```bash
     npm install
     ```
   - Configure environment variables in `.env`:
     ```env
     PORT=5000
     MONGO_URI=mongodb://localhost:27017/resolvo
     JWT_SECRET=your_jwt_secret_key
     ```
   - Start the server:
     ```bash
     node server.js
     ```

2. **Frontend Setup**:
   - Simply open `frontend/index.html` in your browser.
   - Or use a Live Server extension if using VS Code.

## Usage
- **Students**: Register with your department and section. Submit issues through the dashboard.
- **Advisors/HoDs**: Log in to view issues assigned to you. You can either Resolve or Escalate them.
