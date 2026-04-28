# AgriConnect - A Comprehensive Solution for Farmers and Customers


AgriConnect is a web-based platform designed to bridge the gap between farmers and customers by providing a marketplace where farmers can list their products, and customers can place orders directly. The platform also offers various features like a chatbot for farming-related queries, blogs, dashboards, and an order management system.

## Features

- **Marketplace**: Farmers can list their products for sale, and customers can browse and purchase them.
- **Chatbot**: Farmers and Users can ask farming-related questions and receive instant replies from an AI-powered chatbot.
- **Blogs**: Farmers can write blogs about their experiences, farming techniques, and more. Users can read and react to these blogs.
- **Dashboards**: Separate dashboards for farmers and customers to manage orders, products, and profiles.
- **Order Management**: A system to handle and track customer orders efficiently.

## Technologies Used

- **Frontend**: 
  - React.js
  - Tailwind CSS
  - Axios
- **Backend**: 
  - Node.js
  - Express.js
  - MongoDB (with Mongoose)
- **Authentication**: 
  - JWT (JSON Web Tokens) for secure login and authentication.
- **Other Tools**:
  - Bcrypt for password hashing
  - CORS for cross-origin requests
  - Heroicons and Font Awesome for UI icons

## Installation

### Prerequisites

Before you begin, ensure you have the following installed:
- [Node.js](https://nodejs.org/) (v16 or higher)
- [MongoDB](https://www.mongodb.com/) (local or cloud)
- [Git](https://git-scm.com/)

### Steps to Set Up

1. Clone the repository:

   ```bash
   git clone https://github.com/irshad017/AgriConnect.git
2. Navigate to the Project Directory:   
   ```bash
   cd AgriConnect
3. Install dependencies
   ```bash
   # Install frontend dependencies
    cd frontend
    npm install
    
    # Install backend dependencies
    cd backend
    npm install
4.Start the Application:
  ```bash
  # Start the frontend dev server (Vite)
  cd Frontend
  npm run dev

  # Start the backend server
  cd Backend
  # dev (auto-reload):
  npm run dev
  # or run once:
  npm run start
  ```

---

## Environment variables & API keys (what you need and how to get them)

Below are the environment variables used by the project and short steps to obtain them.

- MONGODB_URI (required)
  - Use MongoDB Atlas (recommended) or a local MongoDB instance.
  - Atlas steps: create a free cluster → Database Access → Create DB user (username/password) → Network Access → Add your IP or 0.0.0.0/0 (dev) → Connect → Copy the connection string and replace <username> and <password>.
  - Example: `mongodb+srv://<username>:<password>@cluster0.mongodb.net/AgriConnect`

- JWT_SECRET (required)
  - Any long, random string. Generate with Node: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`

- VITE_OPENWEATHER_API_KEY (optional for weather feature)
  - Sign up at https://openweathermap.org/, create an API key in your account, and put it in `Frontend/.env` as `VITE_OPENWEATHER_API_KEY`.

- VITE_GOOGLE_API_KEY (optional for the Chatbot frontend)
  - If using Google Generative AI from the frontend, get an API key or service account from Google Cloud:
    1. Create or select a Google Cloud project.
    2. Enable the Generative AI / Vertex AI API (or the specific API you need).
    3. Create credentials (API key or service account key).
    4. Add the key to `Frontend/.env` as `VITE_GOOGLE_API_KEY` **only for quick testing**.
  - IMPORTANT SECURITY NOTE: Do **not** expose API keys in client-side code for production. This repository now includes a server-side proxy endpoint (`POST /api/chat`) — set `GOOGLE_API_KEY` in `Backend/.env` and the frontend will call the backend proxy so the key remains secret.

  - How to test the chatbot after setting `GOOGLE_API_KEY` in the backend:
    1. Start the backend: `cd Backend && npm run dev` (or `npm run start`).
    2. Start the frontend: `cd Frontend && npm run dev`.
    3. From the app Chatbot UI, send a message — the frontend will POST to `/api/chat` and the server will forward the request to Google Generative AI.
    4. Alternately test with curl:
       ```bash
       curl -X POST "http://localhost:5000/api/chat" -H "Content-Type: application/json" -d '{"message":"Hello"}'
       ```

  - If you previously committed keys or `.env`, rotate/replace those keys and remove the files from the repo history if needed (I can help with those git steps).
General notes:
- Copy `.env.example` to `.env` in the project root and to `Frontend/.env` and `Backend/.env` as appropriate, then fill in real values.
- Do not commit `.env` to source control.

If you want, I can add a small server-side proxy for the chatbot (recommended) so your Google API key is never exposed in the browser.

