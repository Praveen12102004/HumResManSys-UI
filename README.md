# Prav Manpower ERP — UI (Frontend)

React 19 + TypeScript + Vite + Tailwind CSS + Option 4 Enterprise SaaS Design System.

## Local Development
```bash
cp .env.example .env
npm install
npm run dev
```

## Free Hosting (Vercel or Cloudflare Pages)
- **Root Directory**: `ui` (or push this folder as its own GitHub repo)
- **Build Command**: `npm run build`
- **Output Directory**: `dist`
- **Environment Variable**:
  - `VITE_API_BASE_URL=https://<your-render-api>.onrender.com/api/v1`
  - `VITE_MAP_TILE_URL=https://tile.openstreetmap.org/{z}/{x}/{y}.png`

Includes `vercel.json` and `public/_redirects` for React Router SPA routing.
