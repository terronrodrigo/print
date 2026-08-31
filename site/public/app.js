const groupsEl = document.getElementById("groups");
const filtersEl = document.getElementById("filters");
const messagesEl = document.getElementById("messages");
const form = document.getElementById("form");
const input = document.getElementById("input");
const keywarn = document.getElementById("keywarn");
const modal = document.getElementById("tx-modal");
const txShow = document.getElementById("tx-show");
const txTitle = document.getElementById("tx-title");
const txYt = document.getElementById("tx-yt");
const txBody = document.getElementById("tx-body");
const txClose = document.getElementById("tx-close");
const chat = document.getElementById("chat");
const chatMin = document.getElementById("chat-min");
const chatLauncher = document.getElementById("chat-launcher");

const chatStateKey = "rt-clone-chat-min";
let hasChatPreference = localStorage.getItem(chatStateKey) !== null;

function isMobileChat() {
  return window.matchMedia("(max-width: 920px)").matches;
}

function syncChatDock() {
  const root = document.documentElement;
  const vv = window.visualViewport;
  if (!isMobileChat()) {
    root.style.removeProperty("--vv-top");
    root.style.removeProperty("--vv-left");
    root.style.removeProperty("--vv-width");
    root.style.removeProperty("--vv-height");
    root.style.removeProperty("--sheet-h");
    root.style.removeProperty("--chat-reserve");
    root.classList.remove("chat-open-mobile", "kb-open");
    return;
  }

  const top = vv ? vv.offsetTop : 0;
  const left = vv ? vv.offsetLeft : 0;
  const width = vv ? vv.width : window.innerWidth;
  const height = vv ? vv.height : window.innerHeight;
  const kb = Math.max(0, (window.innerHeight || height) - height - top);
  const sheet = Math.max(180, Math.round(Math.min(height * 0.42, height - 12)));

  root.style.setProperty("--vv-top", top + "px");
  root.style.setProperty("--vv-left", left + "px");
  root.style.setProperty("--vv-width", width + "px");
  root.style.setProperty("--vv-height", height + "px");
  root.style.setProperty("--sheet-h", sheet + "px");
  root.classList.toggle("kb-open", kb > 80);

  const open = !chat.hidden && !chat.classList.contains("is-min");
  const navBox = document.querySelector("nav")?.getBoundingClientRect();
  const navH = navBox ? Math.round(navBox.height) : 52;
  const topPane = Math.max(160, Math.round(height - sheet - navH - 2));
  root.classList.toggle("chat-open-mobile", open);
  root.style.setProperty("--nav-h", navH + "px");
  root.style.setProperty("--top-pane", topPane + "px");
  root.style.setProperty("--chat-reserve", (open ? sheet : 88) + "px");
}

function setChatMinimized(minimized, persist = false) {
  chat.classList.toggle("is-min", minimized);
  chat.hidden = minimized;
  chatLauncher.hidden = !minimized;
  if (persist && !isMobileChat()) {
    localStorage.setItem(chatStateKey, minimized ? "1" : "0");
    hasChatPreference = true;
  }
  syncChatDock();
}

function applyChatState() {
  if (isMobileChat()) {
    setChatMinimized(true);
    return;
  }
  const minimized = hasChatPreference
    ? localStorage.getItem(chatStateKey) === "1"
    : false;
  setChatMinimized(minimized);
}

applyChatState();
syncChatDock();
chatMin.addEventListener("click", () => setChatMinimized(true, true));
chatLauncher.addEventListener("click", () => {
  setChatMinimized(false, true);
  input.focus();
});

const vv = window.visualViewport;
if (vv) {
  vv.addEventListener("resize", syncChatDock);
  vv.addEventListener("scroll", syncChatDock);
}
let wasMobile = isMobileChat();
window.addEventListener("resize", () => {
  const nowMobile = isMobileChat();
  if (nowMobile !== wasMobile) {
    wasMobile = nowMobile;
    applyChatState();
    return;
  }
  syncChatDock();
});
window.addEventListener("orientationchange", () => {
  setTimeout(syncChatDock, 250);
});

const history = [];
let catalog = { groups: [] };
let filter = "all";

function chip(item) {
  if (item.kb === "full") return '<span class="chip full">full</span>';
  if (item.kb === "sem-url" || !item.yt) return '<span class="chip">url em confirmação</span>';
  if (item.kb === "stub") return '<span class="chip">stub</span>';
  return '<span class="chip">pendente</span>';
}

function closeModal() { modal.hidden = true; txBody.textContent = ""; }

async function openTranscript(item) {
  if (!item.hasTranscript || !item.yt) return;
  const href = item.url || ("https://www.youtube.com/watch?v=" + item.yt);
  txShow.textContent = item.show || "conversa";
  txTitle.textContent = item.title || item.show || item.yt;
  txYt.href = href;
  txBody.textContent = "carregando…";
  modal.hidden = false;
  try {
    const res = await fetch("/api/transcript/" + encodeURIComponent(item.yt));
    const text = await res.text();
    txBody.textContent = res.ok ? text : (text || "transcrição ainda não está neste ambiente");
  } catch (err) {
    txBody.textContent = "não rolou carregar a transcrição agora.";
  }
}

function render() {
  filtersEl.innerHTML = "";
  const tabs = [{ id: "all", label: "tudo" }, ...catalog.groups.map((g) => ({ id: g.id, label: g.label }))];
  for (const t of tabs) {
    const b = document.createElement("button");
    b.textContent = t.label;
    b.className = t.id === filter ? "on" : "";
    b.onclick = () => { filter = t.id; render(); };
    filtersEl.appendChild(b);
  }
  groupsEl.innerHTML = "";
  const groups = catalog.groups.filter((g) => filter === "all" || g.id === filter);
  for (const g of groups) {
    const wrap = document.createElement("section");
    wrap.className = "group";
    const channel = g.channel ? ' · <a href="' + g.channel + '">canal</a>' : "";
    wrap.innerHTML = "<h2>" + g.label + "</h2><p class=\"count\">" + g.items.length + " itens" + channel + "</p>";
    for (const item of g.items) {
      const href = item.url || (item.yt ? "https://www.youtube.com/watch?v=" + item.yt : "#");
      const ext = item.yt ? "YouTube" : "abrir";
      const div = document.createElement("article");
      div.className = "item";
      const actions = document.createElement("div");
      actions.className = "actions";
      actions.innerHTML = chip(item) + '<a class="yt" href="' + href + '" target="_blank" rel="noopener">' + ext + "</a>";
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "btn-tx" + (item.hasTranscript ? "" : " muted");
      btn.textContent = "transcrição";
      btn.disabled = !item.hasTranscript;
      if (item.hasTranscript) btn.onclick = () => openTranscript(item);
      actions.appendChild(btn);
      div.innerHTML = '<div class="show">' + (item.show || "") + "</div><div><b>" + item.title + '</b><div class="meta">' + (item.note || "") + "</div></div>";
      div.appendChild(actions);
      wrap.appendChild(div);
    }
    groupsEl.appendChild(wrap);
  }
}

function addBubble(role, text) {
  const d = document.createElement("div");
  d.className = "bubble " + (role === "user" ? "me" : "bot");
  d.textContent = text;
  messagesEl.appendChild(d);
  messagesEl.scrollTop = messagesEl.scrollHeight;
}

addBubble("assistant", "Boa, boa. Sou um clone treinado nas falas públicas. A memória ainda está enchendo, mas o chat lê as transcrições completas. Números de deal que não estão na KB eu não invento. O que você quer saber?");

fetch("/api/catalog").then((r) => r.json()).then((data) => { catalog = data; render(); });
fetch("/api/status").then((r) => r.json()).then((s) => { if (s.awaitingKey) keywarn.hidden = false; }).catch(() => {});

if (txClose) txClose.onclick = closeModal;
if (modal) modal.addEventListener("click", (e) => { if (e.target === modal) closeModal(); });
document.addEventListener("keydown", (e) => { if (e.key === "Escape" && modal && !modal.hidden) closeModal(); });

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const text = input.value.trim();
  if (!text) return;
  input.value = "";
  addBubble("user", text);
  history.push({ role: "user", content: text });
  const btn = form.querySelector("button");
  btn.disabled = true;
  try {
    const res = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ messages: history }),
    });
    const data = await res.json();
    if (data.awaitingKey) keywarn.hidden = false;
    const reply = data.reply || "Não rolou agora.";
    addBubble("assistant", reply);
    history.push({ role: "assistant", content: reply });
  } catch (err) {
    addBubble("assistant", "A conexão falhou. A lista continua aqui.");
  } finally {
    btn.disabled = false;
    input.focus();
  }
});
