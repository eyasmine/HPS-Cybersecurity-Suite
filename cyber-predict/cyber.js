const $ = s => document.querySelector(s);
async function api(url, options={}) {
  const response = await fetch(url, { ...options, headers: { ...(options.headers||{}), ...(options.body ? {"Content-Type":"application/json"} : {}) }});
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "Request failed");
  return data;
}
const demoAlerts = [
  {name:"Unusual authentication pattern",source:"Identity monitoring",severity:"High",risk:87,status:"Investigating"},
  {name:"Repeated failed login attempts",source:"Access activity",severity:"Medium",risk:69,status:"Monitoring"},
  {name:"Unexpected executable detected",source:"Endpoint telemetry",severity:"Critical",risk:94,status:"Escalated"},
  {name:"Abnormal outbound traffic",source:"Network indicators",severity:"High",risk:82,status:"Investigating"},
  {name:"Privileged account change",source:"Identity monitoring",severity:"Medium",risk:61,status:"Monitoring"},
  {name:"Suspicious attachment reported",source:"Employee report",severity:"Low",risk:38,status:"New"}
];
function renderAlerts() {
  $("#alert-rows").innerHTML = demoAlerts.map(a => `<tr><td>${a.name}</td><td>${a.source}</td><td><span class="severity ${a.severity}">${a.severity}</span></td><td>${a.risk}/100</td><td>${a.status}</td></tr>`).join("");
}
async function loadReports() {
  try {
    const reports = await api("/api/reports");
    $("#report-count").textContent = String(reports.length).padStart(2,"0");
    const host = $("#incident-list");
    host.innerHTML = reports.length ? reports.map(r => `<article class="incident"><div><strong>${escapeHtml(r.title)}</strong><small>${escapeHtml(r.id)} · ${escapeHtml(r.reporter)} · ${escapeHtml(r.category)} · ${new Date(r.createdAt).toLocaleString()}</small><small>${escapeHtml(r.description)}</small></div><div><span class="severity ${escapeHtml(r.severity)}">${escapeHtml(r.severity)}</span><br><select data-id="${escapeHtml(r.id)}" aria-label="Update status for ${escapeHtml(r.id)}"><option ${r.status==="New"?"selected":""}>New</option><option ${r.status==="Under Review"?"selected":""}>Under Review</option><option ${r.status==="Escalated"?"selected":""}>Escalated</option><option ${r.status==="Resolved"?"selected":""}>Resolved</option></select></div></article>`).join("") : '<p class="muted">No employee reports have been submitted yet. New employee reports will appear here.</p>';
    host.querySelectorAll("select[data-id]").forEach(select => select.addEventListener("change", async () => {
      try { await api(`/api/reports/${encodeURIComponent(select.dataset.id)}`,{method:"PATCH",body:JSON.stringify({status:select.value})}); }
      catch(err) { alert(err.message); }
    }));
  } catch(err) { $("#incident-list").textContent = err.message; }
}
function escapeHtml(s) { return String(s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])); }
async function init() {
  try {
    const user = await api("/api/me");
    if (!["analyst","engineer"].includes(user.role)) return location.replace("/employee-reporting/index.html");
    $("#user-name").textContent = user.displayName;
    $("#role-label").textContent = user.role.toUpperCase();
    renderAlerts(); await loadReports();
  } catch { location.replace("/"); }
}
$("#refresh-reports").addEventListener("click", loadReports);
$("#logout").addEventListener("click", async () => { await api("/api/logout",{method:"POST"}); location.href="/"; });
$("#signal-score").addEventListener("input", e => {
  const n = Number(e.target.value); $("#signal-value").textContent = n;
  const result = n >= 85 ? "Critical signal — prioritize validation and follow the approved incident response process." : n >= 60 ? "Elevated signal — review context and corroborating evidence." : n >= 35 ? "Moderate signal — monitor and investigate if additional indicators emerge." : "Low signal — no immediate escalation indicated by this illustrative rule.";
  $("#triage-result").textContent = result;
});
init();
