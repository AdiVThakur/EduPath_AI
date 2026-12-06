# EduPath AI — Personalised Career Roadmap & Placement Readiness Platform

EduPath AI is a full-stack MERN + Google Gemini AI platform designed to guide students from baseline skill diagnostics to placement readiness through AI career guidance, skill gap analysis, adaptive learning roadmaps, company-wise placement prep, AI mock interviews, ATS resume matching, and composite readiness analytics.

---

## Tech Stack

- **Frontend:** React (Vite), Tailwind CSS, Lucide React, Recharts, React Router DOM, Axios
- **Backend:** Node.js, Express.js, Mongoose (MongoDB), JWT, bcryptjs, Multer, `pdf-parse`, CORS
- **AI Engine:** Google Gemini (`@google/genai` SDK using `gemini-2.5-flash` with structured JSON outputs + automatic fallback engine if `GEMINI_API_KEY` is omitted)
- **Deployment:** Vercel-ready (`frontend/vercel.json` & `backend/vercel.json`)

---

## Project Structure

```text
EduPath_Ai/
├── .env
├── .env.example
├── .gitignore
├── README.md
├── backend/
│   ├── config/db.js
│   ├── middleware/auth.js
│   ├── models/
│   │   ├── MockInterview.js
│   │   ├── PracticeAttempt.js
│   │   ├── Question.js
│   │   ├── ResumeAnalysis.js
│   │   ├── Roadmap.js
│   │   └── User.js
│   ├── routes/
│   │   ├── aiRoutes.js
│   │   ├── analyticsRoutes.js
│   │   ├── authRoutes.js
│   │   ├── interviewRoutes.js
│   │   ├── practiceRoutes.js
│   │   ├── profileRoutes.js
│   │   ├── resumeRoutes.js
│   │   └── roadmapRoutes.js
│   ├── seed/seedData.js
│   ├── services/geminiService.js
│   ├── package.json
│   ├── server.js
│   └── vercel.json
└── frontend/
    ├── src/
    │   ├── api/client.js
    │   ├── components/
    │   │   ├── Layout.jsx
    │   │   └── ProtectedRoute.jsx
    │   ├── context/
    │   │   ├── AuthContext.jsx
    │   │   └── ThemeContext.jsx
    │   ├── pages/
    │   │   ├── AdminCohortPage.jsx
    │   │   ├── CareerGuidancePage.jsx
    │   │   ├── DashboardPage.jsx
    │   │   ├── LoginPage.jsx
    │   │   ├── MockInterviewPage.jsx
    │   │   ├── PlacementPrepPage.jsx
    │   │   ├── ProfileAssessmentPage.jsx
    │   │   ├── RegisterPage.jsx
    │   │   ├── ResumeMatchPage.jsx
    │   │   └── SkillGapPage.jsx
    │   ├── App.jsx
    │   ├── index.css
    │   └── main.jsx
    ├── index.html
    ├── package.json
    ├── postcss.config.js
    ├── tailwind.config.js
    ├── vercel.json
    └── vite.config.js
```

---

## Environment Variables Setup

1. Copy `.env.example` to `.env` in the project root (or update the existing `.env`):

```env
PORT=5000
MONGO_URI=your_free_mongodb_atlas_connection_string
GEMINI_API_KEY=your_free_google_ai_studio_gemini_api_key
JWT_SECRET=any_random_secret_string
VITE_API_URL=http://localhost:5000/api
```

- **Free MongoDB Atlas URI:** Create a free M0 cluster at [MongoDB Atlas](https://www.mongodb.com/cloud/atlas).
- **Free Gemini API Key:** Generate a key at [Google AI Studio](https://aistudio.google.com/). *(If left blank during local testing, EduPath AI automatically activates its built-in fallback AI engine so every module works without crashing.)*

---

## Local Installation & Running

### 1. Install Dependencies

Open a terminal in the project root (`EduPath_Ai`):

```bash
cd backend
npm install

cd ../frontend
npm install
```

### 2. Seed the Question Bank & Demo Accounts

From the `backend` directory:

```bash
cd backend
npm run seed
```

This seeds:
- Placement preparation questions across **Aptitude**, **Technical MCQs (DSA, DBMS, OS, CN, Web Dev)**, **Coding Challenges**, and **HR Behavioral Questions** (tagged for **TCS, Infosys, Wipro, Accenture, Cognizant**).
- Demo Student account: `student@edupath.ai` / `Student@123`
- Demo Admin/Coordinator account: `admin@edupath.ai` / `Admin@123`

### 3. Run Locally (Two Terminals)

**Terminal 1 — Backend API (`http://localhost:5000`):**
```bash
cd backend
npm run dev
```

**Terminal 2 — Frontend App (`http://localhost:5173`):**
```bash
cd frontend
npm run dev
```

Open `http://localhost:5173` in your browser.

---

## Deploying to Vercel (Frontend + Backend)

Both `backend/` and `frontend/` include dedicated `vercel.json` files for independent zero-config deployment.

### Option A: Deploy via Vercel CLI

1. **Install Vercel CLI & Login:**
   ```bash
   npm i -g vercel
   vercel login
   ```

2. **Deploy Backend:**
   ```bash
   cd backend
   vercel --prod
   ```
   In the Vercel Dashboard for your backend project, add Environment Variables:
   - `MONGO_URI` = your MongoDB Atlas connection string (ensure Network Access allows `0.0.0.0/0`)
   - `GEMINI_API_KEY` = your Google AI Studio Gemini key
   - `JWT_SECRET` = strong random secret

   Note the deployed backend URL (e.g., `https://edupath-ai-api.vercel.app`).

3. **Deploy Frontend:**
   ```bash
   cd ../frontend
   vercel --prod
   ```
   In the Vercel Dashboard for your frontend project, add Environment Variable:
   - `VITE_API_URL` = `https://edupath-ai-api.vercel.app/api`

   Then trigger a redeploy (`vercel --prod`) so Vite bundles the production `VITE_API_URL`.

### Option B: Deploy via GitHub Integration on Vercel

1. Push this repository to GitHub.
2. Import the repo twice in Vercel:
   - **Project 1 (Backend):** Set **Root Directory** to `backend`, configure `MONGO_URI`, `GEMINI_API_KEY`, and `JWT_SECRET`.
   - **Project 2 (Frontend):** Set **Root Directory** to `frontend`, Framework Preset **Vite**, and configure `VITE_API_URL=https://<your-backend-domain>/api`.

