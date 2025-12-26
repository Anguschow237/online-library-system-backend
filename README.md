# Online Library Management System (Backend)

Full-stack online library system — **this is the Express.js backend**.

Implements a RESTful API with JWT authentication, role-based authorization (Admin/Normal User), book CRUD, borrowing system, and user management. Uses MongoDB as the database.

## Features
- **Authentication**: JWT-based login (`POST /api/auth/login`)
- **Role-Based Access**: Admins can create/update/delete books & manage users; normal users can view/borrow
- **Book Management**: Full CRUD with pagination and search (`/api/books`)
- **Borrowing System**: Borrow/return books with history tracking
- **User Management**: Admin-only endpoints for listing/updating/deleting users
- **Security**: Input validation, bcrypt password hashing, protected routes
- **Error Handling**: Proper HTTP status codes and messages

## Tech Stack
- Node.js + Express.js
- MongoDB (with Mongoose)
- JWT (jsonwebtoken)
- bcryptjs for password hashing

## API Endpoints (all under `/api`)
### Auth
- `POST /auth/login`

### Books (protected)
- `GET /books` – list/search with pagination
- `GET /books/:id`
- `POST /books` (Admin only)
- `PUT /books/:id` (Admin only)
- `DELETE /books/:id` (Admin only)

### Borrowing (authenticated users)
- `POST /books/:id/borrow`
- `POST /books/:id/return`
- `GET /books/:id/borrow-history` (Admin only)

### Users (Admin only)
- `GET /users`
- `GET /users/:id`
- `PUT /users/:id`
- `DELETE /users/:id`

## Setup & Running
1. Clone the repository:
   ```bash
   git clone https://github.com/Anguschow237/online-library-backend.git
   cd online-library-backend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Create a `.env` file in the root directory with the following variables:
   ```env
   PORT=5000
   MONGO_URI=your_mongodb_connection_string
   JWT_SECRET=your_strong_secret_key
   ```
4. Start the server:
   ```bash
   npm start
   ```
   or for development with auto-restart (if you have nodemon):
   ```bash
   npm run dev

Related Repos
- Frontend (Vue.js): [online-library-frontend](https://github.com/Anguschow237/online-library-frontend)

Built by Chow Tsz Hin (Angus) as part of Software Engineering course at HKBU.
