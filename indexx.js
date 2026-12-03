/* ===================== DATA ===================== */
// localStorage works like a small database inside the browser.
// (keys start with "clinic2_" so they don't mix with the old version)
const SLOTS = ["09:00", "10:00", "11:00", "12:00", "13:00", "14:00"];

function load(key, defaultValue) {
  return JSON.parse(localStorage.getItem("clinic2_" + key)) || defaultValue;
}

let doctors = load("doctors", [
  { id: 1, name: "Dr. Ahmed Hassan", specialty: "Cardiology",  experience: 15, price: 400, rating: 4.8, bio: "Consultant of heart diseases and cardiac catheterization." },
  { id: 2, name: "Dr. Sara Ali",     specialty: "Dermatology", experience: 9,  price: 300, rating: 4.6, bio: "Specialist in skin, hair and laser treatment." },
  { id: 3, name: "Dr. Omar Khaled",  specialty: "Pediatrics",  experience: 12, price: 250, rating: 4.9, bio: "Caring for children from birth to 14 years." }
]);

let users = load("users", [
  { username: "patient", password: "123", role: "patient", name: "Mohamed Patient", email: "mohamed@mail.com", phone: "01012345678", age: 28, gender: "Male", city: "Giza", blood: "O+" },
  { username: "doctor1", password: "123", role: "doctor", name: "Dr. Ahmed Hassan", doctorId: 1 },
  { username: "doctor2", password: "123", role: "doctor", name: "Dr. Sara Ali", doctorId: 2 },
  { username: "doctor3", password: "123", role: "doctor", name: "Dr. Omar Khaled", doctorId: 3 },
  { username: "admin", password: "123", role: "admin", name: "Admin" }
]);

let appointments = load("appointments", []);
let currentUser = load("currentUser", null);
let selectedDoctorId = null;
let selectedSlot = null;

function save() {
  localStorage.setItem("clinic2_doctors", JSON.stringify(doctors));
  localStorage.setItem("clinic2_users", JSON.stringify(users));
  localStorage.setItem("clinic2_appointments", JSON.stringify(appointments));
  localStorage.setItem("clinic2_currentUser", JSON.stringify(currentUser));
}

function getDoctor(id) { return doctors.find(d => d.id === id); }
function val(id) { return document.getElementById(id).value.trim(); }
function setHTML(id, html) { document.getElementById(id).innerHTML = html; }
function sortByDate(list) { return [...list].sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time)); }
function statBox(number, label) { return `<div class="stat"><b>${number}</b><span>${label}</span></div>`; }


/* ===================== NOTIFICATIONS (replace alert) ===================== */
// type: "error" (default) | "success" | "info"
function notify(message, type = "error") {
  const icons = { success: "✅", error: "❌", info: "ℹ️" };

  // create the container once
  let box = document.getElementById("toasts");
  if (!box) {
    box = document.createElement("div");
    box.id = "toasts";
    document.body.appendChild(box);
  }

  const toast = document.createElement("div");
  toast.className = "toast " + type;
  toast.innerHTML = `<span class="toast-icon">${icons[type]}</span><span>${message}</span>`;
  toast.onclick = () => toast.remove();          // click to close
  box.appendChild(toast);

  setTimeout(() => toast.remove(), 3500);        // auto close after 3.5s
}

/* ===================== NAVIGATION ===================== */
const protectedPages = ["patientDash", "myAppointments", "booking", "doctorDash", "adminDash"];

function showPage(id) {
  // Protected pages need a logged-in user
  if (protectedPages.includes(id) && !currentUser) {
    notify("Please login first", "info");
    id = "login";
  }
  document.querySelectorAll(".page").forEach(p => p.classList.remove("active"));
  document.getElementById(id).classList.add("active");
  window.scrollTo(0, 0);

  if (id === "home") renderHome();
  if (id === "patientDash") renderPatientDash();
  if (id === "doctors") renderDoctors();
  if (id === "myAppointments") renderMyAppointments();
  if (id === "doctorDash") renderDoctorDash();
  if (id === "adminDash") renderAdmin();
}

// The navbar changes depending on who is logged in
function renderNav() {
  let html = `<button onclick="showPage('home')">Home</button>
              <button onclick="showPage('doctors')">Doctors</button>`;

  if (!currentUser) {
    html += `<button onclick="showPage('login')">Login</button>
             <button onclick="showPage('register')">Register</button>`;
  } else {
    if (currentUser.role === "patient")
      html += `<button onclick="showPage('patientDash')">Dashboard</button>
               <button onclick="showPage('myAppointments')">My Appointments</button>`;
    if (currentUser.role === "doctor") html += `<button onclick="showPage('doctorDash')">My Schedule</button>`;
    if (currentUser.role === "admin") html += `<button onclick="showPage('adminDash')">Admin</button>`;
    html += `<button onclick="logout()">Logout (${currentUser.username})</button>`;
  }
  document.getElementById("nav").innerHTML = html;
}

// Send the user to the dashboard of his role
function goDashboard() {
  renderNav();
  if (currentUser.role === "patient") showPage("patientDash");
  else if (currentUser.role === "doctor") showPage("doctorDash");
  else showPage("adminDash");
}

/* ===================== HOME ===================== */
function renderHome() {
  document.getElementById("stDoctors").textContent = doctors.length;
  document.getElementById("stPatients").textContent = users.filter(u => u.role === "patient").length;
  document.getElementById("stAppts").textContent = appointments.length;
}

/* ===================== LOGIN / REGISTER ===================== */
function login() {
  const found = users.find(x => x.username === val("loginUser") && x.password === document.getElementById("loginPass").value);
  if (!found) { notify("Wrong username or password"); return; }
  currentUser = found;
  save();
  goDashboard();
}

function register() {
  const user = {
    username: val("regUser"), password: document.getElementById("regPass").value, role: "patient",
    name: val("regName"), email: val("regEmail"), phone: val("regPhone"),
    age: val("regAge"), gender: val("regGender"), city: val("regCity"), blood: val("regBlood")
  };

  // Validation
  if (!user.name || !user.username || !user.email || !user.phone || !user.age || !user.city || !user.password) {
    notify("Please fill all fields"); return;
  }
  if (!user.email.includes("@")) { notify("Invalid email"); return; }
  if (user.phone.length < 10) { notify("Phone must be at least 10 digits"); return; }
  if (user.password.length < 3) { notify("Password is too short"); return; }
  if (user.password !== document.getElementById("regPass2").value) { notify("Passwords do not match"); return; }
  if (users.some(x => x.username === user.username)) { notify("Username already exists"); return; }

  users.push(user);
  currentUser = user;      // login automatically
  save();
  notify("Account created successfully! Welcome " + user.name, "success");
  goDashboard();
}

function logout() {
  currentUser = null;
  save();
  renderNav();
  showPage("home");
}

/* ===================== PATIENT DASHBOARD ===================== */
function renderPatientDash() {
  const u = currentUser;
  const mine = sortByDate(appointments.filter(a => a.patient === u.username));
  document.getElementById("welcome").textContent = "Welcome, " + u.name + " 👋";
  document.getElementById("upCount").textContent = mine.length;
  document.getElementById("nextAppt").textContent = mine.length ? mine[0].date : "-";

  setHTML("profileInfo", `<h3>My Information</h3><div class="info-row">
    <p>📧 ${u.email}</p><p>📞 ${u.phone}</p><p>🎂 Age: ${u.age}</p>
    <p>⚧ ${u.gender}</p><p>📍 ${u.city}</p><p>🩸 Blood: ${u.blood}</p></div>`);
}

/* ===================== DOCTORS LIST ===================== */
function renderDoctors() {
  const text = document.getElementById("search").value.toLowerCase();
  let html = "";
  doctors.filter(d => (d.name + d.specialty).toLowerCase().includes(text)).forEach(d => {
    html += `
      <div class="card">
        <div class="avatar">👨‍⚕️</div>
        <h3>${d.name}</h3>
        <span class="badge">${d.specialty}</span>
        <p>${d.experience} years experience<br>
           <span class="rating">★ ${d.rating}</span> &nbsp; 💰 ${d.price} EGP</p>
        <button onclick="openProfile(${d.id})">Profile</button>
        <button onclick="openBooking(${d.id})">Book</button>
      </div>`;
  });
  setHTML("doctorsList", html || "<p>No doctors found.</p>");
}

/* ===================== DOCTOR PROFILE ===================== */
function openProfile(id) {
  const d = getDoctor(id);
  setHTML("profileBox", `
    <div class="avatar">👨‍⚕️</div>
    <h2>${d.name}</h2>
    <p><span class="badge">${d.specialty}</span></p>
    <p><b>About:</b> ${d.bio}</p>
    <p><b>Experience:</b> ${d.experience} years</p>
    <p><b>Rating:</b> <span class="rating">★ ${d.rating}</span></p>
    <p><b>Fee:</b> ${d.price} EGP</p>
    <p><b>Working hours:</b> 09:00 - 15:00</p>
    <button onclick="openBooking(${d.id})">Book Appointment</button>
    <button onclick="showPage('doctors')">Back</button>`);
  showPage("doctorProfile");
}

/* ===================== BOOKING ===================== */
function openBooking(id) {
  if (!currentUser) { notify("Please login to book an appointment", "info"); showPage("login"); return; }
  if (currentUser.role !== "patient") { notify("Only patients can book appointments"); return; }

  selectedDoctorId = id;
  const d = getDoctor(id);
  document.getElementById("bookDoctor").textContent = d.name + " (" + d.specialty + ")";
  document.getElementById("bookPrice").textContent = d.price;
  document.getElementById("bookReason").value = "";

  const today = new Date().toISOString().split("T")[0];
  const dateInput = document.getElementById("bookDate");
  dateInput.min = today;
  dateInput.value = today;

  showPage("booking");
  renderSlots();
}

function renderSlots() {
  const date = document.getElementById("bookDate").value;
  let html = "";
  selectedSlot = null;
  SLOTS.forEach(time => {
    const taken = appointments.some(a => a.doctorId === selectedDoctorId && a.date === date && a.time === time);
    html += taken
      ? `<button class="slot taken" disabled>${time}</button>`
      : `<button class="slot" onclick="selectSlot('${time}', this)">${time}</button>`;
  });
  setHTML("slots", html);
}

function selectSlot(time, btn) {
  selectedSlot = time;
  document.querySelectorAll(".slot").forEach(b => b.classList.remove("selected"));
  btn.classList.add("selected");
}

function confirmBooking() {
  const date = val("bookDate");
  const reason = val("bookReason");
  if (!date || !selectedSlot) { notify("Choose date and time"); return; }
  if (!reason) { notify("Please write the reason for visit"); return; }

  appointments.push({
    id: Date.now(),
    patient: currentUser.username, patientName: currentUser.name,
    patientPhone: currentUser.phone, patientAge: currentUser.age,
    doctorId: selectedDoctorId, date: date, time: selectedSlot, reason: reason
  });
  save();
  notify("Appointment booked successfully!", "success");
  showPage("myAppointments");
}

/* ===================== MY APPOINTMENTS ===================== */
function renderMyAppointments() {
  const mine = sortByDate(appointments.filter(a => a.patient === currentUser.username));
  if (mine.length === 0) { setHTML("myList", "<p>You have no appointments yet.</p>"); return; }

  let html = "<table><tr><th>Doctor</th><th>Date</th><th>Time</th><th>Reason</th><th>Fee</th><th></th></tr>";
  mine.forEach(a => {
    const d = getDoctor(a.doctorId);
    html += `<tr><td>${d.name}<br><small>${d.specialty}</small></td><td>${a.date}</td><td>${a.time}</td>
      <td>${a.reason}</td><td>${d.price} EGP</td>
      <td><button class="red" onclick="cancelAppointment(${a.id})">Cancel</button></td></tr>`;
  });
  setHTML("myList", html + "</table>");
}

function cancelAppointment(id) {
  if (!confirm("Cancel this appointment?")) return;
  appointments = appointments.filter(a => a.id !== id);
  save();
  if (currentUser.role === "admin") renderAdmin(); else renderMyAppointments();
}

/* ===================== DOCTOR DASHBOARD ===================== */
function renderDoctorDash() {
  const d = getDoctor(currentUser.doctorId);
  const mine = sortByDate(appointments.filter(a => a.doctorId === currentUser.doctorId));
  const today = new Date().toISOString().split("T")[0];

  document.getElementById("docWelcome").textContent = "Welcome, " + currentUser.name + " 👋";
  setHTML("docStats",
    statBox(mine.length, "Total Appointments") +
    statBox(mine.filter(a => a.date === today).length, "Today") +
    statBox(mine.length * d.price + " EGP", "Expected Income"));

  if (mine.length === 0) { setHTML("docList", "<p>No appointments yet.</p>"); return; }
  let html = "<table><tr><th>Patient</th><th>Age</th><th>Phone</th><th>Date</th><th>Time</th><th>Reason</th></tr>";
  mine.forEach(a => {
    html += `<tr><td>${a.patientName}</td><td>${a.patientAge}</td><td>${a.patientPhone}</td>
             <td>${a.date}</td><td>${a.time}</td><td>${a.reason}</td></tr>`;
  });
  setHTML("docList", html + "</table>");
}

/* ===================== ADMIN DASHBOARD ===================== */
function renderAdmin() {
  const patients = users.filter(u => u.role === "patient");
  const income = appointments.reduce((sum, a) => sum + (getDoctor(a.doctorId) ? getDoctor(a.doctorId).price : 0), 0);
  setHTML("adminStats",
    statBox(doctors.length, "Doctors") + statBox(patients.length, "Patients") +
    statBox(appointments.length, "Appointments") + statBox(income + " EGP", "Total Income"));

  let h = "<table><tr><th>Name</th><th>Specialty</th><th>Experience</th><th>Fee</th><th></th></tr>";
  doctors.forEach(d => {
    h += `<tr><td>${d.name}</td><td>${d.specialty}</td><td>${d.experience} yrs</td><td>${d.price} EGP</td>
          <td><button onclick="editDoctor(${d.id})">Edit</button><button class="red" onclick="deleteDoctor(${d.id})">Delete</button></td></tr>`;
  });
  setHTML("adminDoctors", h + "</table>");

  h = "<table><tr><th>Name</th><th>Email</th><th>Phone</th><th>Age</th><th>City</th><th></th></tr>";
  patients.forEach(u => {
    h += `<tr><td>${u.name}</td><td>${u.email}</td><td>${u.phone}</td><td>${u.age}</td><td>${u.city}</td>
          <td><button onclick="editPatient('${u.username}')">Edit</button><button class="red" onclick="deletePatient('${u.username}')">Delete</button></td></tr>`;
  });
  setHTML("adminPatients", h + "</table>");

  h = "<table><tr><th>Patient</th><th>Doctor</th><th>Date</th><th>Time</th><th>Reason</th><th></th></tr>";
  sortByDate(appointments).forEach(a => {
    const d = getDoctor(a.doctorId);
    h += `<tr><td>${a.patientName}</td><td>${d ? d.name : "-"}</td><td>${a.date}</td><td>${a.time}</td><td>${a.reason}</td>
          <td><button onclick="editAppointment(${a.id})">Edit</button><button class="red" onclick="cancelAppointment(${a.id})">Delete</button></td></tr>`;
  });
  setHTML("adminAppts", h + "</table>");
}

function addDoctor() {
  const name = val("newDocName"), spec = val("newDocSpec");
  const exp = val("newDocExp"), price = val("newDocPrice");
  if (!name || !spec || !exp || !price) { notify("Fill all fields"); return; }

  const newId = doctors.length ? Math.max(...doctors.map(d => d.id)) + 1 : 1;
  doctors.push({ id: newId, name: name, specialty: spec, experience: Number(exp), price: Number(price), rating: 4.5, bio: "New doctor at Care Clinic." });
  // also create a login account for the doctor
  users.push({ username: "doctor" + newId, password: "123", role: "doctor", name: name, doctorId: newId });
  save();
  notify("Doctor added. Login: doctor" + newId + " / 123", "success");
  ["newDocName", "newDocSpec", "newDocExp", "newDocPrice"].forEach(i => document.getElementById(i).value = "");
  renderAdmin();
}

function deleteDoctor(id) {
  if (!confirm("Delete this doctor and his appointments?")) return;
  doctors = doctors.filter(d => d.id !== id);
  users = users.filter(u => u.doctorId !== id);
  appointments = appointments.filter(a => a.doctorId !== id);
  save();
  renderAdmin();
}

function deletePatient(username) {
  if (!confirm("Delete this patient and his appointments?")) return;
  users = users.filter(u => u.username !== username);
  appointments = appointments.filter(a => a.patient !== username);
  save();
  renderAdmin();
}


/* ===================== EDIT WINDOW (admin) ===================== */
let editSave = null;   // the function that runs when Save is clicked

// Builds a small form inside the modal from a list of fields
// field = { key, label, value, type?, options? }
function openEdit(title, fields, onSave) {
  document.getElementById("modalTitle").textContent = title;

  let html = "";
  fields.forEach(f => {
    html += `<label>${f.label}</label>`;
    if (f.options) {   // dropdown
      html += `<select id="ed_${f.key}">` +
              f.options.map(o => `<option ${o == f.value ? "selected" : ""}>${o}</option>`).join("") + `</select>`;
    } else {           // normal input
      html += `<input id="ed_${f.key}" type="${f.type || "text"}" value="${f.value}">`;
    }
  });
  setHTML("modalFields", html);

  editSave = () => {
    const data = {};
    fields.forEach(f => data[f.key] = val("ed_" + f.key));
    if (Object.values(data).some(v => v === "")) { notify("Please fill all fields"); return; }
    onSave(data);
  };
  document.getElementById("modal").classList.add("show");
}

function closeEdit() { document.getElementById("modal").classList.remove("show"); }

function editDoctor(id) {
  const d = getDoctor(id);
  openEdit("Edit Doctor", [
    { key: "name", label: "Name", value: d.name },
    { key: "specialty", label: "Specialty", value: d.specialty },
    { key: "experience", label: "Experience (years)", value: d.experience, type: "number" },
    { key: "price", label: "Fee (EGP)", value: d.price, type: "number" }
  ], data => {
    d.name = data.name; d.specialty = data.specialty;
    d.experience = Number(data.experience); d.price = Number(data.price);
    users.forEach(u => { if (u.doctorId === id) u.name = data.name; });   // keep doctor account name in sync
    save(); closeEdit(); renderAdmin();
    notify("Doctor updated", "success");
  });
}

function editPatient(username) {
  const u = users.find(x => x.username === username);
  openEdit("Edit Patient", [
    { key: "name", label: "Full name", value: u.name },
    { key: "email", label: "Email", value: u.email },
    { key: "phone", label: "Phone", value: u.phone },
    { key: "age", label: "Age", value: u.age, type: "number" },
    { key: "city", label: "City", value: u.city }
  ], data => {
    if (!data.email.includes("@")) { notify("Invalid email"); return; }
    Object.assign(u, data);
    // update the patient data inside his appointments too
    appointments.forEach(a => {
      if (a.patient === username) { a.patientName = data.name; a.patientPhone = data.phone; a.patientAge = data.age; }
    });
    save(); closeEdit(); renderAdmin();
    notify("Patient updated", "success");
  });
}

function editAppointment(id) {
  const a = appointments.find(x => x.id === id);
  openEdit("Edit Appointment", [
    { key: "date", label: "Date", value: a.date, type: "date" },
    { key: "time", label: "Time", value: a.time, options: SLOTS },
    { key: "reason", label: "Reason", value: a.reason }
  ], data => {
    // the new slot must not be taken by another appointment
    const taken = appointments.some(x => x.id !== id && x.doctorId === a.doctorId && x.date === data.date && x.time === data.time);
    if (taken) { notify("This slot is already booked"); return; }
    Object.assign(a, data);
    save(); closeEdit(); renderAdmin();
    notify("Appointment updated", "success");
  });
}

/* ===================== START ===================== */
renderNav();
showPage("home");