CREATE DATABASE IF NOT EXISTS hotel_reservation;
USE hotel_reservation;

CREATE TABLE IF NOT EXISTS Guests (
    guest_id INT AUTO_INCREMENT PRIMARY KEY,
    guest_name VARCHAR(255) NOT NULL,
    phone_number VARCHAR(50) NOT NULL,
    email VARCHAR(255),
    address TEXT,
    id_proof VARCHAR(255)
);

CREATE TABLE IF NOT EXISTS Rooms (
    room_id INT AUTO_INCREMENT PRIMARY KEY,
    room_number VARCHAR(50) NOT NULL UNIQUE,
    room_type ENUM('Single', 'Double', 'Deluxe') NOT NULL,
    price_per_night DECIMAL(10, 2) NOT NULL,
    status ENUM('Available', 'Booked') DEFAULT 'Available'
);

CREATE TABLE IF NOT EXISTS Bookings (
    booking_id INT AUTO_INCREMENT PRIMARY KEY,
    guest_id INT,
    room_id INT,
    check_in_date DATE NOT NULL,
    check_out_date DATE NOT NULL,
    total_amount DECIMAL(10, 2) NOT NULL,
    booking_status ENUM('Confirmed', 'Cancelled') DEFAULT 'Confirmed',
    FOREIGN KEY (guest_id) REFERENCES Guests(guest_id) ON DELETE CASCADE,
    FOREIGN KEY (room_id) REFERENCES Rooms(room_id) ON DELETE CASCADE
);

-- =============================================
--  SAMPLE DATA
-- =============================================

-- Sample Guests
INSERT IGNORE INTO Guests (guest_id, guest_name, phone_number, email, address, id_proof) VALUES
(1, 'Ravi Kumar',      '9876543210', 'ravi.kumar@email.com',    '12 MG Road, Bangalore',        'AADHAR-1234567890'),
(2, 'Priya Sharma',    '9812345678', 'priya.sharma@email.com',  '45 Park Street, Kolkata',      'PASSPORT-B9876543'),
(3, 'Arjun Mehta',     '9988776655', 'arjun.mehta@email.com',   '7 Linking Road, Mumbai',       'DL-MH0120150012345'),
(4, 'Sneha Reddy',     '9123456780', 'sneha.reddy@email.com',   '91 Jubilee Hills, Hyderabad',  'AADHAR-9876543210'),
(5, 'Mohammed Faiz',   '9001122334', 'faiz.m@email.com',        '3 Connaught Place, New Delhi', 'PASSPORT-Z1234567');

-- Sample Rooms
INSERT IGNORE INTO Rooms (room_id, room_number, room_type, price_per_night, status) VALUES
(1, '101', 'Single', 1500.00, 'Available'),
(2, '102', 'Single', 1500.00, 'Booked'),
(3, '201', 'Double', 2500.00, 'Available'),
(4, '202', 'Double', 2500.00, 'Available'),
(5, '301', 'Deluxe', 5000.00, 'Available'),
(6, '302', 'Deluxe', 5000.00, 'Booked'),
(7, '103', 'Single', 1600.00, 'Available'),
(8, '203', 'Double', 2800.00, 'Available'),
(9, '303', 'Deluxe', 5500.00, 'Available');

-- Sample Bookings (linked to sample guests and rooms)
INSERT IGNORE INTO Bookings (booking_id, guest_id, room_id, check_in_date, check_out_date, total_amount, booking_status) VALUES
(1, 1, 2, '2026-03-10', '2026-03-13', 4500.00,  'Confirmed'),
(2, 2, 6, '2026-03-15', '2026-03-18', 15000.00, 'Confirmed'),
(3, 3, 3, '2026-03-01', '2026-03-04', 7500.00,  'Confirmed'),
(4, 4, 1, '2026-02-20', '2026-02-22', 3000.00,  'Confirmed'),
(5, 5, 5, '2026-02-28', '2026-03-03', 15000.00, 'Cancelled');
