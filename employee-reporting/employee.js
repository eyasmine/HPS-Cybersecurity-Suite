const $ = (s) => document.querySelector(s);
let currentUser = null;
async function api(url, options={}) {
  const response = await fetch(url, { ...options, headers: { ...(options.headers||{}), ...(options.body ? {"Content-Type":"application/json"} : {}) }});
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "Request failed");
  return data;
}
async function init() {
  try {
    currentUser = await api("/api/me");
    if (currentUser.role !== "employee") return location.replace("/cyber-predict/index.html");
    $("#user-name").textContent = currentUser.displayName;
    await loadReports();
  } catch { location.replace("/"); }
}
async function loadReports() {
  const reports = await api("/api/reports");
  const host = $("#my-reports");
  host.innerHTML = reports.length ? reports.map(r => `<article class="report-item"><span class="status">${escapeHtml(r.status)}</span><strong>${escapeHtml(r.title)}</strong><small>${escapeHtml(r.id)} · ${new Date(r.createdAt).toLocaleString()}</small></article>`).join("") : '<p class="empty">You have not submitted any reports yet.</p>';
}
function escapeHtml(s) { return String(s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])); }
$("#report-form").addEventListener("submit", async e => {
  e.preventDefault(); $("#form-message").textContent = "";
  try {
    const report = await api("/api/reports", {method:"POST", body:JSON.stringify({title:$("#title").value,category:$("#category").value,severity:$("#severity").value,description:$("#description").value})});
    $("#form-message").textContent = `Report ${report.id} submitted successfully.`;
    e.target.reset(); await loadReports();
  } catch(err) { $("#form-message").textContent = err.message; }
});
$("#refresh").addEventListener("click", loadReports);
$("#logout").addEventListener("click", async () => { await api("/api/logout",{method:"POST"}); location.href="/"; });
$("#chat-toggle").addEventListener("click", () => $("#chat-panel").classList.remove("hidden"));
$("#chat-close").addEventListener("click", () => $("#chat-panel").classList.add("hidden"));
function assistantReply(message) {
  const m = message.toLowerCase();
  if (/phish|email|link|attachment/.test(m)) return "Treat unexpected messages cautiously. Do not click links, open attachments, reply, or enter credentials. Preserve the message and report it through this portal. Follow your organization's approved phishing-reporting procedure.";
  if (/malware|virus|file|ransom/.test(m)) return "Do not open or run the suspicious file. If you believe a device may be infected, stop using it for sensitive work and contact your approved IT/security response channel. Do not attempt to investigate or remove malware yourself.";
  if (/password|account|login|mfa/.test(m)) return "Never share passwords or one-time codes. If you suspect account compromise, contact the approved IT/security team promptly and follow the official credential-reset process.";
  if (/lost|stolen|device|phone|laptop/.test(m)) return "Report a lost or stolen device immediately through the approved internal channel. Do not share device credentials in this chat.";
  return "If something seems unusual, record what you observed, when it happened, and which device or service was involved. Avoid interacting further with suspicious content and submit a report. This demo assistant provides general guidance only.";
}
$("#chat-form").addEventListener("submit", e => {
  e.preventDefault(); const input=$("#chat-text"); const message=input.value.trim(); if(!message)return;
  const host=$("#chat-messages");
  const user=document.createElement("div"); user.className="bubble user"; user.textContent=message; host.append(user);
  const bot=document.createElement("div"); bot.className="bubble bot"; bot.textContent=assistantReply(message); host.append(bot);
  input.value=""; host.scrollTop=host.scrollHeight;
});
init();
