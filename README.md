# CareerMind AI

CareerMind AI is a RAG-powered resume and career assistant project. This repository currently contains **Phase 1: Project Foundation**.

## Phase 1 includes

- Django backend with a health-check API
- React + Vite frontend with Tailwind CSS
- Basic Home and Dashboard pages
- Frontend-to-backend connection check

## Project structure

```text
careermind-ai/
├── backend/
├── frontend/
└── README.md
```

## Run the backend

```bash
cd backend
python -m pip install -r requirements.txt
python manage.py migrate
python manage.py runserver
```

## Run the frontend

```bash
cd frontend
npm install
npm run dev
```

The React app uses a Vite proxy so requests to `/api/*` go to the Django server at `http://127.0.0.1:8000`.
