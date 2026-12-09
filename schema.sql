-- Online Hospital Pharmacy Prescription: schema (3NF, InnoDB, utf8mb4)
CREATE DATABASE IF NOT EXISTS pharmacy_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE pharmacy_db;

DROP TABLE IF EXISTS prescription_items;
DROP TABLE IF EXISTS prescriptions;
DROP TABLE IF EXISTS patients;
DROP TABLE IF EXISTS users;

CREATE TABLE users (
  user_id       INT UNSIGNED NOT NULL AUTO_INCREMENT,
  username      VARCHAR(30)  NOT NULL,
  email         VARCHAR(120) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role          ENUM('doctor','pharmacist') NOT NULL,
  created_at    TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id),
  UNIQUE KEY uq_users_username (username),
  UNIQUE KEY uq_users_email (email)
) ENGINE=InnoDB;

CREATE TABLE patients (
  patient_id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  full_name  VARCHAR(100) NOT NULL,
  dob        DATE         NOT NULL,
  phone      VARCHAR(20)  NOT NULL,
  PRIMARY KEY (patient_id),
  KEY idx_patients_name (full_name)
) ENGINE=InnoDB;

CREATE TABLE prescriptions (
  prescription_id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  patient_id      INT UNSIGNED NOT NULL,
  doctor_id       INT UNSIGNED NOT NULL,
  issued_date     DATE         NOT NULL,
  status          ENUM('pending','verified','dispensed','rejected') NOT NULL DEFAULT 'pending',
  PRIMARY KEY (prescription_id),
  KEY idx_rx_patient (patient_id),
  KEY idx_rx_doctor (doctor_id),
  KEY idx_rx_status (status),
  CONSTRAINT fk_rx_patient FOREIGN KEY (patient_id) REFERENCES patients (patient_id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_rx_doctor  FOREIGN KEY (doctor_id)  REFERENCES users (user_id)       ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB;

CREATE TABLE prescription_items (
  item_id            INT UNSIGNED NOT NULL AUTO_INCREMENT,
  prescription_id    INT UNSIGNED NOT NULL,
  medicine_name      VARCHAR(100) NOT NULL,
  dosage             VARCHAR(100) NOT NULL,
  quantity           INT UNSIGNED NOT NULL,
  quantity_dispensed INT UNSIGNED NOT NULL DEFAULT 0,
  PRIMARY KEY (item_id),
  KEY idx_items_rx (prescription_id),
  CONSTRAINT fk_items_rx FOREIGN KEY (prescription_id) REFERENCES prescriptions (prescription_id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT chk_qty_positive CHECK (quantity > 0),
  CONSTRAINT chk_dispensed_le_qty CHECK (quantity_dispensed <= quantity)
) ENGINE=InnoDB;
