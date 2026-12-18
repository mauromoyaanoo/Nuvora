# Nuvora

Plataforma personal de Nuvora: ventas, costos, productos, clientes, proyectos, agenda y bitácora.

## 1. Supabase (login)
1. Crea un proyecto gratis en supabase.com.
2. Authentication → Users → Add user: tu correo y contraseña (marca "Auto confirm").
3. Authentication → Providers → Email: desactiva **Allow new users to sign up** (así solo entras tú).
4. Project Settings → API: copia **Project URL** y **anon public key**.

## 2. Local
```
cp .env.example .env   # pega URL y key
npm install
npm run dev
```

## 3. GitHub Pages
1. Crea un repo en GitHub y sube este código a la rama `main`.
2. Settings → Secrets and variables → Actions: agrega `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY`.
3. Settings → Pages → Source: **GitHub Actions**.
4. Cada `push` a `main` publica el sitio solo.
