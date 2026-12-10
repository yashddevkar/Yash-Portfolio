# Task 4 – Authentication & Database Integration

**Developer:** Yash Devkar

## Project Overview

A user authentication system built using Node.js, Express.js and Neon PostgreSQL. The system supports user registration, login, logout, password recovery, password change and protected routes.

## Technologies Used

- Node.js
- Express.js
- Neon PostgreSQL
- Neon Serverless Driver
- bcrypt
- Express Session
- connect-pg-simple
- Express Rate Limit
- Postman

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| POST | /api/auth/register | Register a new user |
| POST | /api/auth/login | Authenticate a user |
| GET | /api/auth/profile | Retrieve authenticated user details |
| POST | /api/auth/logout | Terminate the user session |
| POST | /api/auth/change-password | Change the current password |
| POST | /api/auth/generate-recovery-code | Generate a password recovery code |
| POST | /api/auth/reset-password | Reset a forgotten password |

## Authentication Flow

1. The user registers using their name, email and password.
2. The password is hashed using bcrypt.
3. User information is stored in PostgreSQL.
4. During login, the submitted password is verified.
5. A session is created after successful authentication.
6. Authenticated users can access protected routes.
7. Logout destroys the active session.

## Password Recovery

Authenticated users can generate a recovery code after verifying their current password. The recovery code is hashed using SHA-256 before being stored in the database. Users can reset their password using their registered email and recovery code.

The recovery code is invalidated after successful password reset.

## Security Measures

- Bcrypt password hashing
- Parameterized SQL queries
- HTTP-only session cookies
- Secure cookies in production
- Session-based authentication
- Request rate limiting
- Server-side input validation
- Protected API routes
- Cryptographically generated recovery codes
- Environment variables for sensitive credentials
- Session invalidation after password changes

## Database Integration

Neon PostgreSQL stores user accounts and authentication sessions using the users and user_sessions tables.

The Neon serverless driver provides PostgreSQL connectivity through WebSockets.

## Testing

The authentication endpoints were tested locally using Postman.

## Conclusion

The authentication system integrates a cloud PostgreSQL database with session management, password protection, password recovery and restricted API access.