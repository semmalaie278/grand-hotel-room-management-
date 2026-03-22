const express = require('express');
const mysql = require('mysql2/promise');
const cors = require('cors');
require('dotenv').config();

const app = express();
const port = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static('public'));

// Database connection
const pool = mysql.createPool({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'hotel_reservation',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

// Initialize database schema and seed sample data if empty
async function initDb() {
    let connection;
    try {
        connection = await pool.getConnection();

        // Create tables
        await connection.query(`
            CREATE TABLE IF NOT EXISTS Guests (
                guest_id INT AUTO_INCREMENT PRIMARY KEY,
                guest_name VARCHAR(255) NOT NULL,
                phone_number VARCHAR(50) NOT NULL,
                email VARCHAR(255),
                address TEXT,
                id_proof VARCHAR(255)
            )
        `);
        await connection.query(`
            CREATE TABLE IF NOT EXISTS Rooms (
                room_id INT AUTO_INCREMENT PRIMARY KEY,
                room_number VARCHAR(50) NOT NULL UNIQUE,
                room_type ENUM('Single', 'Double', 'Deluxe') NOT NULL,
                price_per_night DECIMAL(10, 2) NOT NULL,
                status ENUM('Available', 'Booked') DEFAULT 'Available'
            )
        `);
        await connection.query(`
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
            )
        `);

        // Seed sample data only if tables are empty
        const [[guestCount]] = await connection.query("SELECT COUNT(*) as cnt FROM Guests");
        if (guestCount.cnt === 0) {
            await connection.query(`
                INSERT INTO Guests (guest_name, phone_number, email, address, id_proof) VALUES
                ('Ravi Kumar',    '9876543210', 'ravi.kumar@email.com',   '12 MG Road, Bangalore',        'AADHAR-1234567890'),
                ('Priya Sharma',  '9812345678', 'priya.sharma@email.com', '45 Park Street, Kolkata',      'PASSPORT-B9876543'),
                ('Arjun Mehta',   '9988776655', 'arjun.mehta@email.com',  '7 Linking Road, Mumbai',       'DL-MH0120150012345'),
                ('Sneha Reddy',   '9123456780', 'sneha.reddy@email.com',  '91 Jubilee Hills, Hyderabad',  'AADHAR-9876543210'),
                ('Mohammed Faiz', '9001122334', 'faiz.m@email.com',       '3 Connaught Place, New Delhi', 'PASSPORT-Z1234567')
            `);
            console.log("Seeded sample guests.");
        }

        const [[roomCount]] = await connection.query("SELECT COUNT(*) as cnt FROM Rooms");
        if (roomCount.cnt === 0) {
            await connection.query(`
                INSERT INTO Rooms (room_number, room_type, price_per_night, status) VALUES
                ('101', 'Single', 1500.00, 'Available'),
                ('102', 'Single', 1500.00, 'Booked'),
                ('201', 'Double', 2500.00, 'Available'),
                ('202', 'Double', 2500.00, 'Available'),
                ('301', 'Deluxe', 5000.00, 'Available'),
                ('302', 'Deluxe', 5000.00, 'Booked'),
                ('103', 'Single', 1600.00, 'Available'),
                ('203', 'Double', 2800.00, 'Available'),
                ('303', 'Deluxe', 5500.00, 'Available')
            `);
            console.log("Seeded sample rooms.");
        }

        const [[bookingCount]] = await connection.query("SELECT COUNT(*) as cnt FROM Bookings");
        if (bookingCount.cnt === 0) {
            await connection.query(`
                INSERT INTO Bookings (guest_id, room_id, check_in_date, check_out_date, total_amount, booking_status) VALUES
                (1, 2, '2026-03-10', '2026-03-13', 4500.00,  'Confirmed'),
                (2, 6, '2026-03-15', '2026-03-18', 15000.00, 'Confirmed'),
                (3, 3, '2026-03-01', '2026-03-04', 7500.00,  'Confirmed'),
                (4, 1, '2026-02-20', '2026-02-22', 3000.00,  'Confirmed'),
                (5, 5, '2026-02-28', '2026-03-03', 15000.00, 'Cancelled')
            `);
            console.log("Seeded sample bookings.");
        }

        console.log("Database initialized successfully.");
    } catch (err) {
        console.error("Warning: Could not initialize tables. Ensure database 'hotel_reservation' exists.", err.message);
    } finally {
        if (connection) connection.release();
    }
}

initDb();

// Routes

// --- Dashboard ---
app.get('/api/dashboard', async (req, res) => {
    try {
        const [roomRows] = await pool.query("SELECT COUNT(*) as total_rooms, SUM(CASE WHEN status = 'Available' THEN 1 ELSE 0 END) as available_rooms FROM Rooms");
        const [bookingRows] = await pool.query("SELECT COUNT(*) as active_bookings FROM Bookings WHERE booking_status = 'Confirmed' AND check_out_date >= CURDATE()");

        res.json({
            total_rooms: roomRows[0].total_rooms || 0,
            available_rooms: roomRows[0].available_rooms || 0,
            active_bookings: bookingRows[0].active_bookings || 0
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// --- Guests ---
app.get('/api/guests', async (req, res) => {
    try {
        const [rows] = await pool.query("SELECT * FROM Guests ORDER BY guest_id DESC");
        res.json(rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Get single guest by ID
app.get('/api/guests/:id', async (req, res) => {
    try {
        const [rows] = await pool.query("SELECT * FROM Guests WHERE guest_id = ?", [req.params.id]);
        if (rows.length === 0) return res.status(404).json({ error: 'Guest not found' });
        res.json(rows[0]);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/guests', async (req, res) => {
    const { guest_name, phone_number, email, address, id_proof } = req.body;
    try {
        const [result] = await pool.query(
            "INSERT INTO Guests (guest_name, phone_number, email, address, id_proof) VALUES (?, ?, ?, ?, ?)",
            [guest_name, phone_number, email, address, id_proof]
        );
        // Return the full newly created guest record
        const [newGuest] = await pool.query("SELECT * FROM Guests WHERE guest_id = ?", [result.insertId]);
        res.json({ success: true, guest: newGuest[0] });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// --- Rooms ---
app.get('/api/rooms', async (req, res) => {
    try {
        let query = "SELECT * FROM Rooms";
        const queryParams = [];

        if (req.query.status) {
            query += " WHERE status = ?";
            queryParams.push(req.query.status);
        }

        if (req.query.type) {
            query += req.query.status ? " AND room_type = ?" : " WHERE room_type = ?";
            queryParams.push(req.query.type);
        }

        const [rows] = await pool.query(query, queryParams);
        res.json(rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/rooms', async (req, res) => {
    const { room_number, room_type, price_per_night, status } = req.body;
    try {
        const [result] = await pool.query(
            "INSERT INTO Rooms (room_number, room_type, price_per_night, status) VALUES (?, ?, ?, COALESCE(?, 'Available'))",
            [room_number, room_type, price_per_night, status]
        );
        res.json({ success: true, room_id: result.insertId });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// --- Bookings ---
app.get('/api/bookings', async (req, res) => {
    try {
        const [rows] = await pool.query(`
            SELECT b.*, g.guest_name, g.phone_number, r.room_number, r.room_type 
            FROM Bookings b
            JOIN Guests g ON b.guest_id = g.guest_id
            JOIN Rooms r ON b.room_id = r.room_id
            ORDER BY b.check_in_date DESC
        `);
        res.json(rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/bookings', async (req, res) => {
    const { guest_id, room_id, check_in_date, check_out_date, total_amount } = req.body;
    let connection;
    try {
        connection = await pool.getConnection();
        await connection.beginTransaction();

        // Check if room is available
        const [rooms] = await connection.query("SELECT status FROM Rooms WHERE room_id = ? FOR UPDATE", [room_id]);
        if (rooms.length === 0 || rooms[0].status === 'Booked') {
            throw new Error('Room is not available');
        }

        // Create booking
        const [result] = await connection.query(
            "INSERT INTO Bookings (guest_id, room_id, check_in_date, check_out_date, total_amount, booking_status) VALUES (?, ?, ?, ?, ?, 'Confirmed')",
            [guest_id, room_id, check_in_date, check_out_date, total_amount]
        );

        // Update room status
        await connection.query("UPDATE Rooms SET status = 'Booked' WHERE room_id = ?", [room_id]);

        await connection.commit();
        res.json({ success: true, booking_id: result.insertId });
    } catch (err) {
        if (connection) await connection.rollback();
        res.status(500).json({ error: err.message });
    } finally {
        if (connection) connection.release();
    }
});

app.listen(port, () => {
    console.log(`Server running on http://localhost:${port}`);
});
