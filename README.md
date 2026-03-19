# Resolvo - Campus Issue Management System

Resolvo is a premium, full-stack campus issue management platform. It features a modern, role-based dashboard with a clean UI, dark mode, and a structured escalation process to ensure every student concern is addressed efficiently.

## 🚀 Key Features

- **Modern UI/UX**: Professional design with glassmorphism, smooth animations, and a responsive sidebar.
- **Role-Based Access Control**:
  - **Student**: Submit issues (Academic, Facility, Complaint) and track live status.
  - **Faculty Advisor**: Initial resolution and management of class-specific issues.
  - **HoD (Head of Department)**: Oversight and escalation handling.
  - **Admin**: Final authority for campus-wide resolution.
- **Smart Escalation Flow**: Automated routing from Student → Faculty Advisor → HoD → Admin.
- **Live Status Tracking**: Real-time updates (Pending, In Progress, Resolved).
- **Security**: JWT-based authentication and Bcrypt password hashing.
- **Dark Mode**: Toggleable dark/light themes for better user experience.
- **MVC Architecture**: Clean and modular backend code structure.

## 🛠️ Tech Stack

- **Frontend**: HTML5, CSS3 (Custom Variables, Flexbox, Grid), JavaScript (ES6+).
- **Backend**: Node.js, Express.js.
- **Database**: MongoDB (Mongoose).
- **Icons & Fonts**: FontAwesome, Google Fonts (Poppins).

## 📂 Folder Structure

- `backend/`: Server logic, MVC components (Models, Controllers, Routes).
- `frontend/`: Modern UI assets and client-side logic.

## 🏁 Getting Started

### Prerequisites
- Node.js installed.
- MongoDB Atlas account.

### Installation & Setup

1. **Clone the repository**:
   ```bash
   git clone https://github.com/mariaspatani/Resolvo.git
   cd Resolvo
   ```

2. **Backend Setup**:
   - Navigate to the folder: `cd backend`
   - Install dependencies: `npm install`
   - Create a `.env` file (see `.env.example` for required variables).
   - Start the server: `npm run dev` (for development with nodemon) or `npm start`.

3. **Frontend Setup**:
   - Simply open `frontend/index.html` in your preferred web browser.

## 📖 Usage

1. **Register**: Create an account with your specific role, department, and batch.
2. **Submit**: Students can submit issues with categories and detailed descriptions.
3. **Manage**: Faculty and Admins can view assigned issues on their dashboard to resolve or escalate them to higher authorities.

---
Built with ❤️ for a better campus experience.
