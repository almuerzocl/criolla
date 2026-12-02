-- 003 · Funciones de la ocupación del salón (APLICADAS en almuerzov5 el 2026-12-02). Depende de 002.
-- fudo_set_occupancy: la usa fudo-sync (rol fudo_svc) para guardar las personas; anon NO puede ejecutarla.
-- get_occupancy_ratio: lectura pública SIN cifras (solo proporción 0..1 y hora); la consume el Worker /api/ocupacion.
CREATE OR REPLACE FUNCTION public.fudo_set_occupancy(p_restaurant uuid, p_people integer)
RETURNS void LANGUAGE sql SECURITY DEFINER SET search_path = public, pg_temp AS $$
  INSERT INTO public.restaurant_occupancy (restaurant_id, people, updated_at)
  VALUES (p_restaurant, greatest(p_people, 0), now())
  ON CONFLICT (restaurant_id) DO UPDATE SET people = EXCLUDED.people, updated_at = now();
$$;
REVOKE ALL ON FUNCTION public.fudo_set_occupancy(uuid, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.fudo_set_occupancy(uuid, integer) TO fudo_svc, service_role;

CREATE OR REPLACE FUNCTION public.get_occupancy_ratio(p_restaurant uuid)
RETURNS TABLE (ratio numeric, updated_at timestamptz) LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, pg_temp AS $$
  SELECT least(o.people::numeric / r.capacity, 1), o.updated_at
    FROM public.restaurant_occupancy o JOIN public.restaurants r ON r.id = o.restaurant_id
   WHERE o.restaurant_id = p_restaurant AND r.capacity > 0;
$$;
REVOKE ALL ON FUNCTION public.get_occupancy_ratio(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_occupancy_ratio(uuid) TO anon, authenticated, service_role;
