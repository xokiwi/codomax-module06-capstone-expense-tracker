(() => {
  "use strict";

  const STORAGE_TX_KEY = "expenseflow_transactions_v1";
  const STORAGE_BUDGET_KEY = "expenseflow_budgets_v1";
  const STORAGE_THEME_KEY = "expenseflow_theme_v1";

  const EXPENSE_CATEGORIES = [
    "Food & Dining",
    "Housing & Bills",
    "Transport",
    "Education",
    "Shopping",
    "Health",
    "Entertainment",
    "Other",
  ];
  const INCOME_CATEGORIES = ["Stipend", "Salary", "Freelance", "Scholarship", "Investments", "Other"];
  const CHART_COLORS = ["#2563eb", "#7c3aed", "#0d9488", "#f59e0b", "#ef4444", "#ec4899", "#6366f1", "#64748b"];

  const DEMO_TRANSACTIONS = [
    { id: 1, title: "Codomax Internship Stipend", amount: 18000, tx_type: "income", category: "Stipend", tx_date: "2026-12-01", notes: "Monthly stipend" },
    { id: 2, title: "Freelance Python Script", amount: 6500, tx_type: "income", category: "Freelance", tx_date: "2026-12-05", notes: "Data automation client" },
    { id: 3, title: "Hostel & Utilities", amount: 6800, tx_type: "expense", category: "Housing & Bills", tx_date: "2026-12-02", notes: "Rent + electricity" },
    { id: 4, title: "Groceries & Meals", amount: 3400, tx_type: "expense", category: "Food & Dining", tx_date: "2026-12-10", notes: "Weekly meals" },
    { id: 5, title: "Cloud & System Design Books", amount: 1850, tx_type: "expense", category: "Education", tx_date: "2026-12-07", notes: "Study prep" },
    { id: 6, title: "Metro & Cab Commute", amount: 1250, tx_type: "expense", category: "Transport", tx_date: "2026-12-14", notes: "Campus travel" },
    { id: 7, title: "Gym & Supplements", amount: 1100, tx_type: "expense", category: "Health", tx_date: "2026-12-16", notes: "Monthly pass" },
    { id: 8, title: "Streaming & Movies", amount: 649, tx_type: "expense", category: "Entertainment", tx_date: "2026-12-19", notes: "Weekend break" },
    { id: 9, title: "Mechanical Keycaps", amount: 2299, tx_type: "expense", category: "Shopping", tx_date: "2026-12-22", notes: "Desk upgrade" },
    { id: 10, title: "November Stipend", amount: 18000, tx_type: "income", category: "Stipend", tx_date: "2026-11-01", notes: "Monthly stipend" },
    { id: 11, title: "November Rent & Food", amount: 10200, tx_type: "expense", category: "Housing & Bills", tx_date: "2026-11-04", notes: "Combined" },
    { id: 12, title: "October Stipend", amount: 16000, tx_type: "income", category: "Stipend", tx_date: "2026-10-01", notes: "Monthly stipend" },
    { id: 13, title: "October Expenses", amount: 9400, tx_type: "expense", category: "Food & Dining", tx_date: "2026-10-12", notes: "Dining + bills" },
  ];

  const DEMO_BUDGETS = {
    "Housing & Bills": 7500,
    "Food & Dining": 4500,
    Education: 3000,
    Transport: 2000,
    Shopping: 2000,
    Health: 1500,
    Entertainment: 1000,
  };

  let apiOnline = false;
  let transactions = [];
  let budgets = {};

  const $ = (id) => document.getElementById(id);
  const inr = (n) => "₹" + Number(n || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  function showToast(msg) {
    const el = $("toast");
    el.textContent = msg;
    el.classList.remove("hidden");
    clearTimeout(showToast._timer);
    showToast._timer = setTimeout(() => el.classList.add("hidden"), 2500);
  }

  function loadLocal() {
    try {
      const savedTx = JSON.parse(localStorage.getItem(STORAGE_TX_KEY) || "null");
      const savedBudgets = JSON.parse(localStorage.getItem(STORAGE_BUDGET_KEY) || "null");
      transactions = Array.isArray(savedTx) ? savedTx : structuredClone(DEMO_TRANSACTIONS);
      budgets = savedBudgets && typeof savedBudgets === "object" ? savedBudgets : { ...DEMO_BUDGETS };
    } catch {
      transactions = structuredClone(DEMO_TRANSACTIONS);
      budgets = { ...DEMO_BUDGETS };
    }
  }

  function persistLocal() {
    localStorage.setItem(STORAGE_TX_KEY, JSON.stringify(transactions));
    localStorage.setItem(STORAGE_BUDGET_KEY, JSON.stringify(budgets));
  }

  async function detectBackend() {
    try {
      const res = await fetch("/api/health", { cache: "no-store" });
      if (!res.ok) return false;
      const json = await res.json();
      return json && json.status === "ok";
    } catch {
      return false;
    }
  }

  async function refreshFromBackend() {
    const [txRes, sumRes] = await Promise.all([fetch("/api/transactions"), fetch("/api/summary")]);
    const txJson = await txRes.json();
    const sumJson = await sumRes.json();
    transactions = txJson.items || [];
    budgets = {};
    (sumJson.budgets || []).forEach((b) => {
      budgets[b.category] = b.monthly_limit;
    });
  }

  function getFiltered() {
    const q = $("searchInput").value.trim().toLowerCase();
    const month = $("monthFilter").value;
    const type = $("typeFilter").value;
    const category = $("categoryFilter").value;
    return transactions
      .filter((t) => {
        if (month && !String(t.tx_date).startsWith(month)) return false;
        if (type && t.tx_type !== type) return false;
        if (category && t.category !== category) return false;
        if (q && !`${t.title} ${t.category} ${t.notes || ""}`.toLowerCase().includes(q)) return false;
        return true;
      })
      .sort((a, b) => (b.tx_date || "").localeCompare(a.tx_date || "") || (b.id || 0) - (a.id || 0));
  }

  function populateFilterDropdowns() {
    const months = [...new Set(transactions.map((t) => String(t.tx_date).slice(0, 7)))].sort().reverse();
    const currentMonth = $("monthFilter").value;
    $("monthFilter").innerHTML = `<option value="">All Months</option>` + months.map((m) => `<option value="${m}">${m}</option>`).join("");
    if (months.includes(currentMonth)) $("monthFilter").value = currentMonth;

    const cats = [...new Set([...EXPENSE_CATEGORIES, ...INCOME_CATEGORIES, ...transactions.map((t) => t.category)])];
    const currentCat = $("categoryFilter").value;
    $("categoryFilter").innerHTML = `<option value="">All Categories</option>` + cats.map((c) => `<option value="${c}">${c}</option>`).join("");
    if (cats.includes(currentCat)) $("categoryFilter").value = currentCat;

    $("budgetCategory").innerHTML = EXPENSE_CATEGORIES.map((c) => `<option value="${c}">${c}</option>`).join("");
  }

  function populateTxCategories(txType, selected) {
    const list = txType === "income" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
    $("txCategory").innerHTML = list.map((c) => `<option value="${c}">${c}</option>`).join("");
    if (selected && list.includes(selected)) $("txCategory").value = selected;
  }

  function renderDonut(byCategory) {
    const entries = Object.entries(byCategory).sort((a, b) => b[1] - a[1]);
    const total = entries.reduce((s, [, v]) => s + v, 0);
    if (total <= 0) {
      $("donutChart").innerHTML = `<svg width="160" height="160" viewBox="0 0 42 42"><circle cx="21" cy="21" r="15.915" fill="transparent" stroke="var(--border)" stroke-width="6"></circle><text x="21" y="22.5" text-anchor="middle" font-size="4.5" fill="var(--muted)">No spend</text></svg>`;
      $("donutLegend").innerHTML = `<li class="muted">Add an expense to see category breakdown.</li>`;
      return;
    }

    let offset = 25;
    const circles = entries
      .map(([cat, val], idx) => {
        const pct = (val / total) * 100;
        const color = CHART_COLORS[idx % CHART_COLORS.length];
        const seg = `<circle cx="21" cy="21" r="15.915" fill="transparent" stroke="${color}" stroke-width="6.2" stroke-dasharray="${pct} ${100 - pct}" stroke-dashoffset="${offset}"><title>${cat}: ${inr(val)}</title></circle>`;
        offset -= pct;
        return seg;
      })
      .join("");

    $("donutChart").innerHTML = `<svg width="164" height="164" viewBox="0 0 42 42">${circles}<text x="21" y="20.5" text-anchor="middle" font-size="3.2" fill="var(--muted)">EXPENSES</text><text x="21" y="24.5" text-anchor="middle" font-size="3.8" font-weight="700" fill="var(--text)">₹${Math.round(total).toLocaleString("en-IN")}</text></svg>`;
    $("donutLegend").innerHTML = entries
      .map(([cat, val], idx) => {
        const pct = ((val / total) * 100).toFixed(1);
        const color = CHART_COLORS[idx % CHART_COLORS.length];
        return `<li class="legend-item"><span class="legend-left"><span class="dot" style="background:${color}"></span>${cat}</span><strong>${pct}% · ₹${Math.round(val).toLocaleString("en-IN")}</strong></li>`;
      })
      .join("");
  }

  function renderMonthlyBars() {
    const map = {};
    transactions.forEach((t) => {
      const m = String(t.tx_date).slice(0, 7);
      if (!map[m]) map[m] = { income: 0, expense: 0 };
      map[m][t.tx_type] += Number(t.amount);
    });
    const months = Object.keys(map).sort().slice(-6);
    if (!months.length) {
      $("barChart").innerHTML = `<p class="muted">No cashflow data yet.</p>`;
      return;
    }
    const maxVal = Math.max(1, ...months.flatMap((m) => [map[m].income, map[m].expense]));
    $("barChart").innerHTML = months
      .map((m) => {
        const incH = Math.max(4, (map[m].income / maxVal) * 140);
        const expH = Math.max(4, (map[m].expense / maxVal) * 140);
        return `<div class="bar-group">
          <div class="bars-pair">
            <div class="bar bar-inc" style="height:${incH}px" title="${m} Income: ${inr(map[m].income)}"></div>
            <div class="bar bar-exp" style="height:${expH}px" title="${m} Expense: ${inr(map[m].expense)}"></div>
          </div>
          <span class="bar-label">${m.slice(2)}</span>
        </div>`;
      })
      .join("");
  }

  function renderBudgets(byCategory) {
    const entries = Object.entries(budgets);
    let exceededCount = 0;
    if (!entries.length) {
      $("budgetList").innerHTML = `<p class="muted">No budgets configured. Click "Set Limit".</p>`;
      $("kpiBudgetAlerts").textContent = "No budgets set";
      return;
    }
    $("budgetList").innerHTML = entries
      .map(([cat, limit]) => {
        const spent = byCategory[cat] || 0;
        const pct = limit > 0 ? Math.round((spent / limit) * 100) : 0;
        const cls = pct > 100 ? "over" : pct >= 80 ? "warn" : "";
        if (pct > 100) exceededCount += 1;
        return `<div class="budget-item">
          <div class="budget-top">
            <span><strong>${cat}</strong> ${pct > 100 ? '<span class="over-pill">OVER</span>' : ""}</span>
            <span class="muted">₹${Math.round(spent).toLocaleString("en-IN")} / ₹${Math.round(limit).toLocaleString("en-IN")}</span>
          </div>
          <div class="progress-track"><div class="progress-fill ${cls}" style="width:${Math.min(100, pct)}%"></div></div>
        </div>`;
      })
      .join("");
    $("kpiBudgetAlerts").textContent =
      exceededCount > 0 ? `${exceededCount} budget(s) exceeded` : "All budgets healthy";
  }

  function render() {
    populateFilterDropdowns();
    const filtered = getFiltered();

    const income = filtered.filter((t) => t.tx_type === "income").reduce((s, t) => s + Number(t.amount), 0);
    const expense = filtered.filter((t) => t.tx_type === "expense").reduce((s, t) => s + Number(t.amount), 0);
    const balance = income - expense;
    const savingsRate = income > 0 ? ((income - expense) / income) * 100 : 0;

    $("kpiBalance").textContent = inr(balance);
    $("kpiIncome").textContent = inr(income);
    $("kpiExpense").textContent = inr(expense);
    $("kpiSavings").textContent = `${savingsRate.toFixed(1)}%`;
    $("kpiCount").textContent = `${filtered.length} transaction${filtered.length === 1 ? "" : "s"}`;
    $("tableCount").textContent = `Showing ${filtered.length} item${filtered.length === 1 ? "" : "s"}`;

    const byCategory = {};
    filtered.forEach((t) => {
      if (t.tx_type === "expense") byCategory[t.category] = (byCategory[t.category] || 0) + Number(t.amount);
    });

    renderDonut(byCategory);
    renderMonthlyBars();
    renderBudgets(byCategory);

    if (!filtered.length) {
      $("txTableBody").innerHTML = `<tr><td colspan="6" class="muted" style="text-align:center;padding:22px;">No matching transactions found.</td></tr>`;
      return;
    }

    $("txTableBody").innerHTML = filtered
      .map(
        (t) => `<tr>
          <td>${t.tx_date}</td>
          <td><strong>${escapeHtml(t.title)}</strong>${t.notes ? `<div class="muted">${escapeHtml(t.notes)}</div>` : ""}</td>
          <td>${escapeHtml(t.category)}</td>
          <td><span class="type-pill pill-${t.tx_type}">${t.tx_type}</span></td>
          <td class="num ${t.tx_type === "income" ? "amt-income" : "amt-expense"}">${t.tx_type === "income" ? "+" : "-"}${inr(t.amount)}</td>
          <td class="actions-col">
            <button class="row-btn" data-edit="${t.id}" type="button">Edit</button>
            <button class="row-btn del" data-del="${t.id}" type="button">Del</button>
          </td>
        </tr>`
      )
      .join("");
  }

  function escapeHtml(text) {
    return String(text || "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }

  function openModal(id) {
    $(id).classList.remove("hidden");
  }
  function closeModal(id) {
    $(id).classList.add("hidden");
  }

  function openNewTx() {
    $("txModalTitle").textContent = "Add Transaction";
    $("txId").value = "";
    $("txType").value = "expense";
    $("txDate").value = new Date().toISOString().slice(0, 10);
    $("txTitle").value = "";
    $("txAmount").value = "";
    $("txNotes").value = "";
    populateTxCategories("expense");
    openModal("txModal");
  }

  function openEditTx(id) {
    const item = transactions.find((t) => Number(t.id) === Number(id));
    if (!item) return;
    $("txModalTitle").textContent = "Edit Transaction";
    $("txId").value = item.id;
    $("txType").value = item.tx_type;
    $("txDate").value = item.tx_date;
    $("txTitle").value = item.title;
    $("txAmount").value = item.amount;
    $("txNotes").value = item.notes || "";
    populateTxCategories(item.tx_type, item.category);
    openModal("txModal");
  }

  async function saveTransaction(e) {
    e.preventDefault();
    const id = $("txId").value;
    const payload = {
      tx_type: $("txType").value,
      tx_date: $("txDate").value,
      title: $("txTitle").value.trim(),
      amount: parseFloat($("txAmount").value),
      category: $("txCategory").value,
      notes: $("txNotes").value.trim(),
    };

    if (apiOnline) {
      const url = id ? `/api/transactions/${id}` : "/api/transactions";
      const method = id ? "PUT" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        showToast(err.error || "Failed to save transaction.");
        return;
      }
      await refreshFromBackend();
    } else {
      if (id) {
        const idx = transactions.findIndex((t) => Number(t.id) === Number(id));
        if (idx >= 0) transactions[idx] = { ...transactions[idx], ...payload };
      } else {
        const nextId = transactions.reduce((m, t) => Math.max(m, Number(t.id) || 0), 0) + 1;
        transactions.unshift({ id: nextId, ...payload });
      }
      persistLocal();
    }
    closeModal("txModal");
    render();
    showToast(id ? "Transaction updated" : "Transaction added");
  }

  async function deleteTx(id) {
    if (apiOnline) {
      const res = await fetch(`/api/transactions/${id}`, { method: "DELETE" });
      if (!res.ok) return showToast("Failed to delete transaction.");
      await refreshFromBackend();
    } else {
      transactions = transactions.filter((t) => Number(t.id) !== Number(id));
      persistLocal();
    }
    render();
    showToast("Transaction deleted");
  }

  async function saveBudget(e) {
    e.preventDefault();
    const category = $("budgetCategory").value;
    const monthly_limit = parseFloat($("budgetLimit").value);
    if (apiOnline) {
      const res = await fetch("/api/budgets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ category, monthly_limit }),
      });
      if (!res.ok) return showToast("Failed to update budget.");
      await refreshFromBackend();
    } else {
      budgets[category] = monthly_limit;
      persistLocal();
    }
    closeModal("budgetModal");
    render();
    showToast(`Budget updated for ${category}`);
  }

  function exportCsv() {
    if (apiOnline) {
      const month = $("monthFilter").value;
      window.location.href = `/api/export/csv${month ? `?month=${encodeURIComponent(month)}` : ""}`;
      return;
    }
    const rows = getFiltered();
    const header = ["id", "tx_date", "title", "tx_type", "category", "amount", "notes"];
    const csvLines = [
      header.join(","),
      ...rows.map((r) => header.map((k) => `"${String(r[k] ?? "").replace(/"/g, '""')}"`).join(",")),
    ];
    const blob = new Blob([csvLines.join("\n")], { type: "text/csv;charset=utf-8;" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "expenseflow_export.csv";
    a.click();
    URL.revokeObjectURL(a.href);
    showToast("CSV exported");
  }

  function applyTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    $("themeToggle").textContent = theme === "dark" ? "☀️ Light" : "🌙 Dark";
    localStorage.setItem(STORAGE_THEME_KEY, theme);
  }

  async function init() {
    applyTheme(localStorage.getItem(STORAGE_THEME_KEY) || "light");
    apiOnline = await detectBackend();
    if (apiOnline) {
      $("modeBadge").textContent = "Flask API + SQLite";
      $("modeBadge").className = "badge badge-api";
      await refreshFromBackend();
    } else {
      $("modeBadge").textContent = "Live Static Demo";
      $("modeBadge").className = "badge badge-live";
      loadLocal();
    }
    render();

    $("themeToggle").addEventListener("click", () => {
      applyTheme(document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark");
    });
    $("addTxBtn").addEventListener("click", openNewTx);
    $("editBudgetBtn").addEventListener("click", () => {
      const cat = $("budgetCategory").value || EXPENSE_CATEGORIES[0];
      $("budgetLimit").value = budgets[cat] || 2000;
      openModal("budgetModal");
    });
    $("budgetCategory").addEventListener("change", () => {
      $("budgetLimit").value = budgets[$("budgetCategory").value] || 2000;
    });
    $("txType").addEventListener("change", () => populateTxCategories($("txType").value));
    $("txForm").addEventListener("submit", saveTransaction);
    $("budgetForm").addEventListener("submit", saveBudget);
    $("exportBtn").addEventListener("click", exportCsv);
    $("resetDemoBtn").addEventListener("click", () => {
      if (apiOnline) {
        showToast("Reset demo is available in static mode.");
        return;
      }
      transactions = structuredClone(DEMO_TRANSACTIONS);
      budgets = { ...DEMO_BUDGETS };
      persistLocal();
      render();
      showToast("Demo data restored");
    });

    ["searchInput", "monthFilter", "typeFilter", "categoryFilter"].forEach((id) => {
      $(id).addEventListener("input", render);
      $(id).addEventListener("change", render);
    });

    document.addEventListener("click", (e) => {
      const closeId = e.target.getAttribute("data-close");
      if (closeId) closeModal(closeId);
      const editId = e.target.getAttribute("data-edit");
      if (editId) openEditTx(editId);
      const delId = e.target.getAttribute("data-del");
      if (delId) deleteTx(delId);
    });
  }

  init();
})();
