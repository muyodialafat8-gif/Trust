import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const cfg = window.TRUST_CONFIG || {};
const ready = Boolean(cfg.supabaseUrl && cfg.supabaseAnonKey && !String(cfg.supabaseAnonKey).includes("YOUR_PUBLIC"));
const supabase = ready ? createClient(cfg.supabaseUrl, cfg.supabaseAnonKey) : null;
const $ = (id) => document.getElementById(id);
const views = { home: $("welcome-view"), auth: $("auth-view"), dashboard: $("dashboard-view") };
let authMode = "login", user = null, profile = null;

$("year").textContent = new Date().getFullYear();
function showView(name) { Object.values(views).forEach(v => v.classList.add("hidden")); views[name].classList.remove("hidden"); }
function message(id, text, bad = false) { const el = $(id); el.textContent = text; el.classList.toggle("error", bad); }
function setConnection(ok, text) { $("connection-status").innerHTML = `<i class="${ok ? "ok" : "bad"}"></i>${text}`; }
function safe(value) { return String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])); }
function fmt(value) { return Number(value || 0).toLocaleString("en-UG"); }
function ref(prefix, id) { return `${prefix}-${String(id || "").replaceAll("-", "").slice(0, 10).toUpperCase()}`; }
function setAuthMode(mode) {
  authMode = mode; const signup = mode === "signup";
  $("auth-title").textContent = signup ? "Create your account" : "Member log in";
  $("auth-eyebrow").textContent = signup ? "JOIN TRUST" : "WELCOME TO TRUST";
  $("auth-subtitle").textContent = signup ? "Create a member login. Membership may require an invitation." : "Access your savings space securely.";
  $("auth-submit").textContent = signup ? "Create account" : "Log in";
  $("name-field").classList.toggle("hidden", !signup); $("auth-name").required = signup;
  $("auth-switch").innerHTML = signup ? 'Already registered? <button type="button" id="switch-mode">Log in</button>' : 'New to TRUST? <button type="button" id="switch-mode">Create an account</button>';
  $("switch-mode").addEventListener("click", () => setAuthMode(signup ? "login" : "signup"));
  message("auth-message", "");
}
function openAuth(mode) { setAuthMode(mode); showView("auth"); }
$("get-started").addEventListener("click", () => openAuth("signup"));
$("header-login").addEventListener("click", () => openAuth("login"));
$("hero-login").addEventListener("click", () => openAuth("login"));
$("back-home").addEventListener("click", () => showView("home"));
$("switch-mode").addEventListener("click", () => setAuthMode("signup"));

$("auth-form").addEventListener("submit", async (e) => {
  e.preventDefault(); if (!supabase) return message("auth-message", "Supabase setup is incomplete. Check config.js.", true);
  const email = $("auth-email").value.trim(), password = $("auth-password").value;
  const btn = $("auth-submit"); btn.disabled = true;
  try {
    if (authMode === "signup") {
      const { data, error } = await supabase.auth.signUp({ email, password, options: { data: { full_name: $("auth-name").value.trim() } } });
      if (error) throw error;
      message("auth-message", data.session ? "Account created. Loading your TRUST profile…" : "Account created. Check your email to confirm. Membership may still need administrator approval.");
      if (data.session) await loadSession(data.session);
    } else {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password }); if (error) throw error;
      await loadSession(data.session);
    }
  } catch (err) { message("auth-message", err.message || "Unable to sign in.", true); }
  finally { btn.disabled = false; btn.textContent = authMode === "signup" ? "Create account" : "Log in"; }
});

async function loadSession(session) {
  user = session.user;
  const { data, error } = await supabase.from("profiles").select("id,full_name,phone,role,is_active").eq("id", user.id).maybeSingle();
  if (error) { message("auth-message", `Signed in, but profile could not load: ${error.message}`, true); return; }
  if (!data) { message("auth-message", "Your login exists, but a TRUST profile is not yet linked. Ask the administrator to provision your member profile.", true); return; }
  if (data.is_active === false) { await supabase.auth.signOut(); message("auth-message", "This TRUST account is inactive. Contact the administrator.", true); return; }
  profile = data; await renderDashboard();
}
async function count(table, column = "user_id") {
  const { count: n, error } = await supabase.from(table).select("id", { count: "exact", head: true }).eq(column, user.id);
  return error ? "—" : (n ?? 0);
}
async function renderDashboard() {
  const displayName = profile.full_name || user.email.split("@")[0];
  $("welcome-name").textContent = `Welcome, ${displayName}`;
  $("profile-name").textContent = profile.full_name || "Not added"; $("profile-email").textContent = user.email;
  $("profile-phone").textContent = profile.phone || "Not added"; $("profile-role").textContent = profile.role || "member";
  $("role-pill").textContent = (profile.role || "member").toUpperCase();
  // This only controls display. Database/server policies must independently authorize privileged access.
  $("admin-nav").classList.toggle("hidden", profile.role !== "super_admin");
  showView("dashboard"); await refreshDashboard();
}
async function refreshDashboard() {
  $("account-count").textContent = await count("savings_accounts", "owner_id");
  $("saving-count").textContent = await count("savings_requests");
  $("loan-count").textContent = await count("loan_applications");
  await Promise.all([loadSavings(), loadGroups(), loadLoans(), loadRequests()]);
}
async function loadSavings() {
  const box = $("savings-list");
  const { data, error } = await supabase.from("savings_accounts").select("id,account_type,currency,created_at").eq("owner_id", user.id).order("created_at", { ascending: false });
  if (error) { box.textContent = "Could not load accounts. Ask the administrator to review savings_accounts access policies."; return; }
  box.innerHTML = data?.length ? data.map(a => `<div class="data-row"><div><b>${safe(a.account_type || "Savings account")}</b><small>${safe(a.currency || "UGX")} · Created ${new Date(a.created_at).toLocaleDateString()}</small></div><span class="status-pill">ACCOUNT</span></div>`).join("") : "No personal savings accounts are linked to your profile yet.";
}
async function loadGroups() {
  const box = $("groups-list");
  const { data, error } = await supabase.from("group_members").select("group_id,member_role,joined_at,savings_groups(name,description)").eq("user_id", user.id).order("joined_at", { ascending: false });
  if (error) { box.textContent = "Group information is unavailable under the current access policies."; return; }
  box.innerHTML = data?.length ? data.map(m => `<div class="data-row"><div><b>${safe(m.savings_groups?.name || "Savings group")}</b><small>${safe(m.member_role || "Member")} · Joined ${new Date(m.joined_at).toLocaleDateString()}</small></div><span class="status-pill">GROUP</span></div>`).join("") : "You are not listed as a member of a savings group yet.";
}
async function loadLoans() {
  const box = $("loans-list");
  const { data, error } = await supabase.from("loan_applications").select("id,amount_requested,term_months,purpose,status,created_at").eq("user_id", user.id).order("created_at", { ascending: false });
  if (error) { box.textContent = "Could not load applications. Ask the administrator to review loan access policies."; return; }
  box.innerHTML = data?.length ? data.map(l => `<div class="data-row"><div><b>UGX ${fmt(l.amount_requested)}</b><small>${safe(l.purpose)} · ${l.term_months} months · ${ref("TRS-LOAN", l.id)}</small></div><span class="status-pill">${safe(l.status || "Pending")}</span></div>`).join("") : "You have no loan applications yet.";
}
async function loadRequests() {
  const box = $("requests-list");
  const [s, l] = await Promise.all([
    supabase.from("savings_requests").select("id,amount,payment_method,status,created_at").eq("user_id", user.id).order("created_at", { ascending: false }),
    supabase.from("loan_applications").select("id,amount_requested,status,created_at").eq("user_id", user.id).order("created_at", { ascending: false })
  ]);
  if (s.error && l.error) { box.textContent = "Your requests could not be loaded. Check the relevant database access policies."; return; }
  const rows = [...(s.data || []).map(x => ({ kind: "Savings request", amount: x.amount, status: x.status, date: x.created_at, ref: ref("TRS-SAV", x.id) })), ...(l.data || []).map(x => ({ kind: "Loan application", amount: x.amount_requested, status: x.status, date: x.created_at, ref: ref("TRS-LOAN", x.id) }))].sort((a,b) => new Date(b.date) - new Date(a.date));
  box.innerHTML = rows.length ? rows.map(r => `<div class="data-row"><div><b>${safe(r.kind)} · UGX ${fmt(r.amount)}</b><small>${new Date(r.date).toLocaleString()} · Ref: <strong>${safe(r.ref)}</strong></small></div><span class="status-pill">${safe(r.status || "Pending")}</span></div>`).join("") : "No requests have been submitted yet.";
}

$("saving-form").addEventListener("submit", async e => {
  e.preventDefault(); if (!supabase || !user) return;
  const btn = e.submitter; btn.disabled = true;
  try {
    const amount = Number($("saving-amount").value), payment_method = $("saving-method").value;
    if (!Number.isFinite(amount) || amount <= 0) throw new Error("Enter a valid amount.");
    const { data, error } = await supabase.from("savings_requests").insert({ user_id: user.id, amount, payment_method, status: "pending" }).select("id").single();
    if (error) throw error;
    message("saving-message", `Request submitted. Your reference is ${ref("TRS-SAV", data.id)}. This is not a payment receipt.`);
    $("saving-form").reset(); await refreshDashboard();
  } catch (err) { message("saving-message", `Request was not saved: ${err.message}`, true); }
  finally { btn.disabled = false; }
});
$("loan-form").addEventListener("submit", async e => {
  e.preventDefault(); if (!supabase || !user) return;
  const btn = e.submitter; btn.disabled = true;
  try {
    const amount_requested = Number($("loan-amount").value), term_months = Number($("loan-term").value), purpose = $("loan-purpose").value.trim();
    if (!(amount_requested > 0) || !(term_months > 0) || !purpose) throw new Error("Complete all fields with valid values.");
    const { data, error } = await supabase.from("loan_applications").insert({ user_id: user.id, amount_requested, term_months, purpose, status: "pending" }).select("id").single();
    if (error) throw error;
    message("loan-message", `Application submitted. Your reference is ${ref("TRS-LOAN", data.id)}. Submission does not mean approval.`);
    $("loan-form").reset(); await refreshDashboard();
  } catch (err) { message("loan-message", `Application was not saved: ${err.message}`, true); }
  finally { btn.disabled = false; }
});

document.querySelectorAll(".nav-item[data-section]").forEach(btn => btn.addEventListener("click", () => {
  const section = btn.dataset.section; document.querySelectorAll(".nav-item").forEach(n => n.classList.toggle("active", n === btn));
  document.querySelectorAll(".content-section").forEach(s => s.classList.add("hidden")); $(section + "-section").classList.remove("hidden");
}));
$("logout-button").addEventListener("click", async () => { if (supabase) await supabase.auth.signOut(); user = profile = null; showView("home"); });
async function init() {
  if (!supabase) { setConnection(false, "Setup needed"); return; }
  setConnection(true, "Supabase configured");
  const { data: { session } } = await supabase.auth.getSession(); if (session) await loadSession(session);
  supabase.auth.onAuthStateChange((_event, sessionNow) => {
    if (sessionNow && !profile) setTimeout(() => loadSession(sessionNow), 0);
    if (!sessionNow) { user = profile = null; showView("home"); }
  });
}
init();
