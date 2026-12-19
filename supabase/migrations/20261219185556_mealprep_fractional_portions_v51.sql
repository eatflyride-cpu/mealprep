ALTER TABLE mp_house.items ADD CONSTRAINT analytics51_body_check CHECK (
 kind <> 'analytics' OR COALESCE(
 jsonb_typeof(body->'amount')='number'
 AND (body->>'amount')::numeric BETWEEN 0 AND 1000000
 AND body->>'type' IN ('purchase','cook','meal')
 AND body->>'date' ~ '^\d{4}-\d{2}-\d{2}$'
 AND (body->>'type'='purchase' OR ((body->>'amount')::numeric>0 AND body->>'recipe' IS NOT NULL))
 AND (body->>'type'<>'meal' OR body->>'member' IS NOT NULL),false));
ALTER TABLE mp_house.items DROP CONSTRAINT analytics47_body_check;
