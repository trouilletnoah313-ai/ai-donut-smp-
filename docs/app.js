const MARKET_API = "https://donut-market-upload.donutmarket.workers.dev/mod/market";
const FR_LANG_URL = "https://raw.githubusercontent.com/InventivetalentDev/minecraft-assets/1.21.4/assets/minecraft/lang/fr_fr.json";
const PROFILE_STORAGE_KEY = "ia_marketing_google_profile_v1";

let rawMarketItems = [];
let frDictionary = {};
let activeFilter = "ALL";
let sortMode = "PROFIT";

function loadSavedProfile() {
  try {
    const raw = localStorage.getItem(PROFILE_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function saveProfile(profile) {
  try {
    if (profile) {
      localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile));
    } else {
      localStorage.removeItem(PROFILE_STORAGE_KEY);
    }
  } catch (e) {
    console.warn("Mémoire locale indisponible :", e);
  }
}

function getInitials(name) {
  if (!name) return "?";
  const parts = name.trim().split(/\s+/);
  return parts.length === 1
    ? parts[0].slice(0, 2).toUpperCase()
    : (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function applyProfileToUI() {
  const profile = loadSavedProfile();
  const greetingEl = document.getElementById("hero-greeting");
  const sidebarNameEl = document.getElementById("sidebar-user-name");
  const sidebarEmailEl = document.getElementById("sidebar-user-email");
  const sidebarAvatarEl = document.getElementById("sidebar-avatar");
  const topAvatarEl = document.getElementById("top-avatar");
  const topAuthLabelEl = document.getElementById("top-auth-label");
  const memorySummaryEl = document.getElementById("memory-summary");

  if (profile && profile.name) {
    const initials = getInitials(profile.name);
    greetingEl.textContent = `Bonjour, ${profile.name}. Quelle opportunité on vise ?`;
    sidebarNameEl.textContent = profile.name;
    sidebarEmailEl.textContent = profile.email || "Compte Google connecté";
    sidebarAvatarEl.textContent = initials;
    topAvatarEl.textContent = initials;
    topAuthLabelEl.textContent = profile.name;
    memorySummaryEl.textContent = `IA Marketing a retenu le nom « ${profile.name} » (${profile.email || "compte Google"}).`;
  } else {
    greetingEl.textContent = "Bonjour. Quelle opportunité on vise ?";
    sidebarNameEl.textContent = "Se connecter";
    sidebarEmailEl.textContent = "Compte Google • IA Marketing";
    sidebarAvatarEl.textContent = "?";
    topAvatarEl.textContent = "?";
    topAuthLabelEl.textContent = "Connexion Google";
    memorySummaryEl.textContent = "Entre ton nom et ton compte Google : l'IA les retiendra automatiquement.";
  }
}

function openAuthModal() {
  const profile = loadSavedProfile();
  document.getElementById("auth-name-input").value = profile?.name || "";
  document.getElementById("auth-email-input").value = profile?.email || "";
  applyProfileToUI();
  document.getElementById("auth-modal").classList.remove("hidden");
  document.getElementById("auth-name-input").focus();
}

function closeAuthModal() {
  document.getElementById("auth-modal").classList.add("hidden");
}

const formatMoney = (num) => {
  if (num === null || num === undefined || isNaN(num)) return "—";
  if (Math.abs(num) >= 1_000_000_000) return (num / 1_000_000_000).toFixed(2) + "B $";
  if (Math.abs(num) >= 1_000_000) return (num / 1_000_000).toFixed(2) + "M $";
  if (Math.abs(num) >= 1_000) return Math.round(num).toLocaleString("fr-FR") + " $";
  return Math.round(num).toLocaleString("fr-FR") + " $";
};

function translateItemId(rawId) {
  const cleanId = String(rawId).replace(/^minecraft:/, "").toLowerCase();
  const itemKey = `item.minecraft.${cleanId}`;
  const blockKey = `block.minecraft.${cleanId}`;
  if (frDictionary[itemKey]) return frDictionary[itemKey];
  if (frDictionary[blockKey]) return frDictionary[blockKey];
  return cleanId
    .split("_")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

function classifyStrategy(buyPrice, sellPrice, roi, volume) {
  if (roi < -15) return { label: "ALERTE CRASH", css: "badge-crash" };
  if (roi >= 18 && buyPrice > 0) return { label: "ORDER FLIP", css: "badge-flip" };
  if (roi >= 8 && volume > 50) return { label: "INVESTIR / HOLD", css: "badge-hold" };
  return { label: "SCALP / SURVEILLER", css: "badge-scalp" };
}

function normalizeMarketPayload(payload) {
  const list = Array.isArray(payload)
    ? payload
    : payload.items || payload.data || Object.values(payload);

  return list
    .map((entry) => {
      const id = entry.id || entry.item || entry.material || entry.name || "unknown";
      const buyPrice = Number(entry.buyPrice ?? entry.orderPrice ?? entry.buy ?? entry.lowestSell ?? 0);
      const sellPrice = Number(entry.sellPrice ?? entry.instantSell ?? entry.sell ?? entry.highestBuy ?? 0);
      const volume = Number(entry.volume ?? entry.amount ?? entry.count ?? 100);

      if (!buyPrice || !sellPrice || buyPrice <= 0 || sellPrice <= 0) return null;

      const margin = sellPrice - buyPrice;
      const roi = (margin / buyPrice) * 100;
      const strategy = classifyStrategy(buyPrice, sellPrice, roi, volume);
      const cleanId = String(id).startsWith("minecraft:") ? String(id) : `minecraft:${id}`;

      return {
        id: cleanId,
        frName: translateItemId(cleanId),
        buyPrice,
        sellPrice,
        margin,
        roi,
        volume,
        strategy,
      };
    })
    .filter(Boolean);
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&")
    .replace(/</g, "<")
    .replace(/>/g, ">")
    .replace(/"/g, """);
}

function generateAiReply(userPrompt) {
  const profile = loadSavedProfile();
  const userName = profile?.name ? profile.name : "trader";
  const budget = Math.max(0, Number(document.getElementById("budget-input").value) || 0);
  const q = userPrompt.toLowerCase();

  if (!rawMarketItems.length) {
    return `Salut <strong>${escapeHtml(userName)}</strong> ! Les données DonutMarket ne sont pas encore chargées. Clique sur <strong>⟳</strong> en haut à droite pour relancer le scan.`;
  }

  const enriched = rawMarketItems.map((item) => {
    const maxQty = item.buyPrice > 0 ? Math.floor(budget / item.buyPrice) : 0;
    const totalProfit = maxQty * item.margin;
    return { ...item, maxQty, totalProfit };
  });

  if (q.includes("nom") || q.includes("qui suis-je") || q.includes("appelle")) {
    return profile?.name
      ? `Tu t'appelles <strong>${escapeHtml(profile.name)}</strong> (${escapeHtml(profile.email || "compte Google")}). Ton budget actif est de <strong>${formatMoney(budget)}</strong>.`
      : `Je ne connais pas encore ton nom ! Clique sur <strong>Connexion Google</strong> en haut à droite pour que je le retienne.`;
  }

  if (q.includes("crash") || q.includes("baisse") || q.includes("chute")) {
    const crashes = enriched.filter((i) => i.strategy.label === "ALERTE CRASH").sort((a, b) => a.roi - b.roi).slice(0, 5);
    if (!crashes.length) {
      return `Bonne nouvelle <strong>${escapeHtml(userName)}</strong> : aucune alerte crash détectée sur le marché DonutSMP en ce moment.`;
    }
    return `🚨 <strong>Alertes Crash détectées (${crashes.length}) :</strong><ul>` +
      crashes.map((i) => `<li><strong>${escapeHtml(i.frName)}</strong> : achat ${formatMoney(i.buyPrice)} vs vente ${formatMoney(i.sellPrice)} (${i.roi.toFixed(1)}%)</li>`).join("") +
      `</ul>`;
  }

  if (q.includes("roi")) {
    const topRoi = enriched.filter((i) => i.maxQty > 0 && i.roi > 0).sort((a, b) => b.roi - a.roi).slice(0, 5);
    return `📈 <strong>Top 5 des meilleurs ROI accessibles avec ${formatMoney(budget)} :</strong><ul>` +
      topRoi.map((i) => `<li><strong>${escapeHtml(i.frName)}</strong> : <strong>+${i.roi.toFixed(1)}%</strong> (marge ${formatMoney(i.margin)}/u • profit max ${formatMoney(i.totalProfit)})</li>`).join("") +
      `</ul>`;
  }

  if (q.includes("meilleur") || q.includes("flip") || q.includes("conseil") || q.includes("quoi acheter") || q.includes("rentable")) {
    const best = enriched.filter((i) => i.maxQty > 0 && i.totalProfit > 0).sort((a, b) => b.totalProfit - a.totalProfit).slice(0, 5);
    if (!best.length) {
      return `Avec un budget de <strong>${formatMoney(budget)}</strong>, aucun item rentable n'est achetable pour l'instant. Augmente ton budget à gauche.`;
    }
    const top = best[0];
    return `⚡ Pour toi <strong>${escapeHtml(userName)}</strong>, la meilleure opportunité avec <strong>${formatMoney(budget)}</strong> est <strong>${escapeHtml(top.frName)}</strong> : achète <strong>${top.maxQty.toLocaleString("fr-FR")}</strong> unités à <strong>${formatMoney(top.buyPrice)}</strong> et revends à <strong>${formatMoney(top.sellPrice)}</strong> pour un profit estimé de <strong>+${formatMoney(top.totalProfit)}</strong> (+${top.roi.toFixed(1)}%).` +
      `<ul>` +
      best.slice(1).map((i) => `<li><strong>${escapeHtml(i.frName)}</strong> : +${formatMoney(i.totalProfit)} (${i.maxQty}x • ROI +${i.roi.toFixed(1)}%)</li>`).join("") +
      `</ul>`;
  }

  // Recherche d'un item précis cité dans le message
  const stopWords = new Set(["analyse", "le", "la", "les", "du", "de", "des", "prix", "combien", "vaut", "sur", "donutsmp", "item", "quel", "est", "pour", "mon", "budget"]);
  const keywords = q.replace(/[^a-z0-9àâäéèêëïîôöùûüç_\s-]/gi, " ").split(/\s+/).filter((w) => w.length >= 3 && !stopWords.has(w));

  const matches = enriched.filter((item) => {
    const hay = `${item.frName} ${item.id}`.toLowerCase();
    return keywords.some((kw) => hay.includes(kw));
  }).sort((a, b) => b.totalProfit - a.totalProfit);

  if (matches.length > 0) {
    const topMatches = matches.slice(0, 5);
    return `🔎 Voici ce que j'ai trouvé sur DonutMarket pour ta demande (budget <strong>${formatMoney(budget)}</strong>) :<ul>` +
      topMatches.map((i) => `<li><strong>${escapeHtml(i.frName)}</strong> (<code>${escapeHtml(i.id)}</code>) — Achat : <strong>${formatMoney(i.buyPrice)}</strong> | Vente : <strong>${formatMoney(i.sellPrice)}</strong> | Marge : <strong>${formatMoney(i.margin)}</strong> (${i.roi >= 0 ? "+" : ""}${i.roi.toFixed(1)}%) | Profit max : <strong>${formatMoney(i.totalProfit)}</strong> [${i.strategy.label}]</li>`).join("") +
      `</ul>`;
  }

  const fallbackTop = enriched.filter((i) => i.totalProfit > 0).sort((a, b) => b.totalProfit - a.totalProfit)[0];
  return `Je n'ai pas trouvé d'item exact pour « <em>${escapeHtml(userPrompt)}</em> ». Essaie avec le nom d'un item Minecraft en français ou anglais (ex : <em>Diamant</em>, <em>Élytres</em>, <em>Totem</em>), ou demande-moi <em>« quel est le meilleur flip ? »</em>.` +
    (fallbackTop ? `<br>💡 Astuce du moment : <strong>${escapeHtml(fallbackTop.frName)}</strong> rapporte jusqu'à <strong>+${formatMoney(fallbackTop.totalProfit)}</strong>.` : "");
}

function appendChatTurn(userText, aiHtml) {
  const container = document.getElementById("chat-messages");

  const userRow = document.createElement("div");
  userRow.className = "msg-row user";
  userRow.innerHTML = `<div class="user-bubble">${escapeHtml(userText)}</div>`;
  container.appendChild(userRow);

  const aiRow = document.createElement("div");
  aiRow.className = "msg-row ai";
  aiRow.innerHTML = `<div class="ai-badge-avatar">✦</div><div class="ai-bubble">${aiHtml}</div>`;
  container.appendChild(aiRow);

  const scrollBox = document.getElementById("content-scroll");
  scrollBox.scrollTo({ top: 0, behavior: "smooth" });
}

function handleSendMessage(customPrompt) {
  const inputEl = document.getElementById("search-input");
  const text = (typeof customPrompt === "string" ? customPrompt : inputEl.value).trim();
  if (!text) return;

  const replyHtml = generateAiReply(text);
  appendChatTurn(text, replyHtml);

  // Si le message correspond à un nom d'item, on filtre aussi le tableau en dessous
  const directMatches = rawMarketItems.filter((i) =>
    `${i.frName} ${i.id}`.toLowerCase().includes(text.toLowerCase())
  );
  if (directMatches.length > 0) {
    inputEl.value = text;
  } else {
    inputEl.value = "";
  }
  renderDashboard();
}

function renderDashboard() {
  const budget = Math.max(0, Number(document.getElementById("budget-input").value) || 0);
  const query = document.getElementById("search-input").value.trim().toLowerCase();
  const tbody = document.getElementById("market-tbody");

  document.getElementById("budget-subtitle").textContent =
    `Analyse en direct du marché DonutSMP — Marges, ROI et profits calculés sur ton budget de ${budget.toLocaleString("fr-FR")} $.`;

  const enriched = rawMarketItems
    .map((item) => {
      const maxQty = item.buyPrice > 0 ? Math.floor(budget / item.buyPrice) : 0;
      const totalProfit = maxQty * item.margin;
      return { ...item, maxQty, totalProfit };
    })
    .filter((item) => {
      const matchesFilter = activeFilter === "ALL" || item.strategy.label === activeFilter;
      const matchesSearch =
        !query ||
        item.frName.toLowerCase().includes(query) ||
        item.id.toLowerCase().includes(query);
      return matchesFilter && matchesSearch;
    })
    .sort((a, b) => {
      if (sortMode === "ROI") return b.roi - a.roi;
      if (sortMode === "MARGIN") return b.margin - a.margin;
      return b.totalProfit - a.totalProfit;
    });

  const flips = rawMarketItems.filter((i) => i.strategy.label === "ORDER FLIP");
  const bestRoiItem = [...rawMarketItems].sort((a, b) => b.roi - a.roi)[0];
  const topProfitItem = enriched.filter((i) => i.totalProfit > 0)[0];

  document.getElementById("kpi-total").textContent = rawMarketItems.length;
  document.getElementById("kpi-flips").textContent = flips.length;
  document.getElementById("kpi-best-roi").textContent = bestRoiItem
    ? `+${bestRoiItem.roi.toFixed(1)}%`
    : "—";
  document.getElementById("kpi-est-profit").textContent = topProfitItem
    ? formatMoney(topProfitItem.totalProfit)
    : "0 $";

  const rows = enriched.slice(0, 100);
  document.getElementById("visible-count").textContent = `${rows.length} items`;

  if (rows.length === 0) {
    tbody.innerHTML = `<tr><td colspan="8" class="empty-state">Aucun item ne correspond à tes filtres ou à ton budget.</td></tr>`;
    return;
  }

  tbody.innerHTML = rows
    .map(
      (item) => `
      <tr>
        <td>
          <span class="item-name">${item.frName}</span>
          <span class="item-id">${item.id}</span>
        </td>
        <td class="mono">${formatMoney(item.buyPrice)}</td>
        <td class="mono">${formatMoney(item.sellPrice)}</td>
        <td class="mono ${item.margin >= 0 ? "green" : ""}">${item.margin >= 0 ? "+" : ""}${formatMoney(item.margin)}</td>
        <td class="mono ${item.roi >= 0 ? "green" : ""}">${item.roi >= 0 ? "+" : ""}${item.roi.toFixed(1)}%</td>
        <td class="mono">${item.maxQty.toLocaleString("fr-FR")}</td>
        <td class="mono ${item.totalProfit > 0 ? "green" : ""}"><strong>${formatMoney(item.totalProfit)}</strong></td>
        <td><span class="badge ${item.strategy.css}">${item.strategy.label}</span></td>
      </tr>
    `
    )
    .join("");
}

async function initApp() {
  const statusEl = document.getElementById("api-status");
  statusEl.className = "status-badge loading";
  statusEl.textContent = "● En cours de connexion...";

  try {
    const [langRes, marketRes] = await Promise.all([
      fetch(FR_LANG_URL).catch(() => null),
      fetch(MARKET_API),
    ]);

    if (langRes && langRes.ok) {
      frDictionary = await langRes.json();
    }

    if (!marketRes.ok) throw new Error(`HTTP ${marketRes.status}`);
    const marketData = await marketRes.json();

    rawMarketItems = normalizeMarketPayload(marketData);
    statusEl.className = "status-badge online";
    statusEl.textContent = `● En direct (${rawMarketItems.length} items)`;
    renderDashboard();
  } catch (err) {
    console.error(err);
    statusEl.className = "status-badge error";
    statusEl.textContent = "● Erreur API DonutMarket";
    document.getElementById("market-tbody").innerHTML =
      `<tr><td colspan="8" class="empty-state">Impossible de charger l'API DonutMarket pour le moment.</td></tr>`;
  }
}

document.getElementById("toggle-sidebar-btn").addEventListener("click", () => {
  document.getElementById("sidebar").classList.toggle("collapsed");
});

document.getElementById("new-scan-btn").addEventListener("click", () => {
  document.getElementById("chat-messages").innerHTML = "";
  document.getElementById("search-input").value = "";
  initApp();
});

document.getElementById("top-refresh-btn").addEventListener("click", initApp);

document.getElementById("open-auth-btn").addEventListener("click", openAuthModal);
document.getElementById("google-connect-pill").addEventListener("click", openAuthModal);
document.getElementById("close-auth-btn").addEventListener("click", closeAuthModal);

document.getElementById("auth-modal").addEventListener("click", (e) => {
  if (e.target.id === "auth-modal") closeAuthModal();
});

document.getElementById("auth-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const name = document.getElementById("auth-name-input").value.trim();
  const email = document.getElementById("auth-email-input").value.trim();
  if (!name) return;
  saveProfile({ name, email, updatedAt: new Date().toISOString() });
  applyProfileToUI();
  closeAuthModal();
  appendChatTurn(`Je me connecte sous le nom ${name}`, `Enchanté <strong>${escapeHtml(name)}</strong> ! J'ai bien retenu ton nom. Pose-moi n'importe quelle question sur les prix ou les flips DonutSMP.`);
});

document.getElementById("logout-btn").addEventListener("click", () => {
  saveProfile(null);
  document.getElementById("auth-name-input").value = "";
  document.getElementById("auth-email-input").value = "";
  applyProfileToUI();
  closeAuthModal();
});

document.getElementById("budget-input").addEventListener("input", () => {
  document.querySelectorAll(".chip-btn").forEach((c) => c.classList.remove("active"));
  renderDashboard();
});

document.querySelectorAll(".chip-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".chip-btn").forEach((c) => c.classList.remove("active"));
    btn.classList.add("active");
    document.getElementById("budget-input").value = btn.dataset.budget;
    renderDashboard();
  });
});

document.getElementById("strategy-filters").addEventListener("click", (e) => {
  const btn = e.target.closest(".nav-item");
  if (!btn) return;
  document.querySelectorAll(".nav-item").forEach((el) => el.classList.remove("active"));
  btn.classList.add("active");
  activeFilter = btn.dataset.filter;
  renderDashboard();
});

document.getElementById("chat-form").addEventListener("submit", (e) => {
  e.preventDefault();
  handleSendMessage();
});

document.getElementById("quick-prompts").addEventListener("click", (e) => {
  const chip = e.target.closest(".prompt-chip");
  if (!chip) return;
  handleSendMessage(chip.dataset.prompt);
});

document.getElementById("search-input").addEventListener("input", renderDashboard);

document.getElementById("clear-search-btn").addEventListener("click", () => {
  document.getElementById("search-input").value = "";
  renderDashboard();
  document.getElementById("search-input").focus();
});

document.getElementById("cycle-sort-btn").addEventListener("click", (e) => {
  if (sortMode === "PROFIT") {
    sortMode = "ROI";
    e.target.textContent = "ROI ▾";
  } else if (sortMode === "ROI") {
    sortMode = "MARGIN";
    e.target.textContent = "Marge ▾";
  } else {
    sortMode = "PROFIT";
    e.target.textContent = "Auto ▾";
  }
  renderDashboard();
});

applyProfileToUI();
initApp();
