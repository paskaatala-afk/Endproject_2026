/* ============================================
   DATA: rooms available across Uganda (prices in UGX)
   ============================================ */
const rooms = [
  { id: "R1", hotel: "Pearl Haven Hotel", location: "Kampala", type: "Standard", price: 150000, capacity: 2, amenities: "WiFi, Breakfast" },
  { id: "R2", hotel: "Pearl Haven Hotel", location: "Kampala", type: "Deluxe", price: 250000, capacity: 3, amenities: "WiFi, Breakfast, Balcony" },
  { id: "R3", hotel: "Pearl Haven Hotel", location: "Kampala", type: "Suite", price: 450000, capacity: 4, amenities: "WiFi, Breakfast, Jacuzzi" },
  { id: "R4", hotel: "Nile Breeze Lodge", location: "Jinja", type: "Standard", price: 120000, capacity: 2, amenities: "WiFi, Pool access" },
  { id: "R5", hotel: "Nile Breeze Lodge", location: "Jinja", type: "Deluxe", price: 220000, capacity: 3, amenities: "WiFi, Pool, River view" },
  { id: "R6", hotel: "Lake View Inn", location: "Entebbe", type: "Standard", price: 130000, capacity: 2, amenities: "WiFi, Airport shuttle" },
  { id: "R7", hotel: "Mountains of the Moon Lodge", location: "Fort Portal", type: "Deluxe", price: 200000, capacity: 3, amenities: "WiFi, Mountain view, Breakfast" }
];

const STORAGE_KEY = "psu_bookings";

/* ============================================
   HELPER FUNCTIONS
   ============================================ */
const $ = id => document.getElementById(id);

function formatUGX(amount) {
  return "UGX " + Number(amount).toLocaleString("en-US");
}

// Prevents user-typed text from being interpreted as HTML
function escapeHTML(text) {
  return String(text).replace(/[&<>"']/g, c => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[c]);
}

function findRoom(id) {
  return rooms.find(r => r.id === id);
}

// Today's date as YYYY-MM-DD in the user's local time zone
function todayISO() {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 10);
}

function getNights(checkIn, checkOut) {
  if (!checkIn || !checkOut) return 0;
  const ms = new Date(checkOut) - new Date(checkIn);
  return Math.round(ms / 86400000); // milliseconds in one day
}

function getBookings() {
  return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
}

function saveBookings(list) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
}

/* ============================================
   PAGE ROUTER: runs the right code for each page
   ============================================ */
document.addEventListener("DOMContentLoaded", () => {
  const page = document.body.dataset.page;
  if (page === "home") initHome();
  if (page === "book") initBooking();
  if (page === "bookings") initBookings();
});

/* ============================================
   HOME PAGE: search, filter and sort rooms
   ============================================ */
function initHome() {
  // Fill the location dropdown from the data (no duplicates)
  const locations = [...new Set(rooms.map(r => r.location))];
  locations.forEach(loc => $("locationFilter").add(new Option(loc, loc)));

  // Events: each control re-draws the table
  $("searchInput").addEventListener("input", renderRooms);
  $("locationFilter").addEventListener("change", renderRooms);
  $("sortSelect").addEventListener("change", renderRooms);

  renderRooms();
}

function renderRooms() {
  const query = $("searchInput").value.trim().toLowerCase();
  const location = $("locationFilter").value;
  const sort = $("sortSelect").value;

  // Filter by location and search text
  let list = rooms.filter(r =>
    (location === "all" || r.location === location) &&
    `${r.hotel} ${r.type} ${r.location}`.toLowerCase().includes(query)
  );

  // Sort by price
  if (sort === "low") list.sort((a, b) => a.price - b.price);
  if (sort === "high") list.sort((a, b) => b.price - a.price);

  // Build the table rows
  $("roomsBody").innerHTML = list.map(r => `
    <tr>
      <td>${escapeHTML(r.hotel)}</td>
      <td>${r.location}</td>
      <td>${r.type}</td>
      <td>${r.capacity} guests</td>
      <td>${formatUGX(r.price)}</td>
      <td>${r.amenities}</td>
      <td><a class="btn small" href="book.html?room=${r.id}">Book</a></td>
    </tr>
  `).join("");

  $("noResults").classList.toggle("hidden", list.length > 0);
}

/* ============================================
   BOOKING PAGE: form, validation and live total
   ============================================ */
function initBooking() {
  const form = $("bookingForm");

  // Fill the room dropdown
  rooms.forEach(r => {
    $("room").add(new Option(
      `${r.hotel} (${r.location}) - ${r.type} - ${formatUGX(r.price)}`,
      r.id
    ));
  });

  // Integration: if the user came from the rooms table, preselect the room
  const roomFromLink = new URLSearchParams(window.location.search).get("room");
  if (roomFromLink && findRoom(roomFromLink)) {
    $("room").value = roomFromLink;
  }

  // Dates cannot be before today
  $("checkIn").min = todayISO();

  // Update the total whenever the user changes something
  ["room", "checkIn", "checkOut", "guests"].forEach(id => {
    $(id).addEventListener("change", updateSummary);
    $(id).addEventListener("input", updateSummary);
  });

  // Validate each field when the user leaves it
  form.querySelectorAll("input, select").forEach(el => {
    el.addEventListener("blur", () => {
      if (!el.id || el.id === "payment") return;
      const errors = validateBooking(readForm());
      setFieldError(el.id, errors[el.id] || "");
    });
  });

  form.addEventListener("submit", handleBookingSubmit);

  updateSummary();
}

// Read the current values from the form into one object
function readForm() {
  return {
    fullName: $("fullName").value,
    phone: $("phone").value,
    email: $("email").value,
    room: $("room").value,
    checkIn: $("checkIn").value,
    checkOut: $("checkOut").value,
    guests: $("guests").value,
    payment: $("payment").value
  };
}

// Shows the price breakdown
function updateSummary() {
  const room = findRoom($("room").value);
  const nights = getNights($("checkIn").value, $("checkOut").value);

  if (!room || nights <= 0) {
    $("summary").textContent = "Select a room and valid dates to see your total.";
    return;
  }

  const total = nights * room.price;
  $("summary").innerHTML = `
    <strong>${room.hotel}</strong> · ${room.type} room<br>
    ${nights} night(s) × ${formatUGX(room.price)} = <strong>${formatUGX(total)}</strong>
  `;
}

// Returns an object with one message per invalid field (empty if all good)
function validateBooking(d) {
  const errors = {};

  const name = d.fullName.trim();
  if (name.length < 3) {
    errors.fullName = "Name must be at least 3 characters.";
  } else if (!/^[A-Za-z][A-Za-z\s'.-]*$/.test(name)) {
    errors.fullName = "Use letters only (apostrophes, dots and hyphens are allowed).";
  }

  // Ugandan mobile numbers: 07X XXX XXXX or +2567XX XXX XXX
  if (!/^(\+256|0)7\d{8}$/.test(d.phone.replace(/\s/g, ""))) {
    errors.phone = "Enter a valid Ugandan number, e.g. 0772 123 456.";
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email.trim())) {
    errors.email = "Enter a valid email address.";
  }

  const room = findRoom(d.room);
  if (!room) errors.room = "Please choose a room.";

  if (!d.checkIn) {
    errors.checkIn = "Choose a check-in date.";
  } else if (d.checkIn < todayISO()) {
    errors.checkIn = "Check-in cannot be in the past.";
  }

  if (!d.checkOut) {
    errors.checkOut = "Choose a check-out date.";
  } else if (d.checkIn && d.checkOut <= d.checkIn) {
    errors.checkOut = "Check-out must be after check-in.";
  }

  const guests = Number(d.guests);
  if (!Number.isInteger(guests) || guests < 1) {
    errors.guests = "Enter at least 1 guest.";
  } else if (room && guests > room.capacity) {
    errors.guests = `This room holds up to ${room.capacity} guests.`;
  }

  return errors;
}

function setFieldError(fieldId, message) {
  $(fieldId + "Error").textContent = message;
  $(fieldId).classList.toggle("invalid", Boolean(message));
}

function handleBookingSubmit(event) {
  event.preventDefault(); // stop the page from reloading

  const data = readForm();
  const errors = validateBooking(data);

  ["fullName", "phone", "email", "room", "checkIn", "checkOut", "guests"]
    .forEach(f => setFieldError(f, errors[f] || ""));

  if (Object.keys(errors).length > 0) {
    const firstInvalid = document.querySelector(".invalid");
    if (firstInvalid) firstInvalid.focus();
    return;
  }

  const room = findRoom(data.room);
  const nights = getNights(data.checkIn, data.checkOut);

  const booking = {
    id: Date.now(),
    name: data.fullName.trim(),
    phone: data.phone.replace(/\s/g, ""),
    email: data.email.trim(),
    hotel: room.hotel,
    location: room.location,
    roomType: room.type,
    checkIn: data.checkIn,
    checkOut: data.checkOut,
    nights: nights,
    guests: Number(data.guests),
    payment: data.payment,
    total: nights * room.price,
    status: data.payment === "Pay at Hotel" ? "Reserved - pay at hotel" : "Pending payment"
  };

  const list = getBookings();
  list.push(booking);
  saveBookings(list);

  alert(`Booking saved! Your reference is PSU-${booking.id}`);
  window.location.href = "bookings.html";
}

/* ============================================
   BOOKINGS PAGE: list, cancel and clear
   ============================================ */
function initBookings() {
  renderBookings();

  // Event delegation: one click listener handles every Cancel button
  $("bookingsBody").addEventListener("click", event => {
    const button = event.target.closest(".cancel-btn");
    if (button) cancelBooking(Number(button.dataset.id));
  });

  $("clearAll").addEventListener("click", () => {
    if (!confirm("Delete ALL bookings? This cannot be undone.")) return;
    saveBookings([]);
    renderBookings();
  });
}

function renderBookings() {
  const list = getBookings();

  $("bookingsBody").innerHTML = list.map(b => `
    <tr>
      <td>PSU-${b.id}</td>
      <td>${escapeHTML(b.name)}</td>
      <td>${escapeHTML(b.hotel)}<br><small>${b.location}</small></td>
      <td>${b.roomType}</td>
      <td>${b.checkIn} to ${b.checkOut}</td>
      <td>${b.nights}</td>
      <td>${formatUGX(b.total)}</td>
      <td>${b.payment}</td>
      <td><span class="badge ${b.status === "Cancelled" ? "cancelled" : ""}">${b.status}</span></td>
      <td>
        <button class="btn small danger cancel-btn" data-id="${b.id}"
          ${b.status === "Cancelled" ? "disabled" : ""}>Cancel</button>
      </td>
    </tr>
  `).join("");

  $("emptyMsg").classList.toggle("hidden", list.length > 0);

  // Summary: count and revenue, ignoring cancelled bookings
  const active = list.filter(b => b.status !== "Cancelled");
  const revenue = active.reduce((sum, b) => sum + b.total, 0);
  $("stats").textContent =
    `${active.length} active booking(s) · Expected revenue: ${formatUGX(revenue)}`;
}

function cancelBooking(id) {
  if (!confirm("Cancel this booking?")) return;

  const updated = getBookings().map(b =>
    b.id === id ? { ...b, status: "Cancelled" } : b
  );
  saveBookings(updated);
  renderBookings();
} 