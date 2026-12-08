# 🎀 Mi Closet

Tu armario digital con estética scrapbook 2000s. Subís fotos de tu ropa, la app les quita el fondo,
las etiquetás y las ves puestas en tu muñeca personalizada.

## Qué tiene

- **Closet** (`src/pages/Closet.tsx`): subir prendas con foto (cámara o galería), recorte automático del fondo
  en el celular, detección automática de colores y de posibles estampados, y etiquetas de categoría, temporada y estilo.
- **Probador** (`src/pages/Probador.tsx`): la muñeca con flechas para pasar las prendas de arriba, abajo, zapatos y abrigo;
  candados 🔒 para dejar fija una prenda, botón 🎲 y guardado de looks.
- **Inspirame** (`src/pages/Inspirame.tsx`): buscás "cumpleaños", "oficina", "algo rosa"… y te arma looks
  (motor de reglas en `src/lib/recommend.ts`: estilo, temporada, armonía de colores y estampados).
- **Favs**: tus looks guardados.
- **Yo** (`src/pages/Muneca.tsx`): muñeca personalizable (piel, ojos, pelo, peinado, labios, sombra, anteojos, pecas).
  El dibujo está en `src/components/Doll.tsx`.
- Se instala en el celu como app (PWA).

## Stack

React + TypeScript + Vite · Supabase (login, base de datos y fotos) · `@imgly/background-removal` para el recorte.

## Correr en la compu

```bash
npm install
npm run dev
```

Las claves públicas de Supabase están en `.env`. La clave "publishable" puede estar a la vista;
los datos están protegidos con Row Level Security.
