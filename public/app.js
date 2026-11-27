const API = "/api";
const state = { token: localStorage.getItem("libra_token"), user: null, authMode: "login", page: "dashboard", books: [], pageNo: 1, query: "", category: "" };
const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
function toast(message) {
  const el = $("#toast"); el.textContent = message; el.classList.add("show");
  setTimeout(() => el.classList.remove("show"), 2600);
}
async function api(path, options = {}) {
  const headers = { "Content-Type": "application/json", ...(options.headers || {}) };
  if (state.token) headers.Authorization = `Bearer ${state.token}`;
  const response = await fetch(`${API}${path}`, { ...options, headers });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    if (response.status === 401) logout(false);
    throw new Error(data.message || "Request failed.");
  }
  return data;
}
function escapeHtml(value = "") {
  return String(value).replace(/[&<>"']/g, c => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[c]));
}
function setAuthMode(mode) {
  state.authMode = mode;
  $$(".tab").forEach(b => b.classList.toggle("active", b.dataset.auth === mode));
  $("#nameField").classList.toggle("hidden", mode === "login");
  $("#authSubmit").textContent = mode === "login" ? "Sign in" : "Create account";
  $("#authForm [name=password]").autocomplete = mode === "login" ? "current-password" : "new-password";
}
function showApp() {
  $("#authView").classList.add("hidden"); $("#appView").classList.remove("hidden");
  $("#sideName").textContent = state.user.name; $("#sideRole").textContent = state.user.role;
  $("#topName").textContent = state.user.name; $("#avatar").textContent = state.user.name[0].toUpperCase();
  $("#addBookBtn").classList.toggle("hidden", state.user.role !== "admin");
  navigate("dashboard");
}
function logout(showMessage = true) {
  state.token = null; state.user = null; localStorage.removeItem("libra_token");
  $("#appView").classList.add("hidden"); $("#authView").classList.remove("hidden");
  if (showMessage) toast("Signed out successfully.");
}
async function loadMe() {
  if (!state.token) return;
  try { const data = await api("/auth/me"); state.user = data.user; showApp(); }
  catch { logout(false); }
}

async function handleAuth(event) {
  event.preventDefault();

  const formElement = event.currentTarget;
  const form = new FormData(formElement);
  const body = Object.fromEntries(form.entries());

  try {
    const data = await api(`/auth/${state.authMode}`, {
      method: "POST",
      body: JSON.stringify(body)
    });

    state.token = data.token;
    state.user = data.user;

    localStorage.setItem("libra_token", data.token);

    formElement.reset();
    showApp();
    toast(`Welcome, ${data.user.name}!`);

  } catch (error) {
    toast(error.message);
  }
}
function navigate(page) {
  state.page = page;
  $$(".page").forEach(p => p.classList.add("hidden"));
  $(`#${page}Page`).classList.remove("hidden");
  $$(".nav").forEach(n => n.classList.toggle("active", n.dataset.page === page));
  const titles = { dashboard: "Overview", books: "Book catalogue", loans: "My borrowings" };
  $("#pageTitle").textContent = titles[page]; $("#crumb").textContent = titles[page].toUpperCase();
  if (page === "dashboard") loadDashboard();
  if (page === "books") loadBooks();
  if (page === "loans") loadLoans();
}
function bookCard(book, admin = false) {
  return `<article class="book-card"><div class="book-cover">▤</div><div class="book-info"><h4>${escapeHtml(book.title)}</h4><p>by ${escapeHtml(book.author)}</p><p>${escapeHtml(book.category || "General")}</p><span class="pill">${book.availableCopies} of ${book.totalCopies} available</span><div class="book-actions">${state.user.role === "student" && book.availableCopies > 0 ? `<button class="mini-btn" data-borrow="${book._id}">Borrow</button>` : ""}${admin ? `<button class="mini-btn" data-edit="${book._id}">Edit</button><button class="mini-btn danger" data-delete="${book._id}">Delete</button>` : ""}</div></div></article>`;
}
async function loadDashboard() {
  try {
    const [bookData, loanData] = await Promise.all([api("/books?limit=100"), api("/loans/my")]);
    const active = loanData.loans.filter(l => l.status === "borrowed").length;
    let stats;
    if (state.user.role === "admin") {
      const result = await api("/loans/stats"); stats = [["Total books", result.stats.books], ["Students", result.stats.students], ["Active loans", result.stats.activeLoans], ["Overdue", result.stats.overdueLoans]];
    } else stats = [["Books in catalogue", bookData.pagination.total], ["Currently borrowed", active], ["Returned books", loanData.loans.filter(l => l.status === "returned").length], ["Your role", "Student"]];
    $("#statsGrid").innerHTML = stats.map(([label,value]) => `<div class="stat"><span>${label}</span><strong>${value}</strong></div>`).join("");
    $("#welcomeTitle").textContent = `Good to see you, ${state.user.name.split(" ")[0]}.`;
    $("#recentBooks").innerHTML = bookData.books.slice(0,3).map(b => bookCard(b)).join("") || "<p class='muted'>No books have been added yet.</p>";
  } catch (e) { toast(e.message); }
}
async function loadBooks() {
  try {
    const params = new URLSearchParams({ page: state.pageNo, limit: 9 });
    if (state.query) params.set("q", state.query);
    if (state.category) params.set("category", state.category);
    const data = await api(`/books?${params}`);
    state.books = data.books;
    $("#allBooks").innerHTML = data.books.map(b => bookCard(b, state.user.role === "admin")).join("") || "<p class='muted'>No books found. Try another search.</p>";
    const categories = [...new Set(data.books.map(b => b.category).filter(Boolean))];
    const select = $("#categoryFilter"), current = state.category;
    select.innerHTML = `<option value="">All categories</option>${categories.map(c => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join("")}`;
    select.value = current;
    $("#pagination").innerHTML = Array.from({length:data.pagination.pages},(_,i)=>`<button data-pagenum="${i+1}" class="${state.pageNo===i+1?"active":""}">${i+1}</button>`).join("");
  } catch (e) { toast(e.message); }
}
async function loadLoans() {
  try {
    const { loans } = await api("/loans/my");
    $("#loansTable").innerHTML = loans.map(l => `<tr><td><b>${escapeHtml(l.book?.title || "Deleted book")}</b><br>${escapeHtml(l.book?.author || "")}</td><td>${new Date(l.issuedAt).toLocaleDateString()}</td><td>${new Date(l.dueAt).toLocaleDateString()}</td><td><span class="pill">${l.status === "returned" ? "Returned" : (new Date(l.dueAt)<new Date()?"Overdue":"Borrowed")}</span></td><td>${l.status === "borrowed" ? `<button class="mini-btn" data-return="${l._id}">Return</button>` : "—"}</td></tr>`).join("") || `<tr><td colspan="5">No borrowing activity yet.</td></tr>`;
  } catch (e) { toast(e.message); }
}
async function borrowBook(id) {
  try { await api(`/loans/borrow/${id}`, { method:"POST", body:"{}" }); toast("Book issued. Return it within 14 days."); await Promise.all([loadBooks(), loadDashboard()]); }
  catch (e) { toast(e.message); }
}
async function returnBook(id) {
  try { await api(`/loans/${id}/return`, { method:"PATCH", body:"{}" }); toast("Book returned successfully."); await Promise.all([loadLoans(), loadDashboard()]); }
  catch (e) { toast(e.message); }
}
function openBookDialog(book = null) {
  const form = $("#bookForm"); form.reset();
  form.elements.id.value = book?._id || "";
  $("#dialogTitle").textContent = book ? "Edit book" : "Add a book";
  if (book) Object.entries(book).forEach(([k,v]) => { if (form.elements[k]) form.elements[k].value = v ?? ""; });
  $("#bookDialog").showModal();
}
async function saveBook(event) {
  event.preventDefault();
  const form = event.currentTarget, data = Object.fromEntries(new FormData(form).entries());
  const id = data.id; delete data.id; data.totalCopies = Number(data.totalCopies);
  try {
    await api(id ? `/books/${id}` : "/books", { method:id?"PUT":"POST", body:JSON.stringify(data) });
    $("#bookDialog").close(); toast(id ? "Book updated." : "Book added."); loadBooks(); loadDashboard();
  } catch (e) { toast(e.message); }
}
async function deleteBook(id) {
  if (!confirm("Delete this book from the catalogue?")) return;
  try { await api(`/books/${id}`, {method:"DELETE"}); toast("Book deleted."); loadBooks(); }
  catch (e) { toast(e.message); }
}
document.addEventListener("click", e => {
  const auth = e.target.closest("[data-auth]"); if (auth) return setAuthMode(auth.dataset.auth);
  const nav = e.target.closest("[data-page]"); if (nav) return navigate(nav.dataset.page);
  const go = e.target.closest("[data-goto]"); if (go) return navigate(go.dataset.goto);
  const borrow = e.target.closest("[data-borrow]"); if (borrow) return borrowBook(borrow.dataset.borrow);
  const ret = e.target.closest("[data-return]"); if (ret) return returnBook(ret.dataset.return);
  const edit = e.target.closest("[data-edit]"); if (edit) return openBookDialog(state.books.find(b=>b._id===edit.dataset.edit));
  const del = e.target.closest("[data-delete]"); if (del) return deleteBook(del.dataset.delete);
  const page = e.target.closest("[data-pagenum]"); if (page) { state.pageNo = Number(page.dataset.pagenum); loadBooks(); }
});
$("#authForm").addEventListener("submit", handleAuth);
$("#bookForm").addEventListener("submit", saveBook);
$("#addBookBtn").addEventListener("click", () => openBookDialog());
$("#closeDialog").addEventListener("click", () => $("#bookDialog").close());
$("#logoutBtn").addEventListener("click", () => logout());
$("#searchBooks").addEventListener("input", e => { state.query=e.target.value; state.pageNo=1; loadBooks(); });
$("#categoryFilter").addEventListener("change", e => { state.category=e.target.value; state.pageNo=1; loadBooks(); });
setAuthMode("login");
loadMe();
