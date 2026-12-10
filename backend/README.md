
# Yash Portfolio - REST API & Backend Development

## Project Overview

This project extends my personal portfolio website into a
full-stack web application using Node.js, Express.js and SQLite.

It was developed as Task 3 of my YR Novatech internship.

The backend provides RESTful APIs for managing portfolio
projects and storing contact form messages.

## Technologies Used

- HTML5
- CSS3
- JavaScript
- Node.js
- Express.js
- SQLite
- Postman
- Swagger UI
- Git and GitHub

## Features

- RESTful API architecture
- CRUD operations for portfolio projects
- Dynamic project gallery
- Contact form database integration
- Input validation
- Global error handling
- JSON responses
- API key authentication
- Interactive Swagger API documentation
- Responsive frontend design

## Project Structure

    Yash-Portfolio/
    |
    |-- index.html
    |-- style.css
    |-- script.js
    |-- README.md
    |
    |-- backend/
        |-- server.js
        |-- database.js
        |-- swagger.json
        |-- package.json
        |-- package-lock.json
        |-- .gitignore
        |-- README.md

The .env and portfolio.db files are generated locally
and excluded from version control.

## Installation and Setup

### 1. Clone the repository

    git clone -b backend-development https://github.com/yashddevkar/Yash-Portfolio.git

### 2. Open the backend directory

    cd Yash-Portfolio/backend

### 3. Install dependencies

    npm install

Node.js version 24 is recommended.

### 4. Generate an admin API key

    node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"

Create a .env file inside the backend directory:

    PORT=5000
    ADMIN_API_KEY=your_generated_api_key

Replace the placeholder with the generated key.
Never publish the actual API key.

### 5. Start the backend server

    node server.js

Server URL:

    http://localhost:5000

### 6. Run the frontend

Open index.html using the VS Code Live Server extension.
Keep the backend server running.

## REST API Endpoints

| Method | Endpoint | Description | API Key |
|--------|----------|-------------|---------|
| GET | /api/projects | Retrieve all projects | No |
| GET | /api/projects/:id | Retrieve a specific project | No |
| POST | /api/projects | Create a project | Yes |
| PUT | /api/projects/:id | Update a project | Yes |
| DELETE | /api/projects/:id | Delete a project | Yes |
| POST | /api/contact | Store contact message | No |

## Database Models

### Projects Table

| Field | Data Type |
|-------|-----------|
| id | INTEGER PRIMARY KEY |
| title | TEXT |
| description | TEXT |
| technologies | TEXT |
| github_url | TEXT |
| live_url | TEXT |
| created_at | DATETIME |

### Contacts Table

| Field | Data Type |
|-------|-----------|
| id | INTEGER PRIMARY KEY |
| name | TEXT |
| email | TEXT |
| subject | TEXT |
| message | TEXT |
| created_at | DATETIME |

The SQLite database and tables are created automatically
when the backend starts.

Add portfolio projects through the POST API to populate
the database.

## Example API Request

POST /api/projects

Headers:

    Content-Type: application/json
    x-api-key: YOUR_ADMIN_API_KEY

Request Body:

    {
        "title": "KisanAI",
        "description": "AI-powered farming companion",
        "technologies": "HTML, CSS, JavaScript, AI"
    }

Example Response:

    {
        "success": true,
        "message": "Project added successfully",
        "id": 1
    }

## HTTP Status Codes

| Status Code | Description |
|-------------|-------------|
| 200 | Successful request |
| 201 | Resource created successfully |
| 400 | Invalid input |
| 401 | Unauthorized access |
| 404 | Resource not found |
| 413 | Request too large |
| 500 | Internal server error |
| 503 | Admin authentication not configured |

## API Documentation

Interactive API documentation is available through Swagger UI.

    http://localhost:5000/api-docs

The OpenAPI specification is included in swagger.json.

## API Testing

Postman can be used to test:

- GET requests
- POST requests
- PUT requests
- DELETE requests
- Input validation
- Unauthorized access
- Contact form submission

## Security

- API key protection for project modification endpoints.
- Parameterized SQL queries.
- Server-side input validation.
- Private environment variables.
- Contact messages are not exposed through public APIs.

## Current Limitations

- The backend currently runs locally.
- Contact messages are stored in SQLite, not sent by email.
- Public deployment requires persistent database storage
  and additional production security configuration.

## Future Enhancements

- Admin dashboard
- User authentication
- Email notifications
- Cloud database integration
- Production backend deployment

## Developer

Yash Devkar

Computer Engineering Student
JSPM's BSIOTR, Wagholi, Pune
Savitribai Phule Pune University

Developed as part of the YR Novatech Internship.
