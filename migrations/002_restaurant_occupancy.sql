-- 002 · Ocupación del salón (personas presentes según Fudo). Aditiva.
-- La escribe fudo-sync (o el Worker de este sitio si la sincronización no corre) con la service key.
-- RLS activo y SIN políticas públicas: el navegador no la lee; solo el Worker /api/ocupacion (service key).
BEGIN;
CREATE TABLE IF NOT EXISTS public.restaurant_occupancy (
  restaurant_id uuid PRIMARY KEY REFERENCES public.restaurants(id) ON DELETE CASCADE,
  people        integer NOT NULL CHECK (people >= 0),
  updated_at    timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.restaurant_occupancy ENABLE ROW LEVEL SECURITY;
COMMIT;
