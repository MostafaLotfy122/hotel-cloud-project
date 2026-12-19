INSERT INTO hotels (name, city, country, timezone) VALUES
  ('Nile Grand Hotel',  'Cairo', 'Egypt', 'Africa/Cairo'),
  ('Marina Bay Resort', 'Dubai', 'UAE',   'Asia/Dubai'),
  ('Rive Gauche Palace','Paris', 'France','Europe/Paris');

INSERT INTO rooms (hotel_id, room_number, room_type, base_price, image_key)
SELECT h.id, r.num, r.type, r.price, 'rooms/' || r.type || '.jpg'
FROM hotels h
CROSS JOIN (VALUES
  ('101','standard', 90.00), ('102','standard', 90.00), ('103','standard', 90.00),
  ('201','deluxe',  150.00), ('202','deluxe',  150.00),
  ('301','suite',   320.00)
) AS r(num, type, price);

INSERT INTO rate_multipliers (hotel_id, room_type)
SELECT h.id, t.type FROM hotels h CROSS JOIN (VALUES ('standard'),('deluxe'),('suite')) t(type);
