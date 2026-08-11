# Interview Platform

A full-stack interview preparation platform with AI-powered question generation and company-specific preparation materials.

## �� 🏗��️ Architecture

- **Frontend**: React application (runs on port 3000)
- **Backend**: Spring Boot Java application (runs on port 8080)
- **AI Service**: Python/FastAPI application with Google Gemini AI (runs on port 8000)
- **Database**: MySQL

## �� 📋 Prerequisites

- Node.js (v16+)
- Java JDK (v17+)
- Python (v3.9+)
- MySQL (v8.0+)
- Maven (for backend build)

## �� 🔧 Setup Instructions

### 1. Clone the Repository
```bash
git clone <repository-url>
cd interview-platform
```

### 2. Configure Environment Variables

Copy the example environment files and fill in your actual values:

#### Frontend
```bash
cd frontend
cp .env.example .env
# Edit .env with your actual API keys
cd ..
```

#### Backend
```bash
cd backend
cp application.properties.example application.properties
# Edit application.properties with your database credentials and email settings
cd ..
```

#### AI Service
```bash
cd ai-service
cp .env.example .env
# Edit .env with your Gemini API key
cd ..
```

### 3. Set Up Database
```bash
# Create MySQL database
CREATE DATABASE interviewai;

# Optional: Create user with privileges
CREATE USER 'interview_user'@'localhost' IDENTIFIED BY 'your_strong_password';
GRANT ALL PRIVILEGES ON interviewai.* TO 'interview_user'@'localhost';
FLUSH PRIVILEGES;
```

### 4. Install Dependencies & Build

#### Backend (Spring Boot)
```bash
cd backend
./mvnw clean install
cd ..
```

#### AI Service (Python)
```bash
cd ai-service
pip install -r requirements.txt
cd ..
```

#### Frontend (React)
```bash
cd frontend
npm install
cd ..
```

### 5. Start the Services

#### Option A: Start individually (development)
```bash
# Terminal 1 - Backend
cd backend
./mvnw spring-boot:run

# Terminal 2 - AI Service
cd ai-service
python main.py

# Terminal 3 - Frontend
cd frontend
npm start
```

#### Option B: Use Docker (recommended for consistent environment)
```bash
docker-compose up --build
```

### 6. Access the Application
- Frontend: http://localhost:3000
- Backend API: http://localhost:8080/api
- AI Service: http://localhost:8000

## �� 🐳 Docker Deployment

The platform includes Docker support for easy deployment:

```bash
# Build and start all services
docker-compose up -d

# View logs
docker-compose logs -f

# Stop services
docker-compose down
```

## �� 🧠 AI Service Knowledge Base

The AI service includes extensive interview preparation materials:
- **Company-specific**: Accenture, Adobe, Amazon, Flipkart, Google, Infosys, Microsoft, Meta, Oracle, Salesforce, ServiceNow, TCS, Walmart
- **Technical Topics**: DBMS/SQL, DSA Concepts, Java Spring Boot, System Design

## �� 🔐 Security Notes

- Never commit `.env` files or `application.properties` with real credentials
- All environment files are ignored by git via `.gitignore`
- Use `.env.example` files as templates for configuration
- For production, use proper secret management (AWS Secrets Manager, HashiCorp Vault, etc.)

## �� 📝 Development Guidelines

### Backend
- Follow Spring Boot conventions
- Keep controllers thin, move business logic to services
- Write unit tests for service layer
- Use DTOs for API requests/responses

### Frontend
- Follow React best practices
- Use functional components with hooks
- Implement proper error boundaries
- Use React Query for server state management

### AI Service
- Maintain clean separation between API routes and business logic
- Keep AI service calls asynchronous
- Cache frequent requests where appropriate
- Monitor token usage and costs

## �� 🤝 Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add some amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## �� 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

## �� 🙏 Acknowledgments

- Create React App for the frontend scaffolding
- Spring Boot team for the robust backend framework
- Google for the Gemini AI models
- Open-source community for all the libraries used