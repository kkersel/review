-- SQL дамп данных из Supabase базы

-- Данные для таблицы users
INSERT INTO users (id, username, first_name, last_name, avatar_url, ntrp_level, description, is_searching_partner, created_at, updated_at, is_admin) VALUES ('5994950143', 'needwi', 'Александр', '', 'https://t.me/i/userpic/320/M5-d71Q2i5w3ZKU_sPRTHpNUFN6y48t3usDiqYmcGlyTQuq7z4ViHIEr8QK8NIxC.svg', NULL, NULL, false, '2025-11-20T02:11:19.972031+00:00', '2025-11-20T04:03:38.27122+00:00', false);
INSERT INTO users (id, username, first_name, last_name, avatar_url, ntrp_level, description, is_searching_partner, created_at, updated_at, is_admin) VALUES ('271321007', 'INNV1', 'Александр', '', 'https://t.me/i/userpic/320/h1-MKDcBmD6tVIbPpQ9WnPNy6JvDfN1nTkvhCjRZaUg.svg', '5', '44t4t454t5', true, '2025-11-19T23:45:06.744725+00:00', '2025-11-20T05:04:36.054636+00:00', true);

-- Данные для таблицы locations
INSERT INTO locations (id, name, address, description, created_at, updated_at) VALUES (1, 'САО', 'ТЦ НЕВА', '4 Корта', '2025-11-19T23:49:28.065067+00:00', '2025-11-19T23:49:28.065067+00:00');

-- Данные для таблицы courts
INSERT INTO courts (id, location_id, name, court_type, description, image_url, is_active, created_at, updated_at) VALUES (1, 1, 'Корт №4', 'hard', '', 'https://www.metrtv.ru/UserFiles/6(128).jpg', true, '2025-11-19T23:50:53.309539+00:00', '2025-11-19T23:50:53.309539+00:00');
INSERT INTO courts (id, location_id, name, court_type, description, image_url, is_active, created_at, updated_at) VALUES (2, 1, 'Корт №1', 'clay', '', 'https://avatars.mds.yandex.net/get-altay/1924793/2a0000016b143b6682ce30ab2c757745ad3f/XXXL', true, '2025-11-19T23:51:26.191921+00:00', '2025-11-19T23:51:26.191921+00:00');
INSERT INTO courts (id, location_id, name, court_type, description, image_url, is_active, created_at, updated_at) VALUES (3, 1, 'Корт №2', 'clay', '', 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSIxjF5O0b3jAGdwillBLgXeTIjHLd7nsHnZA&s', true, '2025-11-19T23:52:09.933662+00:00', '2025-11-19T23:52:09.933662+00:00');

-- Данные для таблицы bookings
INSERT INTO bookings (id, user_id, court_id, date, start_time, end_time, status, booking_duration, created_at, updated_at) VALUES (20, '5994950143', 1, '2025-11-23', '12:00:00', '13:00:00', 'active', 60, '2025-11-20T03:27:30.86219+00:00', '2025-11-20T03:27:30.86219+00:00');
INSERT INTO bookings (id, user_id, court_id, date, start_time, end_time, status, booking_duration, created_at, updated_at) VALUES (29, '271321007', 2, '2025-11-20', '07:00:00', '08:00:00', 'active', 60, '2025-11-20T04:30:42.276769+00:00', '2025-11-20T04:30:42.276769+00:00');
INSERT INTO bookings (id, user_id, court_id, date, start_time, end_time, status, booking_duration, created_at, updated_at) VALUES (32, '271321007', 1, '2025-11-20', '09:00:00', '10:00:00', 'active', 60, '2025-11-20T04:32:36.095107+00:00', '2025-11-20T04:32:36.095107+00:00');
INSERT INTO bookings (id, user_id, court_id, date, start_time, end_time, status, booking_duration, created_at, updated_at) VALUES (34, '271321007', 3, '2025-11-21', '16:00:00', '17:00:00', 'active', 60, '2025-11-20T04:33:04.922138+00:00', '2025-11-20T04:33:04.922138+00:00');
INSERT INTO bookings (id, user_id, court_id, date, start_time, end_time, status, booking_duration, created_at, updated_at) VALUES (36, '271321007', 2, '2025-11-29', '18:00:00', '19:00:00', 'active', 60, '2025-11-20T04:53:15.139728+00:00', '2025-11-20T04:53:15.139728+00:00');

