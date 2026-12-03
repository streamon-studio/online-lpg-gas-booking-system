-- Relational SQL reference schema for Online LPG Gas Booking System
-- Matches the entities stored by backend/db/store.js

CREATE TABLE IF NOT EXISTS cylinders (
  id VARCHAR(20) PRIMARY KEY,
  code VARCHAR(20) NOT NULL UNIQUE,
  name VARCHAR(120) NOT NULL,
  category VARCHAR(40) NOT NULL,
  weight_kg DECIMAL(5,2) NOT NULL,
  price DECIMAL(10,2) NOT NULL,
  stock INT NOT NULL DEFAULT 0,
  delivery_window VARCHAR(60) NOT NULL,
  description TEXT
);

CREATE TABLE IF NOT EXISTS customers (
  id VARCHAR(30) PRIMARY KEY,
  consumer_no VARCHAR(30) NOT NULL UNIQUE,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(160) NOT NULL UNIQUE,
  phone VARCHAR(20) NOT NULL,
  address TEXT NOT NULL,
  pincode VARCHAR(10) NOT NULL,
  connection_type VARCHAR(60) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS delivery_staff (
  id VARCHAR(20) PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  phone VARCHAR(20) NOT NULL,
  zone VARCHAR(120) NOT NULL,
  active BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS bookings (
  id VARCHAR(30) PRIMARY KEY,
  consumer_no VARCHAR(30) NOT NULL,
  customer_name VARCHAR(120) NOT NULL,
  phone VARCHAR(20) NOT NULL,
  address TEXT NOT NULL,
  pincode VARCHAR(10) NOT NULL,
  cylinder_id VARCHAR(20) NOT NULL,
  cylinder_name VARCHAR(120) NOT NULL,
  quantity INT NOT NULL DEFAULT 1,
  unit_price DECIMAL(10,2) NOT NULL,
  total_amount DECIMAL(10,2) NOT NULL,
  delivery_slot VARCHAR(60) NOT NULL,
  payment_mode VARCHAR(40) NOT NULL,
  payment_status VARCHAR(20) NOT NULL DEFAULT 'Pending',
  status VARCHAR(30) NOT NULL DEFAULT 'Pending',
  delivery_staff VARCHAR(120) DEFAULT '',
  remarks TEXT,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (cylinder_id) REFERENCES cylinders(id)
);

CREATE TABLE IF NOT EXISTS connection_applications (
  id VARCHAR(30) PRIMARY KEY,
  applicant_name VARCHAR(120) NOT NULL,
  phone VARCHAR(20) NOT NULL,
  email VARCHAR(160) NOT NULL,
  id_type VARCHAR(40) NOT NULL,
  id_last4 VARCHAR(8) NOT NULL,
  connection_type VARCHAR(60) NOT NULL,
  package_type VARCHAR(80) NOT NULL,
  address TEXT NOT NULL,
  pincode VARCHAR(10) NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'Pending',
  assigned_consumer_no VARCHAR(30) DEFAULT '',
  admin_remarks TEXT,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
