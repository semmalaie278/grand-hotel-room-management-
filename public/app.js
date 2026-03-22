const API_URL = '/api';

// ── Hardcoded Fallback Sample Data ──────────────────────────
const SAMPLE_GUESTS = [
    { guest_id: 1, guest_name: 'Ravi Kumar', phone_number: '9876543210', email: 'ravi.kumar@email.com', address: '12 MG Road, Bangalore', id_proof: 'AADHAR-1234567890' },
    { guest_id: 2, guest_name: 'Priya Sharma', phone_number: '9812345678', email: 'priya.sharma@email.com', address: '45 Park Street, Kolkata', id_proof: 'PASSPORT-B9876543' },
    { guest_id: 3, guest_name: 'Arjun Mehta', phone_number: '9988776655', email: 'arjun.mehta@email.com', address: '7 Linking Road, Mumbai', id_proof: 'DL-MH0120150012345' },
    { guest_id: 4, guest_name: 'Sneha Reddy', phone_number: '9123456780', email: 'sneha.reddy@email.com', address: '91 Jubilee Hills, Hyderabad', id_proof: 'AADHAR-9876543210' },
    { guest_id: 5, guest_name: 'Mohammed Faiz', phone_number: '9001122334', email: 'faiz.m@email.com', address: '3 Connaught Place, New Delhi', id_proof: 'PASSPORT-Z1234567' }
];

const SAMPLE_ROOMS = [
    { room_id: 1, room_number: '101', room_type: 'Single', price_per_night: 1500.00, status: 'Available' },
    { room_id: 2, room_number: '102', room_type: 'Single', price_per_night: 1500.00, status: 'Booked' },
    { room_id: 3, room_number: '201', room_type: 'Double', price_per_night: 2500.00, status: 'Available' },
    { room_id: 4, room_number: '202', room_type: 'Double', price_per_night: 2500.00, status: 'Available' },
    { room_id: 5, room_number: '301', room_type: 'Deluxe', price_per_night: 5000.00, status: 'Available' },
    { room_id: 6, room_number: '302', room_type: 'Deluxe', price_per_night: 5000.00, status: 'Booked' },
    { room_id: 7, room_number: '103', room_type: 'Single', price_per_night: 1600.00, status: 'Available' },
    { room_id: 8, room_number: '203', room_type: 'Double', price_per_night: 2800.00, status: 'Available' },
    { room_id: 9, room_number: '303', room_type: 'Deluxe', price_per_night: 5500.00, status: 'Available' }
];

const SAMPLE_BOOKINGS = [
    { booking_id: 1, guest_name: 'Ravi Kumar', room_number: '102', room_type: 'Single', check_in_date: '2026-03-10', check_out_date: '2026-03-13', total_amount: 4500.00, booking_status: 'Confirmed' },
    { booking_id: 2, guest_name: 'Priya Sharma', room_number: '302', room_type: 'Deluxe', check_in_date: '2026-03-15', check_out_date: '2026-03-18', total_amount: 15000.00, booking_status: 'Confirmed' },
    { booking_id: 3, guest_name: 'Arjun Mehta', room_number: '201', room_type: 'Double', check_in_date: '2026-03-01', check_out_date: '2026-03-04', total_amount: 7500.00, booking_status: 'Confirmed' },
    { booking_id: 4, guest_name: 'Sneha Reddy', room_number: '101', room_type: 'Single', check_in_date: '2026-02-20', check_out_date: '2026-02-22', total_amount: 3000.00, booking_status: 'Confirmed' },
    { booking_id: 5, guest_name: 'Mohammed Faiz', room_number: '301', room_type: 'Deluxe', check_in_date: '2026-02-28', check_out_date: '2026-03-03', total_amount: 15000.00, booking_status: 'Cancelled' }
];

// In-memory store for new entries added during the session
let localGuests = [...SAMPLE_GUESTS];
let localRooms = [...SAMPLE_ROOMS];
let localBookings = [...SAMPLE_BOOKINGS];
let nextGuestId = 6;
let nextRoomId = 10;
let nextBookingId = 6;

// Flag: are we connected to the real DB?
let dbConnected = false;

// ── Safe Fetch: falls back gracefully on network errors ──────
async function safeFetch(url, options) {
    try {
        const res = await fetch(url, options);
        return { ok: res.ok, data: await res.json() };
    } catch {
        return { ok: false, data: null };
    }
}

// ── Utility: Show Alert ──────────────────────────────────────
function showAlert(message, type = 'success') {
    const alertBox = document.getElementById('alert-box');
    if (!alertBox) return;
    alertBox.textContent = message;
    alertBox.className = `alert-${type}`;
    alertBox.style.display = 'block';
    setTimeout(() => { alertBox.style.display = 'none'; }, 3500);
}

// ── Utility: Highlight a new table row ──────────────────────
function highlightRow(row) {
    row.classList.add('row-new');
    setTimeout(() => row.classList.remove('row-new'), 2500);
}

// ── Dashboard ────────────────────────────────────────────────
async function loadDashboard() {
    const { ok, data } = await safeFetch(`${API_URL}/dashboard`);
    dbConnected = ok && data && !data.error;

    let totalRooms, availableRooms, activeBookings;

    if (dbConnected) {
        totalRooms = data.total_rooms || 0;
        availableRooms = data.available_rooms || 0;
        activeBookings = data.active_bookings || 0;
    } else {
        // Compute from in-memory sample data
        totalRooms = localRooms.length;
        availableRooms = localRooms.filter(r => r.status === 'Available').length;
        activeBookings = localBookings.filter(b => b.booking_status === 'Confirmed').length;
    }

    document.getElementById('total-rooms').textContent = totalRooms;
    document.getElementById('available-rooms').textContent = availableRooms;
    document.getElementById('active-bookings').textContent = activeBookings;

    // Draw charts using local/sample data (works offline too)
    drawRoomTypeChart(localRooms);
    drawAvailabilityChart(availableRooms, totalRooms - availableRooms);
    drawRevenueChart(localBookings);
}

// ── Chart helpers ────────────────────────────────────────────
const GOLD = '#D4AF37';
const DARK_GOLD = '#b8922e';
const DARK_BG = '#1A1A1A';
const GREEN = '#28A745';
const RED = '#DC3545';

const CHART_DEFAULTS = {
    font: { family: 'Inter, sans-serif' },
    color: '#555'
};

// Grouped Bar — rooms per type, split available vs booked
function drawRoomTypeChart(rooms) {
    const canvas = document.getElementById('roomTypeChart');
    if (!canvas) return;

    const types = ['Single', 'Double', 'Deluxe'];
    const available = types.map(t => rooms.filter(r => r.room_type === t && r.status === 'Available').length);
    const booked = types.map(t => rooms.filter(r => r.room_type === t && r.status === 'Booked').length);

    new Chart(canvas, {
        type: 'bar',
        data: {
            labels: types,
            datasets: [
                {
                    label: 'Available',
                    data: available,
                    backgroundColor: 'rgba(40, 167, 69, 0.75)',
                    borderColor: GREEN,
                    borderWidth: 2,
                    borderRadius: 6
                },
                {
                    label: 'Booked',
                    data: booked,
                    backgroundColor: 'rgba(212, 175, 55, 0.75)',
                    borderColor: GOLD,
                    borderWidth: 2,
                    borderRadius: 6
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { position: 'top', labels: { ...CHART_DEFAULTS, padding: 16, usePointStyle: true } },
                tooltip: { callbacks: { label: ctx => ` ${ctx.dataset.label}: ${ctx.parsed.y} room(s)` } }
            },
            scales: {
                x: { grid: { display: false }, ticks: CHART_DEFAULTS },
                y: {
                    beginAtZero: true,
                    ticks: { ...CHART_DEFAULTS, stepSize: 1 },
                    grid: { color: 'rgba(0,0,0,0.06)' }
                }
            }
        }
    });
}

// Doughnut — overall available vs booked
function drawAvailabilityChart(available, booked) {
    const canvas = document.getElementById('availabilityChart');
    if (!canvas) return;

    new Chart(canvas, {
        type: 'doughnut',
        data: {
            labels: ['Available', 'Booked'],
            datasets: [{
                data: [available, booked],
                backgroundColor: [
                    'rgba(40, 167, 69, 0.8)',
                    'rgba(212, 175, 55, 0.8)'
                ],
                borderColor: ['#fff', '#fff'],
                borderWidth: 3,
                hoverOffset: 8
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            cutout: '65%',
            plugins: {
                legend: { position: 'bottom', labels: { ...CHART_DEFAULTS, padding: 18, usePointStyle: true } },
                tooltip: {
                    callbacks: {
                        label: ctx => {
                            const total = ctx.dataset.data.reduce((a, b) => a + b, 0);
                            const pct = total ? Math.round((ctx.parsed / total) * 100) : 0;
                            return ` ${ctx.label}: ${ctx.parsed} (${pct}%)`;
                        }
                    }
                }
            }
        }
    });
}

// Horizontal Bar — revenue per booking
function drawRevenueChart(bookings) {
    const canvas = document.getElementById('revenueChart');
    if (!canvas) return;

    const labels = bookings.map(b => `#${b.booking_id} — ${b.guest_name}`);
    const amounts = bookings.map(b => parseFloat(b.total_amount));
    const colors = bookings.map(b =>
        b.booking_status === 'Confirmed'
            ? 'rgba(212, 175, 55, 0.82)'
            : 'rgba(220, 53, 69, 0.65)'
    );
    const borders = bookings.map(b =>
        b.booking_status === 'Confirmed' ? GOLD : RED
    );

    new Chart(canvas, {
        type: 'bar',
        data: {
            labels,
            datasets: [{
                label: 'Total Amount (₹)',
                data: amounts,
                backgroundColor: colors,
                borderColor: borders,
                borderWidth: 2,
                borderRadius: 6
            }]
        },
        options: {
            indexAxis: 'y',
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false },
                tooltip: {
                    callbacks: {
                        label: ctx => ` ₹${ctx.parsed.x.toLocaleString('en-IN')}  (${ctx.dataset.label})`
                    }
                }
            },
            scales: {
                x: {
                    beginAtZero: true,
                    ticks: {
                        ...CHART_DEFAULTS,
                        callback: v => '₹' + v.toLocaleString('en-IN')
                    },
                    grid: { color: 'rgba(0,0,0,0.06)' }
                },
                y: { grid: { display: false }, ticks: { ...CHART_DEFAULTS, font: { size: 12 } } }
            }
        }
    });
}

// ── Guests ───────────────────────────────────────────────────
function guestRowHTML(g) {
    return `
        <td>${g.guest_id}</td>
        <td>${g.guest_name}</td>
        <td>${g.phone_number}</td>
        <td>${g.email || '—'}</td>
        <td>${g.address || '—'}</td>
        <td>${g.id_proof || '—'}</td>
    `;
}

function renderGuestTable(guests) {
    const tbody = document.getElementById('guests-table-body');
    if (!tbody) return;
    tbody.innerHTML = guests.map(g => `<tr>${guestRowHTML(g)}</tr>`).join('');
}

async function loadGuests() {
    const { ok, data } = await safeFetch(`${API_URL}/guests`);
    dbConnected = ok && Array.isArray(data);

    const guests = dbConnected ? data : localGuests;

    if (dbConnected) localGuests = [...guests]; // sync local store with DB
    renderGuestTable(guests);
}

async function addGuest(e) {
    e.preventDefault();
    const btn = e.target.querySelector('button[type="submit"]');
    btn.textContent = 'Saving…';
    btn.disabled = true;

    const guestData = {
        guest_name: document.getElementById('name').value.trim(),
        phone_number: document.getElementById('phone').value.trim(),
        email: document.getElementById('email').value.trim(),
        address: document.getElementById('address').value.trim(),
        id_proof: document.getElementById('id_proof').value.trim()
    };

    const { ok, data } = await safeFetch(`${API_URL}/guests`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(guestData)
    });

    let newGuest;
    if (ok && data && data.success) {
        newGuest = data.guest;
    } else {
        // Offline fallback: create locally
        newGuest = { guest_id: nextGuestId++, ...guestData };
    }

    // Add to local store and prepend to table instantly
    localGuests.unshift(newGuest);
    document.getElementById('add-guest-form').reset();

    const tbody = document.getElementById('guests-table-body');
    const tr = document.createElement('tr');
    tr.innerHTML = guestRowHTML(newGuest);
    tbody.prepend(tr);
    highlightRow(tr);

    showAlert(`✔ Guest "${newGuest.guest_name}" registered successfully!`);

    btn.textContent = 'Register Guest';
    btn.disabled = false;
}

// ── Rooms ────────────────────────────────────────────────────
function roomRowHTML(r) {
    const badge = r.status === 'Available' ? 'available' : 'booked';
    const price = parseFloat(r.price_per_night).toLocaleString('en-IN', { minimumFractionDigits: 2 });
    return `
        <td>${r.room_number}</td>
        <td>${r.room_type}</td>
        <td>₹${price}</td>
        <td><span class="badge ${badge}">${r.status}</span></td>
    `;
}

function renderRoomTable(rooms) {
    const tbody = document.getElementById('rooms-table-body');
    if (!tbody) return;
    tbody.innerHTML = rooms.map(r => `<tr>${roomRowHTML(r)}</tr>`).join('');
}

async function loadRooms() {
    const { ok, data } = await safeFetch(`${API_URL}/rooms`);
    dbConnected = ok && Array.isArray(data);

    const rooms = dbConnected ? data : localRooms;
    if (dbConnected) localRooms = [...rooms];
    renderRoomTable(rooms);
}

async function addRoom(e) {
    e.preventDefault();
    const btn = e.target.querySelector('button[type="submit"]');
    btn.textContent = 'Saving…';
    btn.disabled = true;

    const roomData = {
        room_number: document.getElementById('room_number').value.trim(),
        room_type: document.getElementById('room_type').value,
        price_per_night: parseFloat(document.getElementById('price').value),
        status: document.getElementById('status').value
    };

    const { ok, data } = await safeFetch(`${API_URL}/rooms`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(roomData)
    });

    let newRoom;
    if (ok && data && data.success) {
        newRoom = { room_id: data.room_id, ...roomData };
    } else if (data && data.error && data.error.includes('Duplicate')) {
        showAlert('Room number already exists!', 'error');
        btn.textContent = 'Add Room'; btn.disabled = false; return;
    } else {
        newRoom = { room_id: nextRoomId++, ...roomData };
    }

    localRooms.unshift(newRoom);
    document.getElementById('add-room-form').reset();

    const tbody = document.getElementById('rooms-table-body');
    const tr = document.createElement('tr');
    tr.innerHTML = roomRowHTML(newRoom);
    tbody.prepend(tr);
    highlightRow(tr);

    showAlert(`✔ Room ${newRoom.room_number} (${newRoom.room_type}) added!`);

    btn.textContent = 'Add Room';
    btn.disabled = false;
}

// ── Booking ──────────────────────────────────────────────────
async function setupBookingForm() {
    // Load guests dropdown
    const { ok: gOk, data: gData } = await safeFetch(`${API_URL}/guests`);
    const guests = (gOk && Array.isArray(gData)) ? gData : localGuests;

    const guestSelect = document.getElementById('guest_id');
    if (guestSelect) {
        guestSelect.innerHTML = `<option value="">— Select Guest —</option>` +
            guests.map(g => `<option value="${g.guest_id}">${g.guest_name} (${g.phone_number})</option>`).join('');
    }

    // Load available rooms dropdown
    const { ok: rOk, data: rData } = await safeFetch(`${API_URL}/rooms?status=Available`);
    const rooms = (rOk && Array.isArray(rData)) ? rData : localRooms.filter(r => r.status === 'Available');

    const roomSelect = document.getElementById('room_id');
    if (roomSelect) {
        roomSelect.innerHTML = rooms.length
            ? `<option value="">— Select Available Room —</option>` +
            rooms.map(r => `<option value="${r.room_id}" data-price="${r.price_per_night}">${r.room_number} — ${r.room_type} (₹${r.price_per_night}/night)</option>`).join('')
            : `<option value="">No available rooms</option>`;

        roomSelect.addEventListener('change', calculateTotal);
        document.getElementById('check_in').addEventListener('change', calculateTotal);
        document.getElementById('check_out').addEventListener('change', calculateTotal);
    }
}

function calculateTotal() {
    const roomSelect = document.getElementById('room_id');
    const checkIn = new Date(document.getElementById('check_in').value);
    const checkOut = new Date(document.getElementById('check_out').value);
    const info = document.getElementById('nights-info');

    if (roomSelect.value && !isNaN(checkIn) && !isNaN(checkOut) && checkOut > checkIn) {
        const price = parseFloat(roomSelect.options[roomSelect.selectedIndex].dataset.price);
        const days = Math.ceil((checkOut - checkIn) / (1000 * 60 * 60 * 24));
        document.getElementById('total_amount').value = (price * days).toFixed(2);
        if (info) info.textContent = `${days} night(s)  ×  ₹${price.toLocaleString('en-IN')} / night`;
    } else {
        document.getElementById('total_amount').value = '';
        if (info) info.textContent = '';
    }
}

async function createBooking(e) {
    e.preventDefault();
    const btn = e.target.querySelector('button[type="submit"]');
    btn.textContent = 'Booking…';
    btn.disabled = true;

    const guest_id = document.getElementById('guest_id').value;
    const room_id = document.getElementById('room_id').value;
    const check_in = document.getElementById('check_in').value;
    const check_out = document.getElementById('check_out').value;
    const total = document.getElementById('total_amount').value;

    const bookingData = { guest_id, room_id, check_in_date: check_in, check_out_date: check_out, total_amount: total };

    const { ok, data } = await safeFetch(`${API_URL}/bookings`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(bookingData)
    });

    let newBookingId;
    if (ok && data && data.success) {
        newBookingId = data.booking_id;
    } else if (data && data.error) {
        showAlert(`Failed: ${data.error}`, 'error');
        btn.textContent = 'Confirm Booking'; btn.disabled = false; return;
    } else {
        // Offline fallback
        newBookingId = nextBookingId++;
        const guestObj = localGuests.find(g => String(g.guest_id) === String(guest_id)) || {};
        const roomObj = localRooms.find(r => String(r.room_id) === String(room_id)) || {};
        localBookings.unshift({
            booking_id: newBookingId,
            guest_name: guestObj.guest_name || '—',
            room_number: roomObj.room_number || '—',
            room_type: roomObj.room_type || '—',
            check_in_date: check_in,
            check_out_date: check_out,
            total_amount: parseFloat(total),
            booking_status: 'Confirmed'
        });
        // Mark room as booked locally
        const lr = localRooms.find(r => String(r.room_id) === String(room_id));
        if (lr) lr.status = 'Booked';
    }

    showAlert(`✔ Booking #${newBookingId} confirmed successfully!`);
    document.getElementById('booking-form').reset();
    const info = document.getElementById('nights-info');
    if (info) info.textContent = '';
    setupBookingForm(); // refresh available rooms dropdown

    btn.textContent = 'Confirm Booking';
    btn.disabled = false;
}

// ── Booking History ──────────────────────────────────────────
async function loadBookings() {
    const { ok, data } = await safeFetch(`${API_URL}/bookings`);
    const bookings = (ok && Array.isArray(data)) ? data : localBookings;
    if (ok && Array.isArray(data)) localBookings = [...data];

    const tbody = document.getElementById('bookings-table-body');
    if (!tbody) return;

    if (bookings.length === 0) {
        tbody.innerHTML = `<tr><td colspan="7" style="text-align:center;color:#aaa;padding:20px;">No bookings yet.</td></tr>`;
        return;
    }

    tbody.innerHTML = bookings.map(b => {
        const statusClass = b.booking_status === 'Confirmed' ? 'available' : 'booked';
        const checkIn = new Date(b.check_in_date).toLocaleDateString('en-IN');
        const checkOut = new Date(b.check_out_date).toLocaleDateString('en-IN');
        const amount = parseFloat(b.total_amount).toLocaleString('en-IN', { minimumFractionDigits: 2 });
        return `<tr>
            <td>#${b.booking_id}</td>
            <td>${b.guest_name}</td>
            <td>${b.room_number} (${b.room_type})</td>
            <td>${checkIn}</td>
            <td>${checkOut}</td>
            <td>₹${amount}</td>
            <td><span class="badge ${statusClass}">${b.booking_status}</span></td>
        </tr>`;
    }).join('');
}

// ── Page Init ────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
    const path = window.location.pathname;

    if (path.endsWith('/') || path.endsWith('index.html')) {
        loadDashboard();
    } else if (path.endsWith('guests.html')) {
        loadGuests();
        const form = document.getElementById('add-guest-form');
        if (form) form.addEventListener('submit', addGuest);
    } else if (path.endsWith('rooms.html')) {
        loadRooms();
        const form = document.getElementById('add-room-form');
        if (form) form.addEventListener('submit', addRoom);
    } else if (path.endsWith('booking.html')) {
        setupBookingForm();
        const form = document.getElementById('booking-form');
        if (form) form.addEventListener('submit', createBooking);
    } else if (path.endsWith('history.html')) {
        loadBookings();
    }
});
