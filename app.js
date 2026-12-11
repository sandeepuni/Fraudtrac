/* FraudTrac — Real-Time Fraud Scoring & Stream Engine */

const TRANSACTIONS = [];
let activeFilter = "ALL";
let streamPaused = false;
let selectedTxId = null;
let txCounter = 4820;

const MERCHANTS = [
  { name: "Nordic Air", category: "Travel", amountRange: [23000, 92000] },
  { name: "GreenLeaf Market", category: "Retail", amountRange: [2000, 13500] },
  { name: "ByteVault Cloud", category: "Retail", amountRange: [4000, 35000] },
  { name: "Krono Electronics", category: "Electronics", amountRange: [54000, 240000] },
  { name: "BitBridge Exchange", category: "Crypto", amountRange: [100000, 480000] },
  { name: "Metro Transit", category: "Retail", amountRange: [1000, 5500] }
];

function scoreTransaction(tx) {
  let score = 4;
  const factors = [];

  // 1. Amount Deviation
  if (tx.amount >= 335000) {
    score += 28;
    factors.push({ name: "Severe Amount Spike (₹" + tx.amount.toLocaleString("en-IN") + ")", pts: 28, color: "#f43f5e" });
  } else if (tx.amount >= 125000) {
    score += 16;
    factors.push({ name: "Elevated Spend Amount (₹" + tx.amount.toLocaleString("en-IN") + ")", pts: 16, color: "#f59e0b" });
  } else {
    factors.push({ name: "Normal Spend Baseline", pts: 2, color: "#10b981" });
  }

  // 2. Geolocation Mismatch
  if (tx.geoMismatch) {
    score += 24;
    factors.push({ name: "Cross-Border IP/BIN Mismatch (" + tx.route + ")", pts: 24, color: "#f43f5e" });
  }

  // 3. Network & Device Trust
  if (tx.torProxy) {
    score += 14;
    factors.push({ name: "Tor Exit Node / Anonymizer Proxy", pts: 14, color: "#f43f5e" });
  }
  if (tx.newDevice) {
    score += 10;
    factors.push({ name: "Unrecognized Device Fingerprint", pts: 10, color: "#f59e0b" });
  }

  // 4. Velocity
  if (tx.velocity >= 5) {
    score += 20;
    factors.push({ name: "High Burst Velocity (" + tx.velocity + " tx / 10m)", pts: 20, color: "#f43f5e" });
  } else if (tx.velocity >= 3) {
    score += 10;
    factors.push({ name: "Moderate Velocity (" + tx.velocity + " tx / 10m)", pts: 10, color: "#f59e0b" });
  }

  // 5. Merchant Category
  if (tx.category === "Crypto") {
    score += 16;
    factors.push({ name: "High-Liquidation Category (Crypto/Wire)", pts: 16, color: "#f59e0b" });
  } else if (tx.category === "Electronics") {
    score += 8;
    factors.push({ name: "High-Resale Category (Electronics)", pts: 8, color: "#f59e0b" });
  }

  // 6. Odd-Hour Activity
  if (tx.nightHour) {
    score += 10;
    factors.push({ name: "Dormant Local Hour (01:00–05:00)", pts: 10, color: "#f59e0b" });
  }

  score = Math.min(100, Math.max(1, score));
  const tier = score >= 70 ? "HIGH" : score >= 35 ? "MEDIUM" : "LOW";
  const status = score >= 70 ? "FLAGGED" : score >= 35 ? "REVIEW" : "APPROVED";

  const highSignals = factors.filter((f) => f.pts >= 10).map((f) => f.name);
  const summary =
    tier === "HIGH"
      ? "Blocked automatically due to multiple high-risk anomalies: " + highSignals.join(", ") + "."
      : tier === "MEDIUM"
      ? "Routed for step-up verification due to moderate risk indicators: " + (highSignals.join(", ") || "elevated transaction profile") + "."
      : "Cleared automatically. Transaction matches historical account velocity, location, and device profile.";

  return { ...tx, score, tier, status, factors, summary };
}
function generateRandomTx(forceFraud = false) {
  txCounter += 1;
  const pick = forceFraud
    ? MERCHANTS[4]
    : MERCHANTS[Math.floor(Math.random() * MERCHANTS.length)];
  const isFraud = forceFraud || Math.random() < 0.22;

  const amount = isFraud
    ? Math.floor(200000 + Math.random() * 400000)
    : Math.floor(pick.amountRange[0] + Math.random() * (pick.amountRange[1] - pick.amountRange[0]));

  const geoMismatch = isFraud ? Math.random() < 0.85 : Math.random() < 0.06;

  // Originating from India is OK (not a mismatch); originating outside India is a mismatch
  const indiaOrigins = [
    "IN -> IN (OK)",
    "IN -> US (OK)",
    "IN -> UK (OK)",
    "IN -> SG (OK)",
    "IN -> AE (OK)"
  ];
  const nonIndiaOrigins = [
    "US -> IN (Mismatch)",
    "UK -> IN (Mismatch)",
    "SG -> IN (Mismatch)",
    "AE -> IN (Mismatch)",
    "RO -> US (Mismatch)"
  ];

  const route = geoMismatch
    ? nonIndiaOrigins[Math.floor(Math.random() * nonIndiaOrigins.length)]
    : indiaOrigins[Math.floor(Math.random() * indiaOrigins.length)];

  return scoreTransaction({
    id: "TXN-" + txCounter,
    merchant: pick.name,
    category: pick.category,
    amount,
    route,
    geoMismatch,
    newDevice: isFraud ? Math.random() < 0.8 : Math.random() < 0.12,
    torProxy: isFraud ? Math.random() < 0.65 : false,
    velocity: isFraud ? Math.floor(4 + Math.random() * 6) : Math.floor(1 + Math.random() * 2),
    nightHour: isFraud ? Math.random() < 0.55 : Math.random() < 0.08,
    time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" })
  });
}


function renderKPIs() {
  const total = TRANSACTIONS.length;
  const flagged = TRANSACTIONS.filter((t) => t.status === "FLAGGED");
  const saved = flagged.reduce((sum, t) => sum + t.amount, 0);
  const avg = total ? Math.round(TRANSACTIONS.reduce((s, t) => s + t.score, 0) / total) : 0;

  document.getElementById("kpiTotal").textContent = total;
  document.getElementById("kpiFlagged").textContent = flagged.length;
  document.getElementById("kpiSaved").textContent = "₹" + saved.toLocaleString("en-IN");
  document.getElementById("kpiAvg").textContent = avg + " / 100";
}

function badgeHTML(status) {
  if (status === "FLAGGED") return '<span class="badge badge-high">FLAGGED</span>';
  if (status === "REVIEW") return '<span class="badge badge-med">REVIEW</span>';
  return '<span class="badge badge-low">APPROVED</span>';
}

function renderTable() {
  const tbody = document.getElementById("txTableBody");
  const filtered = TRANSACTIONS.filter((tx) => {
    if (activeFilter === "HIGH") return tx.status === "FLAGGED";
    if (activeFilter === "MEDIUM") return tx.status === "REVIEW";
    if (activeFilter === "LOW") return tx.status === "APPROVED";
    return true;
  });

  tbody.innerHTML = filtered
    .map((tx) => {
      const scoreColor =
        tx.score >= 70 ? "var(--rose)" : tx.score >= 35 ? "var(--amber)" : "var(--emerald)";
      return `
        <tr class="${tx.status === "FLAGGED" ? "row-flagged" : ""}" data-id="${tx.id}">
          <td class="mono">
            <strong>${tx.id}</strong>
            <div style="font-size:0.72rem;color:var(--text-muted);">${tx.time}</div>
          </td>
          <td>
            <strong>${tx.merchant}</strong>
            <div style="font-size:0.74rem;color:var(--text-secondary);">${tx.category}</div>
          </td>
          <td class="mono"><strong>₹${tx.amount.toLocaleString("en-IN")}</strong></td>
          <td class="mono" style="font-size:0.78rem;">${tx.route}</td>
          <td class="mono"><strong style="color:${scoreColor};">${tx.score}</strong> / 100</td>
          <td>${badgeHTML(tx.status)}</td>
          <td>
            <button class="btn btn-sm" data-inspect="${tx.id}">Inspect</button>
          </td>
        </tr>
      `;
    })
    .join("");
}

function openDrawer(txId) {
  const tx = TRANSACTIONS.find((t) => t.id === txId);
  if (!tx) return;
  selectedTxId = txId;

  document.getElementById("drawerTxId").textContent = tx.id + " • " + tx.time;
  document.getElementById("drawerMeta").textContent =
    tx.merchant + " (" + tx.category + ") • ₹" + tx.amount.toLocaleString("en-IN");
  document.getElementById("drawerScore").textContent = tx.score + " / 100";
  document.getElementById("drawerBadge").innerHTML = badgeHTML(tx.status);
  document.getElementById("drawerSummary").textContent = tx.summary;

  document.getElementById("drawerFactors").innerHTML = tx.factors
    .map((f) => {
      const pct = Math.min(100, Math.round((f.pts / 30) * 100));
      return `
        <div class="factor-item">
          <div class="factor-top">
            <span>${f.name}</span>
            <span class="mono" style="color:${f.color};">+${f.pts} pts</span>
          </div>
          <div class="bar-track">
            <div class="bar-fill" style="width:${pct}%;background:${f.color};"></div>
          </div>
        </div>
      `;
    })
    .join("");

  document.getElementById("drawerBackdrop").classList.add("open");
}

function closeDrawer() {
  document.getElementById("drawerBackdrop").classList.remove("open");
  selectedTxId = null;
}

function pushTransaction(tx) {
  TRANSACTIONS.unshift(tx);
  if (TRANSACTIONS.length > 60) TRANSACTIONS.pop();
  renderKPIs();
  renderTable();
}

// Event Wiring
document.querySelectorAll(".filter-tab").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".filter-tab").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    activeFilter = btn.dataset.filter;
    renderTable();
  });
});

document.getElementById("btnToggleStream").addEventListener("click", (e) => {
  streamPaused = !streamPaused;
  e.target.textContent = streamPaused ? "Resume Stream" : "Pause Stream";
  document.getElementById("streamStatusText").textContent = streamPaused
    ? "Stream Paused"
    : "Live Stream Active";
});

document.getElementById("btnFraudBurst").addEventListener("click", () => {
  for (let i = 0; i < 4; i++) {
    pushTransaction(generateRandomTx(true));
  }
});

document.getElementById("btnClear").addEventListener("click", () => {
  TRANSACTIONS.length = 0;
  renderKPIs();
  renderTable();
});

document.getElementById("presetNormal").addEventListener("click", () => {
  document.getElementById("simMerchant").value = "Apex Cloud Services";
  document.getElementById("simAmount").value = 12000;
  document.getElementById("simCategory").value = "Retail";
  document.getElementById("simRoute").value = "US -> US (Match)";
  document.getElementById("simVelocity").value = 1;
  document.getElementById("simNewDevice").checked = false;
  document.getElementById("simTorProxy").checked = false;
  document.getElementById("simNightHour").checked = false;
});

document.getElementById("presetFraud").addEventListener("click", () => {
  document.getElementById("simMerchant").value = "BitBridge Instant Wire";
  document.getElementById("simAmount").value = 450000;
  document.getElementById("simCategory").value = "Crypto";
  document.getElementById("simRoute").value = "RO -> US (Mismatch)";
  document.getElementById("simVelocity").value = 7;
  document.getElementById("simNewDevice").checked = true;
  document.getElementById("simTorProxy").checked = true;
  document.getElementById("simNightHour").checked = true;
});

document.getElementById("simForm").addEventListener("submit", (e) => {
  e.preventDefault();
  txCounter += 1;
  const route = document.getElementById("simRoute").value;
  const tx = scoreTransaction({
    id: "TXN-" + txCounter,
    merchant: document.getElementById("simMerchant").value.trim() || "Custom Merchant",
    category: document.getElementById("simCategory").value,
    amount: parseFloat(document.getElementById("simAmount").value) || 50,
    route,
    geoMismatch: route.includes("Mismatch"),
    newDevice: document.getElementById("simNewDevice").checked,
    torProxy: document.getElementById("simTorProxy").checked,
    velocity: parseInt(document.getElementById("simVelocity").value, 10) || 1,
    nightHour: document.getElementById("simNightHour").checked,
    time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" })
  });
  pushTransaction(tx);
  openDrawer(tx.id);
});

document.getElementById("txTableBody").addEventListener("click", (e) => {
  const row = e.target.closest("tr[data-id]");
  if (row) openDrawer(row.dataset.id);
});

document.getElementById("btnCloseDrawer").addEventListener("click", closeDrawer);
document.getElementById("drawerBackdrop").addEventListener("click", (e) => {
  if (e.target.id === "drawerBackdrop") closeDrawer();
});

document.getElementById("btnOverrideApprove").addEventListener("click", () => {
  const tx = TRANSACTIONS.find((t) => t.id === selectedTxId);
  if (!tx) return;
  tx.status = "APPROVED";
  tx.tier = "LOW";
  tx.summary = "Manually approved by analyst override.";
  renderKPIs();
  renderTable();
  openDrawer(tx.id);
});

document.getElementById("btnOverrideFlag").addEventListener("click", () => {
  const tx = TRANSACTIONS.find((t) => t.id === selectedTxId);
  if (!tx) return;
  tx.status = "FLAGGED";
  tx.tier = "HIGH";
  tx.summary = "Manually flagged and blocked by analyst override.";
  renderKPIs();
  renderTable();
  openDrawer(tx.id);
});

// Seed initial transactions and start real-time feed
for (let i = 0; i < 6; i++) {
  pushTransaction(generateRandomTx(i === 2));
}

setInterval(() => {
  if (!streamPaused) {
    pushTransaction(generateRandomTx(false));
  }
}, 2600);

