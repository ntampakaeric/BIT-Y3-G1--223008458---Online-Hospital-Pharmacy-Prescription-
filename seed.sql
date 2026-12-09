-- Demo data. All three users have the password: Password123!
USE pharmacy_db;

INSERT INTO users (username, email, password_hash, role) VALUES
 ('dr_mugabo', 'mugabo@hospital.rw', '$2y$12$evnGaqOh5ynpr8rnc9Kc7OU0mewJBgrsRmvyGM8tgcp2QdX8Ixd7i', 'doctor'),
 ('dr_uwase',  'uwase@hospital.rw',  '$2y$12$evnGaqOh5ynpr8rnc9Kc7OU0mewJBgrsRmvyGM8tgcp2QdX8Ixd7i', 'doctor'),
 ('ph_keza',   'keza@hospital.rw',   '$2y$12$evnGaqOh5ynpr8rnc9Kc7OU0mewJBgrsRmvyGM8tgcp2QdX8Ixd7i', 'pharmacist');

INSERT INTO patients (full_name, dob, phone) VALUES
 ('Alice Mukamana',   '1990-04-12', '0788111222'),
 ('Jean Bosco Habimana', '1985-09-30', '0788333444'),
 ('Grace Uwimana',    '2001-01-18', '0722555666'),
 ('Eric Nsengimana',  '1972-11-05', '0733777888'),
 ('Diane Ingabire',   '2015-06-21', '0788999000');

INSERT INTO prescriptions (patient_id, doctor_id, issued_date, status) VALUES
 (1, 1, '2026-11-10', 'dispensed'),
 (2, 1, '2026-11-15', 'verified'),
 (3, 2, '2026-11-18', 'pending'),
 (1, 2, '2026-11-19', 'pending'),
 (4, 1, '2026-11-12', 'rejected');

INSERT INTO prescription_items (prescription_id, medicine_name, dosage, quantity, quantity_dispensed) VALUES
 (1, 'Amoxicillin', '500mg, 3 times daily for 7 days', 21, 21),
 (1, 'Paracetamol', '1000mg when needed',              10, 10),
 (2, 'Metformin',   '850mg, twice daily',               60, 0),
 (3, 'Ibuprofen',   '400mg, twice daily after meals',   14, 0),
 (3, 'Omeprazole',  '20mg, once daily',                 14, 0),
 (4, 'Amoxicillin', '250mg, 3 times daily',             15, 0),
 (5, 'Atenolol',    '50mg, once daily',                 30, 0);
