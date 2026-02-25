BrandCraft – AI-Powered Branding Assistant
BrandCraft is a full-stack AI-powered web application built using FastAPI and Firebase authentication. It integrates Groq and HuggingFace APIs to generate creative branding assets including logos, YouTube thumbnails, social media captions, and long-form content.

*Features*
AI-powered logo generation
YouTube thumbnail generation
Social media caption creation
AI content writing
Secure email authentication using Firebase
Session-based backend architecture

*Tech Stack*
Frontend: HTML, TailwindCSS, JavaScript
Backend: FastAPI (Python)
Database: SQLite
AI APIs: Groq API, HuggingFace API
Authentication: Firebase

*Security*
API keys are managed securely using environment variables and dotenv configuration. No secret keys are stored inside the repository.

*Setup Instructions*
1)Clone the repository
2)Navigate to the backend folder
3)Install dependencies using:
pip install -r requirements.txt
4)Create a .env file inside the backend folder and add:
GROQ_API_KEY=your_key_here
HUGGINGFACE_API_TOKEN=your_token_here
5)Start the backend server using:
uvicorn main:app --reload
6)Open the frontend files in a browser or deploy using a static hosting service.

*Repository Structure*
BrandCrafting/
├── backend/
├── frontend/
└── README.md
