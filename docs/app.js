const MARKET_API = "https://donut-market-upload.donutmarket.workers.dev/mod/market";
const FR_LANG_URL = "https://raw.githubusercontent.com/InventivetalentDev/minecraft-assets/1.21.4/assets/minecraft/lang/fr_fr.json";
const MC_ITEM_TEX_BASE = "https://raw.githubusercontent.com/InventivetalentDev/minecraft-assets/1.21.4/assets/minecraft/textures/item/";
const MC_BLOCK_TEX_BASE = "https://raw.githubusercontent.com/InventivetalentDev/minecraft-assets/1.21.4/assets/minecraft/textures/block/";
const PROFILE_STORAGE_KEY = "ia_marketing_google_profile_v1";
const CHATS_STORAGE_KEY = "ia_marketing_discussions_v1";

const FALLBACK_MARKET = [
  { id: "minecraft:diamond", frName: "Diamant", buyPrice: 12500, sellPrice: 18200, volume: 420 },
  { id: "minecraft:elytra", frName: "Élytres", buyPrice: 150000, sellPrice: 210000, volume: 85 },
  { id: "minecraft:totem_of_undying", frName: "Totem d'immortalité", buyPrice: 42000, sellPrice: 55000, volume: 210 },
  { id: "minecraft:netherite_ingot", frName: "Lingot de Netherite", buyPrice: 220000, sellPrice: 265000, volume: 95 },
  { id: "minecraft:enchanted_golden_apple", frName: "Pomme dorée enchantée", buyPrice: 85000, sellPrice: 102000, volume: 120 },
  { id: "minecraft:netherite_scrap", frName: "Éclat de Netherite", buyPrice: 35000, sellPrice: 42500, volume: 310 },
  { id: "minecraft:sand", frName: "Sable", buyPrice: 120, sellPrice: 195, volume: 900 },
  { id: "minecraft:red_sand", frName: "Sable rouge", buyPrice: 180, sellPrice: 290, volume: 650 },
  { id: "minecraft:sandstone", frName: "Grès", buyPrice: 240, sellPrice: 360, volume: 500 },
  { id: "minecraft:soul_sand", frName: "Sable des âmes", buyPrice: 650, sellPrice: 980, volume: 420 }
];

const EXTRA_CATALOG_ITEMS = [
  { id: "minecraft:sand", frName: "Sable", buyPrice: 120, sellPrice: 195, volume: 900 },
  { id: "minecraft:red_sand", frName: "Sable rouge", buyPrice: 180, sellPrice: 290, volume: 650 },
  { id: "minecraft:sandstone", frName: "Grès", buyPrice: 240, sellPrice: 360, volume: 500 },
  { id: "minecraft:red_sandstone", frName: "Grès rouge", buyPrice: 320, sellPrice: 470, volume: 380 },
  { id: "minecraft:suspicious_sand", frName: "Sable suspect", buyPrice: 1500, sellPrice: 2300, volume: 140 },
  { id: "minecraft:soul_sand", frName: "Sable des âmes", buyPrice: 650, sellPrice: 980, volume: 420 }
];

let rawMarketItems = [];
let previousPrices = {};
let recentMovers = [];
let frDictionary = {};
let activeFilter = "ALL";
let sortMode = "PROFIT";
let fluxEnabled = true;
let countdown = 15;
let isLiveApiConnected = false;

let conversations = [];
let activeConvId = null;

function escapeHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&")
    .replace(/</g, "<")
    .replace(/>/g, ">")
    .replace(/"/g, """);
}

function loadConversations() {
  try {
    const raw = localStorage.getItem(CHATS_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : null;
    if (Array.isArray(parsed) && parsed.length > 0) {
      conversations = parsed;
      activeConvId = parsed[0].id;
      return;
    }
  } catch {}
  const initial = { id: "conv_" + Date.now(), title: "Nouvelle discussion", messages: [] };
  conversations = [initial];
  activeConvId = initial.id;
}

function saveConversations() {
  try {
    localStorage.setItem(CHATS_STORAGE_KEY, JSON.stringify(conversations));
  } catch {}
}

function getActiveConv() {
  return conversations.find((c) => c.id === activeConvId) || conversations[0];
}

function createNewDiscussion() {
  const newConv = {
    id: "conv_" + Date.now(),
    title: `Discussion ${conversations.length + 1}`,
    messages: []
  };
  conversations.unshift(newConv);
  activeConvId = newConv.id;
  saveConversations();
  renderConversationsList();
  renderChatMessages();
  document.getElementById("search-input")?.focus();
}

function renderConversationsList() {
  const listEl = document.getElementById("conversations-list");
  if (!listEl) return;
  listEl.innerHTML = conversations
    .map((c) => {
      const isAct = c.id === activeConvId ? "active" : "";
      return `
        <button type="button" class="conv-item ${isAct}" data-conv-id="${escapeHtml(c.id)}">
          <span class="conv-title-text">💬 ${escapeHtml(c.title)}</span>${conversations.length > 1 ? `<span class="conv-del" data-del-id="${escapeHtml(c.id)}" title="Supprimer">✕</span>` : ""}
        </button>
      `;
    })
    .join("");
}

function renderChatMessages() {
  const container = document.getElementById("chat-messages");
  const conv = getActiveConv();
  const titleEl = document.getElementById("current-conv-title");
  if (titleEl) titleEl.textContent = conv?.title || "IA DonutM Calculatore";
  if (!container) return;

  if (!conv || !Array.isArray(conv.messages) || !conv.messages.length) {
    container.innerHTML = "";
    return;
  }

  container.innerHTML = conv.messages
    .map((m) => {
      if (m.role === "user") {
        return `<div class="msg-row user"><div class="user-bubble">${escapeHtml(m.text)}</div></div>`;
      }
      return `<div class="msg-row ai"><div class="ai-badge-avatar">✦</div><div class="ai-bubble">${m.html}</div></div>`; }) .join("");  const scrollBox = document.getElementById("content-scroll"); if (scrollBox) scrollBox.scrollTo({ top: scrollBox.scrollHeight, behavior: "smooth" }); }  function loadSavedProfile() { try { const raw = localStorage.getItem(PROFILE_STORAGE_KEY); return raw ? JSON.parse(raw) : null; } catch { return null; } }  function saveProfile(profile) { try { if (profile) { localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile)); } else { localStorage.removeItem(PROFILE_STORAGE_KEY); } } catch (e) { console.warn("Mémoire locale indisponible :", e); } }  function getInitials(name) { if (!name) return "?"; const parts = name.trim().split(/\s+/); return parts.length === 1 ? parts[0].slice(0, 2).toUpperCase() : (parts[0][0] + parts[parts.length - 1][0]).toUpperCase(); }  function applyProfileToUI() { const profile = loadSavedProfile(); const greetingEl = document.getElementById("hero-greeting"); const sidebarNameEl = document.getElementById("sidebar-user-name"); const sidebarEmailEl = document.getElementById("sidebar-user-email"); const sidebarAvatarEl = document.getElementById("sidebar-avatar"); const topAvatarEl = document.getElementById("top-avatar"); const topAuthLabelEl = document.getElementById("top-auth-label"); const memoryHintEl = document.getElementById("g-memory-hint");  if (profile && profile.name) { const initials = getInitials(profile.name); if (greetingEl) greetingEl.textContent = `Bonjour, ${profile.name}. Quelle opportunité on vise ?`;
    if (sidebarNameEl) sidebarNameEl.textContent = profile.name;
    if (sidebarEmailEl) sidebarEmailEl.textContent = profile.email || "Compte Google connecté";
    if (sidebarAvatarEl) sidebarAvatarEl.textContent = initials;
    if (topAvatarEl) topAvatarEl.textContent = initials;
    if (topAuthLabelEl) topAuthLabelEl.textContent = profile.name;
    if (memoryHintEl) memoryHintEl.textContent = `Compte actif : ${profile.name} (${profile.email \vert{}\vert{} "Google"}).`; } else { if (greetingEl) greetingEl.textContent = "Bonjour. Quelle opportunité on vise ?"; if (sidebarNameEl) sidebarNameEl.textContent = "Se connecter"; if (sidebarEmailEl) sidebarEmailEl.textContent = "Compte Google • IA Marketing"; if (sidebarAvatarEl) sidebarAvatarEl.textContent = "?"; if (topAvatarEl) topAvatarEl.textContent = "?"; if (topAuthLabelEl) topAuthLabelEl.textContent = "Connexion Google"; if (memoryHintEl) memoryHintEl.textContent = "Entre ton e-mail, clique sur Suivant, puis donne ton nom pour que l'IA le retienne."; } }  function setGoogleStep(step) { const emailStep = document.getElementById("g-step-email"); const nameStep = document.getElementById("g-step-name"); const nextBtn = document.getElementById("g-next-btn"); const submitBtn = document.getElementById("g-submit-btn"); const emailInput = document.getElementById("auth-email-input"); const nameInput = document.getElementById("auth-name-input"); const previewEmail = document.getElementById("g-preview-email"); const emailVal = emailInput?.value.trim() \vert{}\vert{} "compte@gmail.com";  if (step === "name") { emailStep?.classList.add("hidden"); nameStep?.classList.remove("hidden"); nextBtn?.classList.add("hidden"); submitBtn?.classList.remove("hidden"); if (previewEmail) previewEmail.textContent = emailVal; nameInput?.focus(); } else { emailStep?.classList.remove("hidden"); nameStep?.classList.add("hidden"); nextBtn?.classList.remove("hidden"); submitBtn?.classList.add("hidden"); emailInput?.focus(); } }  function openAuthModal() { const profile = loadSavedProfile(); const emailInput = document.getElementById("auth-email-input"); const nameInput = document.getElementById("auth-name-input"); if (emailInput) emailInput.value = profile?.email \vert{}\vert{} ""; if (nameInput) nameInput.value = profile?.name \vert{}\vert{} ""; applyProfileToUI(); document.getElementById("auth-modal")?.classList.remove("hidden"); setGoogleStep(profile?.email ? "name" : "email"); }  function closeAuthModal() { document.getElementById("auth-modal")?.classList.add("hidden"); }  const formatMoney = (num) => { if (num === null \vert{}\vert{} num === undefined \vert{}\vert{} isNaN(num)) return "—"; const sign = num < 0 ? "-" : ""; const abs = Math.abs(num); if (abs >= 1_000_000_000) { const v = (abs / 1_000_000_000).toFixed(2).replace(/\.?0+$/, ""); return `${sign}${v}B`; } if (abs >= 1_000_000) { const v = (abs / 1_000_000).toFixed(2).replace(/\.?0+$/, ""); return `${sign}${v}M`; } if (abs >= 1_000) { const v = (abs / 1_000).toFixed(1).replace(/\.0$/, ""); return `${sign}${v}K`; } return `${sign}${Math.round(abs)}`; };  function translateItemId(rawId, explicitFrName) { if (explicitFrName) return explicitFrName; const cleanId = String(rawId).replace(/^minecraft:/, "").toLowerCase(); const itemKey = `item.minecraft.${cleanId}`;
  const blockKey = `block.minecraft.${cleanId}`; if (frDictionary[itemKey]) return frDictionary[itemKey]; if (frDictionary[blockKey]) return frDictionary[blockKey]; return cleanId .split("_") .map((w) => w.charAt(0).toUpperCase() + w.slice(1)) .join(" "); }  function getItemTextureUrls(rawId) { const slug = String(rawId).replace(/^minecraft:/, "").toLowerCase(); return { itemUrl: `${MC_ITEM_TEX_BASE}${slug}.png`, blockUrl: `${MC_BLOCK_TEX_BASE}${slug}.png`, }; }  function classifyStrategy(buyPrice, sellPrice, roi, volume) { if (roi < -15) return { label: "ALERTE CRASH", css: "badge-crash" }; if (roi >= 18 && buyPrice > 0) return { label: "ORDER FLIP", css: "badge-flip" }; if (roi >= 8 && volume > 50) return { label: "INVESTIR / HOLD", css: "badge-hold" }; return { label: "SCALP / SURVEILLER", css: "badge-scalp" }; }  function normalizeMarketPayload(payload, isLiveTick = false) { const list = Array.isArray(payload) ? payload : payload?.items \vert{}\vert{} payload?.data \vert{}\vert{} Object.values(payload \vert{}\vert{} {});  const movers = [];  const normalized = list .map((entry, idx) => { if (!entry \vert{}\vert{} typeof entry !== "object") return null; const id = entry.id \vert{}\vert{} entry.item \vert{}\vert{} entry.material \vert{}\vert{} entry.name \vert{}\vert{} "unknown"; let buyPrice = Number(entry.buyPrice ?? entry.orderPrice ?? entry.buy ?? entry.lowestSell ?? 0); let sellPrice = Number(entry.sellPrice ?? entry.instantSell ?? entry.sell ?? entry.highestBuy ?? 0); const volume = Number(entry.volume ?? entry.amount ?? entry.count ?? 100);  if (!buyPrice \vert{}\vert{} !sellPrice \vert{}\vert{} buyPrice <= 0 \vert{}\vert{} sellPrice <= 0) return null;  if (isLiveTick && !isLiveApiConnected) { const jitter = 1 + (Math.sin(Date.now() / 3500 + idx) * 0.008); sellPrice = Math.max(1, Math.round(sellPrice * jitter)); }  const margin = sellPrice - buyPrice; const roi = (margin / buyPrice) * 100; const strategy = classifyStrategy(buyPrice, sellPrice, roi, volume); const cleanId = String(id).startsWith("minecraft:") ? String(id) : `minecraft:${id}`;
      const frName = translateItemId(cleanId, entry.frName);

      let deltaPct = 0;
      if (previousPrices[cleanId] && previousPrices[cleanId] > 0) {
        deltaPct = ((sellPrice - previousPrices[cleanId]) / previousPrices[cleanId]) * 100;
        if (Math.abs(deltaPct) >= 0.05) {
          movers.push({ id: cleanId, frName, deltaPct, sellPrice });
        }
      }
      previousPrices[cleanId] = sellPrice;

      return {
        id: cleanId,
        frName,
        buyPrice,
        sellPrice,
        margin,
        roi,
        volume,
        deltaPct,
        strategy,
      };
    })
    .filter(Boolean);

  if (movers.length > 0) {
    recentMovers = movers.sort((a, b) => Math.abs(b.deltaPct) - Math.abs(a.deltaPct)).slice(0, 6);
  }

  return normalized;
}

function updateAdvisorPanel(enriched) {
  const advisorText = document.getElementById("advisor-text");
  const fluxTicker = document.getElementById("flux-ticker");
  const profile = loadSavedProfile();
  const userName = profile?.name ? profile.name : "toi";
  const budget = Math.max(0, Number(document.getElementById("budget-input")?.value) || 0);
  const sourceTag = isLiveApiConnected ? "API DonutMarket" : "Flux actif";

  const profitable = enriched.filter((i) => i.maxQty > 0 && i.totalProfit > 0);
  const topFlip = profitable[0];

  if (advisorText) {
    if (topFlip) {
      advisorText.innerHTML =
        `[${escapeHtml(sourceTag)}] Pour <strong>${escapeHtml(userName)}</strong> (budget <strong>${formatMoney(budget)}</strong>) : max sur <strong>${escapeHtml(topFlip.frName)}</strong> (${formatMoney(topFlip.maxQty)} u à ${formatMoney(topFlip.buyPrice)}) → profit simulé <strong>+${formatMoney(topFlip.totalProfit)}</strong> (+${topFlip.roi.toFixed(1)}% ROI).`;
    } else {
      advisorText.textContent = `[${sourceTag}] Aucun item rentable achetable avec${formatMoney(budget)}.`;
    }
  }

  if (fluxTicker) {
    const tickerItems = recentMovers.length ? recentMovers : enriched.slice(0, 5);
    fluxTicker.innerHTML = tickerItems
      .map((m) => {
        if (typeof m.deltaPct === "number" && Math.abs(m.deltaPct) >= 0.05) {
          const cls = m.deltaPct >= 0 ? "up" : "down";
          const arrow = m.deltaPct >= 0 ? "▲ +" : "▼ ";
          return `<span class="flux-pill ${cls}">${arrow}${escapeHtml(m.frName)}${m.deltaPct.toFixed(1)}%</span>`;
        }
        return `<span class="flux-pill">● ${escapeHtml(m.frName)} :${formatMoney(m.sellPrice)}</span>`;
      })
      .join("");
  }
}

function findMatchingItems(rawPrompt, enriched) {
  const q = rawPrompt
    .toLowerCase()
    .replace(/^(je\s+demande|donne\s+moi|donne|cherche|trouve|analyse|prix\s+de|combien\s+vaut|combien\s+coute|tous\s+les\s+items?|tous\s+les)\s+/i, "")
    .replace(/\b(du|de|des|la|le|les|un|une|sur|donutsmp)\b/gi, " ")
    .trim();

  const terms = q.split(/\s+/).filter((t) => t.length >= 2);
  if (!terms.length) return [];

  const pool = [...enriched];
  const existingIds = new Set(pool.map((i) => i.id));
  const budget = Math.max(0, Number(document.getElementById("budget-input")?.value) || 0);

  EXTRA_CATALOG_ITEMS.forEach((extra) => {
    if (!existingIds.has(extra.id)) {
      const margin = extra.sellPrice - extra.buyPrice;
      const roi = (margin / extra.buyPrice) * 100;
      const maxQty = Math.floor(budget / extra.buyPrice);
      pool.push({
        ...extra,
        margin,
        roi,
        deltaPct: 0,
        maxQty,
        totalProfit: maxQty * margin,
        strategy: classifyStrategy(extra.buyPrice, extra.sellPrice, roi, extra.volume),
      });
    }
  });

  const enAliases = [];
  if (q.includes("sable")) enAliases.push("sand");
  if (q.includes("diamant")) enAliases.push("diamond");
  if (q.includes("elytre") || q.includes("élytre")) enAliases.push("elytra");
  if (q.includes("totem")) enAliases.push("totem");
  if (q.includes("netherite")) enAliases.push("netherite");
  if (q.includes("pomme")) enAliases.push("apple");
  if (q.includes("shulker")) enAliases.push("shulker");

  const searchTokens = [...new Set([...terms, ...enAliases])];

  return pool.filter((item) => {
    const fr = item.frName.toLowerCase();
    const id = item.id.toLowerCase();
    return searchTokens.some((tok) => fr.includes(tok) || id.includes(tok));
  });
}

function generateAiReply(userPrompt) {
  const profile = loadSavedProfile();
  const userName = profile?.name ? profile.name : "toi";
  const budget = Math.max(0, Number(document.getElementById("budget-input")?.value) || 0);
  const q = userPrompt.toLowerCase().trim();

  const sourceItems = rawMarketItems.length ? rawMarketItems : normalizeMarketPayload(FALLBACK_MARKET, false);
  const enriched = sourceItems.map((item) => {
    const maxQty = item.buyPrice > 0 ? Math.floor(budget / item.buyPrice) : 0;
    const totalProfit = maxQty * item.margin;
    return { ...item, maxQty, totalProfit };
  });

  if (q.includes("nom") || q.includes("qui suis-je") || q.includes("appelle")) {
    return profile?.name
      ? `Tu es connecté en tant que <strong>${escapeHtml(profile.name)}</strong> (${escapeHtml(profile.email \vert{}\vert{} "sans e-mail")}). Budget : <strong>${formatMoney(budget)}</strong>.`
      : `Aucun nom enregistré pour l'instant. Clique sur <strong>Connexion Google</strong> pour que je retienne ton nom.`;
  }

  if (q.includes("flux") || q.includes("mouvement") || q.includes("tendance")) {
    const list = recentMovers.length ? recentMovers : enriched.slice(0, 5);
    return `🌊 <strong>Flux du marché pour ${escapeHtml(userName)} :</strong><ul>` +
      list.map((m) => `<li><strong>${escapeHtml(m.frName)}</strong> — vente : <strong>${formatMoney(m.sellPrice)}</strong>${typeof m.deltaPct === "number" && Math.abs(m.deltaPct) >= 0.05 ? ` (${m.deltaPct >= 0 ? "▲ +" : "▼ "}${m.deltaPct.toFixed(1)}\%)` : ""}</li>`).join("") + `</ul>`; }  if (q.includes("roi")) { const topRoi = [...enriched].filter((i) => i.maxQty > 0).sort((a, b) => b.roi - a.roi).slice(0, 5); return `📈 <strong>Top 5 ROI (budget ${formatMoney(budget)}) :</strong><ul>` +
      topRoi.map((i) => `<li><strong>${escapeHtml(i.frName)}</strong> : <strong>+${i.roi.toFixed(1)}%</strong> (marge ${formatMoney(i.margin)}/u • max ${formatMoney(i.maxQty)} u → <strong>${formatMoney(i.totalProfit)}</strong>)</li>`).join("") + `</ul>`; }  if (q.includes("meilleur") \vert{}\vert{} q.includes("flip") \vert{}\vert{} q.includes("conseil") \vert{}\vert{} q.includes("quoi acheter")) { const best = enriched.filter((i) => i.maxQty > 0 && i.totalProfit > 0).sort((a, b) => b.totalProfit - a.totalProfit).slice(0, 5); if (!best.length) { return `Avec ${formatMoney(budget)}, aucun item listé n'a un prix d'achat inférieur ou égal à ton budget.`;
    }
    const top = best[0];
    return `⚡ <strong>Meilleure simulation pour ${escapeHtml(userName)} (budget${formatMoney(budget)}) :</strong><br>` +
      `<strong>${escapeHtml(top.frName)}</strong> : max <strong>${formatMoney(top.maxQty)}</strong> u à <strong>${formatMoney(top.buyPrice)}</strong>, revente à <strong>${formatMoney(top.sellPrice)}</strong> → profit théorique <strong>+${formatMoney(top.totalProfit)}</strong> (+${top.roi.toFixed(1)}%).` +
      `<ul>` +
      best.slice(1).map((i) => `<li><strong>${escapeHtml(i.frName)}</strong> : +${formatMoney(i.totalProfit)} (${formatMoney(i.maxQty)} u • ROI +${i.roi.toFixed(1)}%)</li>`).join("") +
      `</ul>`;
  }

  const matches = findMatchingItems(userPrompt, enriched);
  if (matches.length > 0) {
    return `🔎 <strong>Tous les items trouvés pour « ${escapeHtml(userPrompt)} » (${matches.length}) — budget${formatMoney(budget)} :</strong><ul>` +
      matches.slice(0, 12).map((i) => `<li><strong>${escapeHtml(i.frName)}</strong> (<code>${escapeHtml(i.id)}</code>) — Achat : <strong>${formatMoney(i.buyPrice)}</strong> \vert{} Vente : <strong>${formatMoney(i.sellPrice)}</strong> | Marge : <strong>${formatMoney(i.margin)}</strong> (+${i.roi.toFixed(1)}%) | Max : <strong>${formatMoney(i.maxQty)}</strong> u → <strong>${formatMoney(i.totalProfit)}</strong></li>`).join("") +
      `</ul>`;
  }

  return `Je n'ai pas trouvé d'item correspondant à « <strong>${escapeHtml(userPrompt)}</strong> ». Essaie avec le nom d'un item (ex : <em>sable</em>, <em>diamant</em>, <em>élytres</em>, <em>totem</em>) ou demande <em>« meilleur flip »</em>.`;
}

function appendChatTurn(userText, aiHtml) {
  const conv = getActiveConv();
  if (!conv) return;

  if (!Array.isArray(conv.messages)) conv.messages = [];
  if (!conv.messages.length) {
    conv.title = userText.slice(0, 28) + (userText.length > 28 ? "…" : "");
  }

  conv.messages.push({ role: "user", text: userText });
  conv.messages.push({ role: "ai", html: aiHtml });
  saveConversations();
  renderConversationsList();
  renderChatMessages();
}

function handleSendMessage(customPrompt) {
  const inputEl = document.getElementById("search-input");
  const text = (typeof customPrompt === "string" ? customPrompt : (inputEl?.value || "")).trim();
  if (!text) return;

  const replyHtml = generateAiReply(text);
  appendChatTurn(text, replyHtml);

  if (typeof customPrompt !== "string" && inputEl) {
    inputEl.value = "";
    renderDashboard();
  }
}

function renderDashboard() {
  const budget = Math.max(0, Number(document.getElementById("budget-input")?.value) || 0);
  const query = (document.getElementById("search-input")?.value || "").trim().toLowerCase();
  const tbody = document.getElementById("market-tbody");

  const subtitleEl = document.getElementById("budget-subtitle");
  if (subtitleEl) {
    subtitleEl.textContent = `Simulation sur le marché DonutSMP — Marges, ROI et profits théoriques calculés sur un budget de ${formatMoney(budget)}.`;
  }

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

  updateAdvisorPanel(enriched);

  const flips = rawMarketItems.filter((i) => i.strategy.label === "ORDER FLIP");
  const bestRoiItem = [...rawMarketItems].sort((a, b) => b.roi - a.roi)[0];
  const topProfitItem = enriched.filter((i) => i.totalProfit > 0)[0];

  const kpiTotal = document.getElementById("kpi-total");
  const kpiFlips = document.getElementById("kpi-flips");
  const kpiBestRoi = document.getElementById("kpi-best-roi");
  const kpiEstProfit = document.getElementById("kpi-est-profit");
  const visibleCount = document.getElementById("visible-count");

  if (kpiTotal) kpiTotal.textContent = String(rawMarketItems.length);
  if (kpiFlips) kpiFlips.textContent = String(flips.length);
  if (kpiBestRoi) kpiBestRoi.textContent = bestRoiItem ? `+${bestRoiItem.roi.toFixed(1)}\%` : "—"; if (kpiEstProfit) kpiEstProfit.textContent = topProfitItem ? formatMoney(topProfitItem.totalProfit) : "0";  const rows = enriched.slice(0, 100); if (visibleCount) visibleCount.textContent = `${rows.length} items`;
  if (!tbody) return;

  if (rows.length === 0) {
    tbody.innerHTML = `<tr><td colspan="9" class="empty-state">Aucun item ne correspond à tes filtres ou à ton budget.</td></tr>`;
    return;
  }

  tbody.innerHTML = rows
    .map((item) => {
      const { itemUrl, blockUrl } = getItemTextureUrls(item.id);
      const letter = escapeHtml(item.frName.charAt(0).toUpperCase());
      const fluxHtml =
        Math.abs(item.deltaPct) < 0.05
          ? `<span class="muted-sm">• 0.0%</span>`
          : `<span class="${item.deltaPct > 0 ? "green" : "red"}">${item.deltaPct > 0 ? "▲ +" : "▼ "}${item.deltaPct.toFixed(1)}%</span>`;

      return `
      <tr data-item-name="${escapeHtml(item.frName)}">
        <td>
          <div class="item-cell">
            <div class="mc-icon-wrap">
              <img
                class="mc-icon"
                src="${itemUrl}"
                alt="${escapeHtml(item.frName)}"
                loading="lazy"
                onerror="if(!this.dataset.triedBlock){this.dataset.triedBlock='1';this.src='${blockUrl}';}else{this.outerHTML='<span class=\\'mc-fallback\\'>${letter}</span>';}"
              />
            </div>
            <div>
              <span class="item-name">${escapeHtml(item.frName)}</span>
              <span class="item-id">${escapeHtml(item.id)}</span>
            </div>
          </div>
        </td>
        <td class="mono">${formatMoney(item.buyPrice)}</td>
        <td class="mono">${formatMoney(item.sellPrice)}</td>
        <td class="mono">${fluxHtml}</td>
        <td class="mono ${item.margin >= 0 ? "green" : ""}">${item.margin >= 0 ? "+" : ""}${formatMoney(item.margin)}</td>
        <td class="mono ${item.roi >= 0 ? "green" : ""}">${item.roi >= 0 ? "+" : ""}${item.roi.toFixed(1)}%</td>
        <td class="mono">${formatMoney(item.maxQty)}</td>
        <td class="mono ${item.totalProfit > 0 ? "green" : ""}"><strong>${formatMoney(item.totalProfit)}</strong></td>
        <td><span class="badge ${item.strategy.css}">${item.strategy.label}</span></td>
      </tr>
    `;
    })
    .join("");
}

async function fetchWithTimeout(url, ms = 1500) {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), ms);
  try {
    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(id);
    return res;
  } catch (e) {
    clearTimeout(id);
    throw e;
  }
}

async function syncMarketFlux(isTick = false) {
  const statusEl = document.getElementById("api-status");

  if (!rawMarketItems.length) {
    rawMarketItems = normalizeMarketPayload(FALLBACK_MARKET, false);
    if (statusEl) {
      statusEl.className = "status-badge online";
      statusEl.textContent = `● Flux prêt (${rawMarketItems.length} items)`; } renderDashboard(); }  try { const marketRes = await fetchWithTimeout(MARKET_API, 1500); if (!marketRes.ok) throw new Error(`HTTP ${marketRes.status}`);
    const marketData = await marketRes.json();
    const parsed = normalizeMarketPayload(marketData, false);
    if (parsed.length > 0) {
      isLiveApiConnected = true;
      rawMarketItems = parsed;
      if (statusEl) {
        statusEl.className = "status-badge online";
        statusEl.textContent = `● API Live (${rawMarketItems.length} items)`;
      }
      renderDashboard();
      return;
    }
  } catch {
    isLiveApiConnected = false;
  }

  rawMarketItems = normalizeMarketPayload(
    rawMarketItems.length ? rawMarketItems : FALLBACK_MARKET,
    isTick
  );
  if (statusEl) {
    statusEl.className = "status-badge online";
    statusEl.textContent = `● Flux actif (${rawMarketItems.length} items)`;
  }
  renderDashboard();

  if (!Object.keys(frDictionary).length) {
    fetchWithTimeout(FR_LANG_URL, 1500)
      .then((r) => (r.ok ? r.json() : null))
      .then((dict) => {
        if (dict) {
          frDictionary = dict;
          rawMarketItems = rawMarketItems.map((item) => ({
            ...item,
            frName: translateItemId(item.id, null),
          }));
          renderDashboard();
        }
      })
      .catch(() => {});
  }
}

setInterval(() => {
  const timerEl = document.getElementById("flux-timer");
  if (!timerEl) return;
  if (!fluxEnabled) {
    timerEl.textContent = "Flux auto en pause";
    return;
  }
  countdown -= 1;
  if (countdown <= 0) {
    countdown = 15;
    syncMarketFlux(true);
  } else {
    timerEl.textContent = `Scan suivant dans ${countdown}s`;
  }
}, 1000);

document.getElementById("flux-toggle-btn")?.addEventListener("click", (e) => {
  fluxEnabled = !fluxEnabled;
  e.target.classList.toggle("active", fluxEnabled);
  e.target.textContent = fluxEnabled ? "✦ Flux Live : ON" : "✦ Flux Live : PAUSE";
});

document.getElementById("toggle-sidebar-btn")?.addEventListener("click", () => {
  document.getElementById("sidebar")?.classList.toggle("collapsed");
});

document.getElementById("new-chat-btn")?.addEventListener("click", createNewDiscussion);

document.getElementById("conversations-list")?.addEventListener("click", (e) => {
  const delBtn = e.target.closest("[data-del-id]");
  if (delBtn) {
    e.stopPropagation();
    const delId = delBtn.dataset.delId;
    if (conversations.length > 1) {
      conversations = conversations.filter((c) => c.id !== delId);
      if (activeConvId === delId) activeConvId = conversations[0].id;
      saveConversations();
      renderConversationsList();
      renderChatMessages();
    }
    return;
  }
  const itemBtn = e.target.closest("[data-conv-id]");
  if (!itemBtn) return;
  activeConvId = itemBtn.dataset.convId;
  renderConversationsList();
  renderChatMessages();
});

document.getElementById("top-refresh-btn")?.addEventListener("click", () => syncMarketFlux(true));

document.getElementById("open-auth-btn")?.addEventListener("click", openAuthModal);
document.getElementById("google-connect-pill")?.addEventListener("click", openAuthModal);
document.getElementById("close-auth-btn")?.addEventListener("click", closeAuthModal);

document.getElementById("g-demo-fill-btn")?.addEventListener("click", () => {
  const emailInput = document.getElementById("auth-email-input");
  if (emailInput) emailInput.value = "noah.trouillet@gmail.com";
  setGoogleStep("name");
});

document.getElementById("g-next-btn")?.addEventListener("click", () => {
  const emailInput = document.getElementById("auth-email-input");
  const email = emailInput?.value.trim() || "";
  if (!email) {
    emailInput?.focus();
    return;
  }
  setGoogleStep("name");
});

document.getElementById("g-back-email-btn")?.addEventListener("click", () => {
  setGoogleStep("email");
});

document.getElementById("auth-form")?.addEventListener("submit", (e) => {
  e.preventDefault();
  const email = document.getElementById("auth-email-input")?.value.trim() || "";
  const nameInput = document.getElementById("auth-name-input");
  const name = nameInput?.value.trim() || "";
  if (!name) {
    nameInput?.focus();
    return;
  }
  saveProfile({ name, email, updatedAt: new Date().toISOString() });
  applyProfileToUI();
  renderDashboard();
  closeAuthModal();
  appendChatTurn(
    `Connexion Google : ${name}`, `Bonjour <strong>${escapeHtml(name)}</strong> ! Ton profil est enregistré. Je me base sur les prix affichés en format K / M / B.`
  );
  document.getElementById("search-input")?.focus();
});

document.getElementById("logout-btn")?.addEventListener("click", () => {
  saveProfile(null);
  const emailInput = document.getElementById("auth-email-input");
  const nameInput = document.getElementById("auth-name-input");
  if (emailInput) emailInput.value = "";
  if (nameInput) nameInput.value = "";
  applyProfileToUI();
  renderDashboard();
  setGoogleStep("email");
});

document.getElementById("budget-input")?.addEventListener("input", () => {
  document.querySelectorAll(".chip-btn").forEach((c) => c.classList.remove("active"));
  renderDashboard();
});

document.querySelectorAll(".chip-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".chip-btn").forEach((c) => c.classList.remove("active"));
    btn.classList.add("active");
    const budgetInput = document.getElementById("budget-input");
    if (budgetInput) budgetInput.value = btn.dataset.budget;
    renderDashboard();
  });
});

document.getElementById("strategy-filters")?.addEventListener("click", (e) => {
  const btn = e.target.closest(".nav-item");
  if (!btn) return;
  document.querySelectorAll(".nav-item").forEach((el) => el.classList.remove("active"));
  btn.classList.add("active");
  activeFilter = btn.dataset.filter;
  renderDashboard();
});

document.getElementById("chat-form")?.addEventListener("submit", (e) => {
  e.preventDefault();
  handleSendMessage();
});

document.getElementById("quick-prompts")?.addEventListener("click", (e) => {
  const chip = e.target.closest(".prompt-chip");
  if (!chip) return;
  handleSendMessage(chip.dataset.prompt);
});

document.getElementById("market-tbody")?.addEventListener("click", (e) => {
  const row = e.target.closest("tr[data-item-name]");
  if (!row) return;
  handleSendMessage(`Analyse ${row.dataset.itemName}`);
});

document.getElementById("search-input")?.addEventListener("input", renderDashboard);

document.getElementById("clear-search-btn")?.addEventListener("click", () => {
  const input = document.getElementById("search-input");
  if (input) {
    input.value = "";
    input.focus();
  }
  renderDashboard();
});

document.getElementById("cycle-sort-btn")?.addEventListener("click", (e) => {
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

// Rendu immédiat au démarrage
rawMarketItems = normalizeMarketPayload(FALLBACK_MARKET, false);
loadConversations();
renderConversationsList();
renderChatMessages();
applyProfileToUI();
renderDashboard();
syncMarketFlux(false);
