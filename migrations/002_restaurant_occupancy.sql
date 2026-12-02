-- 002 · Ocupación del salón (personas presentes según Fudo). Aditiva.
-- La escribe fudo-sync (función fudo_set_occupancy, ver 003). APLICADA en almuerzov5 el 2026-12-02.
-- RLS activo y SIN políticas: el navegador no la lee; se consulta vía get_occupancy_ratio (sin cifras).
BEGIN;
CREATE TABLE IF NOT EXISTS public.restaurant_occupancy (
  restaurant_id uuid PRIMARY KEY REFERENCES public.restaurants(id) ON DELETE CASCADE,
  people        integer NOT NULL CHECK (people >= 0),
  updated_at    timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.restaurant_occupancy ENABLE ROW LEVEL SECURITY;
COMMIT;
