const STORAGE_KEYS = {
  incomes: "rozusdt_incomes_v2",
  expenses: "rozusdt_expenses_v2",
  goals: "rozusdt_goals_v2",
  reminder: "rozusdt_reminder_v2",
  theme: "rozusdt_theme_v2",
  currency: "rozusdt_currency_v2",
  meta: "rozusdt_meta_v2",
};

const FALLBACK_CURRENCIES = {
  USD: "US Dollar",
  INR: "Indian Rupee",
  EUR: "Euro",
  GBP: "British Pound",
  AED: "UAE Dirham",
  AUD: "Australian Dollar",
  CAD: "Canadian Dollar",
  JPY: "Japanese Yen",
};

const PERIODS = ["today", "week", "month", "all"];

const elements = {
  displayCurrency: document.getElementById("displayCurrency"),
  themeToggle: document.getElementById("themeToggle"),
  installBtn: document.getElementById("installBtn"),
  incomeForm: document.getElementById("incomeForm"),
  incomeDate: document.getElementById("incomeDate"),
  incomeAmount: document.getElementById("incomeAmount"),
  incomeNote: document.getElementById("incomeNote"),
  expenseForm: document.getElementById("expenseForm"),
  expenseDate: document.getElementById("expenseDate"),
  expenseAmount: document.getElementById("expenseAmount"),
  expenseCategory: document.getElementById("expenseCategory"),
  expenseNote: document.getElementById("expenseNote"),
  selectedCurrencyLabel: document.getElementById("selectedCurrencyLabel"),
  selectedRate: document.getElementById("selectedRate"),
  inrRate: document.getElementById("inrRate"),
  usdRate: document.getElementById("usdRate"),
  rateStatus: document.getElementById("rateStatus"),
  reminderForm: document.getElementById("reminderForm"),
  reminderTime: document.getElementById("reminderTime"),
  reminderEnabled: document.getElementById("reminderEnabled"),
  reminderStatus: document.getElementById("reminderStatus"),
  goalsForm: document.getElementById("goalsForm"),
  goalDaily: document.getElementById("goalDaily"),
  goalWeekly: document.getElementById("goalWeekly"),
  goalMonthly: document.getElementById("goalMonthly"),
  goalDailyBar: document.getElementById("goalDailyBar"),
  goalWeeklyBar: document.getElementById("goalWeeklyBar"),
  goalMonthlyBar: document.getElementById("goalMonthlyBar"),
  goalDailyText: document.getElementById("goalDailyText"),
  goalWeeklyText: document.getElementById("goalWeeklyText"),
  goalMonthlyText: document.getElementById("goalMonthlyText"),
  weekCompareValue: document.getElementById("weekCompareValue"),
  weekCompareMeta: document.getElementById("weekCompareMeta"),
  monthCompareValue: document.getElementById("monthCompareValue"),
  monthCompareMeta: document.getElementById("monthCompareMeta"),
  bestDayValue: document.getElementById("bestDayValue"),
  bestDayMeta: document.getElementById("bestDayMeta"),
  avgNetValue: document.getElementById("avgNetValue"),
  avgNetMeta: document.getElementById("avgNetMeta"),
  chartGranularity: document.getElementById("chartGranularity"),
  trendChart: document.getElementById("trendChart"),
  comparisonChart: document.getElementById("comparisonChart"),
  chartStatus: document.getElementById("chartStatus"),
  heatmapPrev: document.getElementById("heatmapPrev"),
  heatmapNext: document.getElementById("heatmapNext"),
  heatmapMonthLabel: document.getElementById("heatmapMonthLabel"),
  heatmapGrid: document.getElementById("heatmapGrid"),
  exportCsvBtn: document.getElementById("exportCsvBtn"),
  importCsvBtn: document.getElementById("importCsvBtn"),
  importFile: document.getElementById("importFile"),
  importMode: document.getElementById("importMode"),
  clearAllDataBtn: document.getElementById("clearAllDataBtn"),
  toolsStatus: document.getElementById("toolsStatus"),
  formMessage: document.getElementById("formMessage"),
  transactionsList: document.getElementById("transactionsList"),
  transactionCount: document.getElementById("transactionCount"),
  filterType: document.getElementById("filterType"),
  filterRange: document.getElementById("filterRange"),
  filterFrom: document.getElementById("filterFrom"),
  filterTo: document.getElementById("filterTo"),
  filterQuery: document.getElementById("filterQuery"),
  transactionTemplate: document.getElementById("transactionTemplate"),
  editDialog: document.getElementById("editDialog"),
  editForm: document.getElementById("editForm"),
  editId: document.getElementById("editId"),
  editType: document.getElementById("editType"),
  editDate: document.getElementById("editDate"),
  editAmount: document.getElementById("editAmount"),
  editCategory: document.getElementById("editCategory"),
  editNote: document.getElementById("editNote"),
  editCancel: document.getElementById("editCancel"),
};

const state = {
  incomes: loadTransactions(STORAGE_KEYS.incomes),
  expenses: loadTransactions(STORAGE_KEYS.expenses),
  goals: loadObject(STORAGE_KEYS.goals, { daily: 0, weekly: 0, monthly: 0 }),
  reminder: loadObject(STORAGE_KEYS.reminder, { enabled: false, time: "20:00", lastShownDate: "" }),
  meta: loadObject(STORAGE_KEYS.meta, { lastLocalUpdate: "" }),
  selectedCurrency: localStorage.getItem(STORAGE_KEYS.currency) || "INR",
  rates: {
    usdtUsd: null,
    usdtInr: null,
    usdRates: { USD: 1 },
  },
  filter: {
    type: "all",
    range: "thisMonth",
    from: "",
    to: "",
    query: "",
  },
  heatmapMonth: firstDayOfMonth(new Date()),
  chartGranularity: "daily",
  charts: {
    trend: null,
    comparison: null,
  },
  timers: {
    rates: null,
    reminder: null,
  },
  deferredInstallPrompt: null,
};

init();

async function init() {
  initializeDefaults();
  wireEvents();
  await populateCurrencies();

  if (!hasCurrency(state.selectedCurrency)) {
    state.selectedCurrency = "INR";
  }
  elements.displayCurrency.value = state.selectedCurrency;
  elements.chartGranularity.value = state.chartGranularity;

  renderAll();
  await refreshRates();

  state.timers.rates = window.setInterval(refreshRates, 60_000);
  state.timers.reminder = window.setInterval(checkReminderDue, 30_000);

  registerServiceWorker();
  setupInstallPrompt();

  checkReminderDue();
}

function initializeDefaults() {
  const today = toDateInputValue(new Date());
  elements.incomeDate.value = today;
  elements.expenseDate.value = today;

  applyTheme(localStorage.getItem(STORAGE_KEYS.theme) || getPreferredTheme());

  elements.reminderTime.value = state.reminder.time || "20:00";
  elements.reminderEnabled.checked = Boolean(state.reminder.enabled);
  updateReminderStatus();

  elements.goalDaily.value = Number(state.goals.daily || 0) || "";
  elements.goalWeekly.value = Number(state.goals.weekly || 0) || "";
  elements.goalMonthly.value = Number(state.goals.monthly || 0) || "";
}

function wireEvents() {
  elements.themeToggle.addEventListener("click", () => {
    const nextTheme = document.body.dataset.theme === "dark" ? "light" : "dark";
    applyTheme(nextTheme);
    localStorage.setItem(STORAGE_KEYS.theme, nextTheme);
    updateCharts();
  });

  elements.displayCurrency.addEventListener("change", () => {
    state.selectedCurrency = elements.displayCurrency.value;
    localStorage.setItem(STORAGE_KEYS.currency, state.selectedCurrency);
    updateRatePanel();
    updateSummaries();
    renderTransactions();
    updateGoalProgress();
  });

  elements.incomeForm.addEventListener("submit", (event) => {
    event.preventDefault();

    const date = elements.incomeDate.value;
    const usdt = Number.parseFloat(elements.incomeAmount.value);
    const note = sanitizeText(elements.incomeNote.value, 140);

    if (!isValidDateInput(date) || !isPositiveNumber(usdt)) {
      setMainMessage("Income save failed. Date aur amount check karo.");
      return;
    }

    state.incomes.push(createTransaction({ date, usdt, note, category: "" }));
    elements.incomeAmount.value = "";
    elements.incomeNote.value = "";
    saveDataAndRefresh("Income entry saved.");
  });

  elements.expenseForm.addEventListener("submit", (event) => {
    event.preventDefault();

    const date = elements.expenseDate.value;
    const usdt = Number.parseFloat(elements.expenseAmount.value);
    const category = sanitizeText(elements.expenseCategory.value, 50);
    const note = sanitizeText(elements.expenseNote.value, 140);

    if (!isValidDateInput(date) || !isPositiveNumber(usdt)) {
      setMainMessage("Expense save failed. Date aur amount check karo.");
      return;
    }

    state.expenses.push(createTransaction({ date, usdt, note, category }));
    elements.expenseAmount.value = "";
    elements.expenseCategory.value = "";
    elements.expenseNote.value = "";
    saveDataAndRefresh("Expense entry saved.");
  });

  elements.reminderForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const enabled = elements.reminderEnabled.checked;
    const time = elements.reminderTime.value;

    if (!/^\d{2}:\d{2}$/.test(time || "")) {
      elements.reminderStatus.textContent = "Reminder time invalid.";
      return;
    }

    if (enabled && "Notification" in window && Notification.permission === "default") {
      try {
        await Notification.requestPermission();
      } catch (error) {
        elements.reminderStatus.textContent = "Notification permission request failed.";
      }
    }

    state.reminder.enabled = enabled;
    state.reminder.time = time;
    saveReminder();
    updateReminderStatus();
    checkReminderDue();
  });

  elements.goalsForm.addEventListener("submit", (event) => {
    event.preventDefault();

    state.goals.daily = clampNonNegative(elements.goalDaily.value);
    state.goals.weekly = clampNonNegative(elements.goalWeekly.value);
    state.goals.monthly = clampNonNegative(elements.goalMonthly.value);

    saveDataAndRefresh("Goals updated.");
  });

  elements.chartGranularity.addEventListener("change", () => {
    state.chartGranularity = elements.chartGranularity.value;
    updateCharts();
  });

  elements.heatmapPrev.addEventListener("click", () => {
    state.heatmapMonth = shiftMonth(state.heatmapMonth, -1);
    renderHeatmap();
  });

  elements.heatmapNext.addEventListener("click", () => {
    state.heatmapMonth = shiftMonth(state.heatmapMonth, 1);
    renderHeatmap();
  });

  elements.exportCsvBtn.addEventListener("click", exportCsv);
  elements.importCsvBtn.addEventListener("click", () => {
    elements.importFile.value = "";
    elements.importFile.click();
  });
  elements.importFile.addEventListener("change", onImportCsv);

  elements.clearAllDataBtn.addEventListener("click", () => {
    if (!state.incomes.length && !state.expenses.length) {
      return;
    }

    const confirmed = window.confirm("Clear all income, expense, goals, reminder data?");
    if (!confirmed) {
      return;
    }

    state.incomes = [];
    state.expenses = [];
    state.goals = { daily: 0, weekly: 0, monthly: 0 };
    state.reminder = { enabled: false, time: "20:00", lastShownDate: "" };

    elements.goalDaily.value = "";
    elements.goalWeekly.value = "";
    elements.goalMonthly.value = "";
    elements.reminderEnabled.checked = false;
    elements.reminderTime.value = "20:00";

    saveDataAndRefresh("All data cleared.");
  });

  elements.filterType.addEventListener("change", () => {
    state.filter.type = elements.filterType.value;
    renderTransactions();
  });

  elements.filterRange.addEventListener("change", () => {
    state.filter.range = elements.filterRange.value;
    const custom = state.filter.range === "custom";
    elements.filterFrom.disabled = !custom;
    elements.filterTo.disabled = !custom;
    if (!custom) {
      state.filter.from = "";
      state.filter.to = "";
      elements.filterFrom.value = "";
      elements.filterTo.value = "";
    }
    renderTransactions();
  });

  elements.filterFrom.addEventListener("change", () => {
    state.filter.from = elements.filterFrom.value;
    renderTransactions();
  });

  elements.filterTo.addEventListener("change", () => {
    state.filter.to = elements.filterTo.value;
    renderTransactions();
  });

  elements.filterQuery.addEventListener("input", () => {
    state.filter.query = sanitizeText(elements.filterQuery.value, 120).toLowerCase();
    renderTransactions();
  });

  elements.transactionsList.addEventListener("click", (event) => {
    const deleteButton = event.target.closest(".delete-entry");
    if (deleteButton) {
      const { id, type } = deleteButton.dataset;
      deleteTransaction(type, id);
      return;
    }

    const editButton = event.target.closest(".edit-entry");
    if (editButton) {
      const { id, type } = editButton.dataset;
      openEditDialog(type, id);
    }
  });

  elements.editCancel.addEventListener("click", () => {
    if (elements.editDialog.open) {
      elements.editDialog.close();
    }
  });

  elements.editForm.addEventListener("submit", (event) => {
    event.preventDefault();
    saveEditedTransaction();
  });

  window.addEventListener("beforeunload", () => {
    if (state.timers.rates) {
      clearInterval(state.timers.rates);
    }
    if (state.timers.reminder) {
      clearInterval(state.timers.reminder);
    }
  });
}

function renderAll() {
  updateRatePanel();
  updateSummaries();
  renderTransactions();
  updateGoalProgress();
  updateAnalytics();
  renderHeatmap();
  updateCharts();
  updateReminderStatus();
}

function createTransaction({ date, usdt, note, category }) {
  const nowIso = new Date().toISOString();
  return {
    id: buildId(),
    date,
    usdt,
    note,
    category,
    createdAt: nowIso,
    updatedAt: nowIso,
  };
}

function deleteTransaction(type, id) {
  const source = type === "expense" ? state.expenses : state.incomes;
  const before = source.length;
  const filtered = source.filter((item) => item.id !== id);

  if (before === filtered.length) {
    return;
  }

  if (type === "expense") {
    state.expenses = filtered;
  } else {
    state.incomes = filtered;
  }

  saveDataAndRefresh("Transaction deleted.");
}

function openEditDialog(type, id) {
  const tx = findTransaction(type, id);
  if (!tx) {
    return;
  }

  elements.editId.value = tx.id;
  elements.editType.value = type;
  elements.editDate.value = tx.date;
  elements.editAmount.value = String(tx.usdt);
  elements.editCategory.value = tx.category || "";
  elements.editNote.value = tx.note || "";
  elements.editForm.dataset.originalType = type;

  if (typeof elements.editDialog.showModal === "function") {
    elements.editDialog.showModal();
  }
}

function saveEditedTransaction() {
  const id = elements.editId.value;
  const originalType = elements.editForm.dataset.originalType;
  const nextType = elements.editType.value;
  const date = elements.editDate.value;
  const usdt = Number.parseFloat(elements.editAmount.value);
  const category = sanitizeText(elements.editCategory.value, 50);
  const note = sanitizeText(elements.editNote.value, 140);

  if (!id || !originalType || !isValidDateInput(date) || !isPositiveNumber(usdt)) {
    setMainMessage("Edit failed. Valid data enter karo.");
    return;
  }

  const original = findTransaction(originalType, id);
  if (!original) {
    setMainMessage("Edit failed. Transaction not found.");
    return;
  }

  const updated = {
    ...original,
    date,
    usdt,
    note,
    category: nextType === "expense" ? category : "",
    updatedAt: new Date().toISOString(),
  };

  if (originalType === nextType) {
    const list = nextType === "expense" ? state.expenses : state.incomes;
    const index = list.findIndex((item) => item.id === id);
    if (index !== -1) {
      list[index] = updated;
    }
  } else {
    if (originalType === "expense") {
      state.expenses = state.expenses.filter((item) => item.id !== id);
      state.incomes.push(updated);
    } else {
      state.incomes = state.incomes.filter((item) => item.id !== id);
      state.expenses.push(updated);
    }
  }

  if (elements.editDialog.open) {
    elements.editDialog.close();
  }

  saveDataAndRefresh("Transaction updated.");
}

function findTransaction(type, id) {
  const list = type === "expense" ? state.expenses : state.incomes;
  return list.find((item) => item.id === id) || null;
}

function getAllTransactions() {
  const incomeTx = state.incomes.map((item) => ({ ...item, type: "income" }));
  const expenseTx = state.expenses.map((item) => ({ ...item, type: "expense" }));

  return [...incomeTx, ...expenseTx].sort((a, b) => {
    if (a.date !== b.date) {
      return b.date.localeCompare(a.date);
    }
    return String(b.updatedAt || b.createdAt).localeCompare(String(a.updatedAt || a.createdAt));
  });
}

function renderTransactions() {
  const transactions = getFilteredTransactions(getAllTransactions());
  elements.transactionsList.innerHTML = "";

  if (!transactions.length) {
    const empty = document.createElement("div");
    empty.className = "empty-state";
    empty.textContent = "No transactions for selected filters.";
    elements.transactionsList.appendChild(empty);
    elements.transactionCount.textContent = "0 items";
    return;
  }

  const fragment = document.createDocumentFragment();

  for (const tx of transactions) {
    const clone = elements.transactionTemplate.content.cloneNode(true);
    const dateEl = clone.querySelector(".entry-date");
    const noteEl = clone.querySelector(".entry-note");
    const usdtEl = clone.querySelector(".entry-usdt");
    const fiatEl = clone.querySelector(".entry-fiat");
    const editEl = clone.querySelector(".edit-entry");
    const deleteEl = clone.querySelector(".delete-entry");

    dateEl.textContent = formatDisplayDate(tx.date);

    const badge = document.createElement("span");
    badge.className = `type-badge ${tx.type === "income" ? "type-income" : "type-expense"}`;
    badge.textContent = tx.type;
    dateEl.appendChild(badge);

    const noteParts = [];
    if (tx.category) {
      noteParts.push(`Category: ${tx.category}`);
    }
    if (tx.note) {
      noteParts.push(tx.note);
    }
    noteEl.textContent = noteParts.length ? noteParts.join(" | ") : "No note";

    const sign = tx.type === "income" ? "+" : "-";
    usdtEl.textContent = `${sign}${formatNumber(tx.usdt, 4)} USDT`;

    const selectedValue = convertUsdtToCurrency(tx.usdt, state.selectedCurrency);
    const inrValue = convertUsdtToCurrency(tx.usdt, "INR");

    const selectedLabel =
      selectedValue === null
        ? `-- ${state.selectedCurrency}`
        : signedCurrency(selectedValue, state.selectedCurrency, tx.type);

    const inrLabel = inrValue === null ? "-- INR" : signedCurrency(inrValue, "INR", tx.type);

    fiatEl.textContent = `${selectedLabel} | INR: ${inrLabel}`;

    editEl.dataset.id = tx.id;
    editEl.dataset.type = tx.type;
    deleteEl.dataset.id = tx.id;
    deleteEl.dataset.type = tx.type;

    fragment.appendChild(clone);
  }

  elements.transactionsList.appendChild(fragment);
  elements.transactionCount.textContent = `${transactions.length} items`;
}

function getFilteredTransactions(allTransactions) {
  const query = state.filter.query.trim().toLowerCase();
  const { start, end } = resolveFilterRange();

  return allTransactions.filter((tx) => {
    if (state.filter.type !== "all" && tx.type !== state.filter.type) {
      return false;
    }

    const txDate = parseDateOnly(tx.date);
    if (!txDate) {
      return false;
    }

    if (start && txDate < start) {
      return false;
    }

    if (end && txDate >= end) {
      return false;
    }

    if (!query) {
      return true;
    }

    const text = `${tx.note || ""} ${tx.category || ""}`.toLowerCase();
    return text.includes(query);
  });
}

function resolveFilterRange() {
  const today = dateOnly(new Date());
  const range = state.filter.range;

  if (range === "all") {
    return { start: null, end: null };
  }

  if (range === "today") {
    return { start: today, end: addDays(today, 1) };
  }

  if (range === "yesterday") {
    const start = addDays(today, -1);
    return { start, end: today };
  }

  if (range === "thisWeek") {
    const start = getWeekStart(today);
    return { start, end: addDays(start, 7) };
  }

  if (range === "thisMonth") {
    const start = firstDayOfMonth(today);
    return { start, end: firstDayOfMonth(addMonths(start, 1)) };
  }

  if (range === "custom") {
    const start = parseDateOnly(state.filter.from);
    const to = parseDateOnly(state.filter.to);
    const end = to ? addDays(to, 1) : null;
    return { start, end };
  }

  return { start: null, end: null };
}

function updateSummaries() {
  for (const period of PERIODS) {
    const stats = getPeriodStats(period);
    setSummary(period, stats);
  }
}

function getPeriodStats(period) {
  const { start, end } = getPeriodBounds(period);
  const income = sumTransactions(state.incomes, start, end);
  const expense = sumTransactions(state.expenses, start, end);

  return {
    income,
    expense,
    net: income - expense,
  };
}

function setSummary(period, stats) {
  const incomeUsdtEl = document.getElementById(`${period}IncomeUsdt`);
  const incomeFiatEl = document.getElementById(`${period}IncomeFiat`);
  const expenseUsdtEl = document.getElementById(`${period}ExpenseUsdt`);
  const expenseFiatEl = document.getElementById(`${period}ExpenseFiat`);
  const netUsdtEl = document.getElementById(`${period}NetUsdt`);
  const netFiatEl = document.getElementById(`${period}NetFiat`);

  incomeUsdtEl.textContent = `Income: ${formatNumber(stats.income, 4)} USDT`;
  expenseUsdtEl.textContent = `Expense: ${formatNumber(stats.expense, 4)} USDT`;
  netUsdtEl.textContent = `Net: ${signedUsdt(stats.net)}`;

  const incomeFiat = convertUsdtToCurrency(stats.income, state.selectedCurrency);
  const expenseFiat = convertUsdtToCurrency(stats.expense, state.selectedCurrency);
  const netFiat = convertUsdtToCurrency(stats.net, state.selectedCurrency);

  incomeFiatEl.textContent = `Income: ${formatFiat(incomeFiat, state.selectedCurrency)}`;
  expenseFiatEl.textContent = `Expense: ${formatFiat(expenseFiat, state.selectedCurrency)}`;
  netFiatEl.textContent = `Net: ${formatFiat(netFiat, state.selectedCurrency)}`;
}

function sumTransactions(data, start, end) {
  let total = 0;

  for (const tx of data) {
    const d = parseDateOnly(tx.date);
    if (!d) {
      continue;
    }

    if (start && d < start) {
      continue;
    }

    if (end && d >= end) {
      continue;
    }

    total += Number(tx.usdt) || 0;
  }

  return total;
}

function updateGoalProgress() {
  const todayStats = getPeriodStats("today");
  const weekStats = getPeriodStats("week");
  const monthStats = getPeriodStats("month");

  renderGoalItem({
    label: "Daily",
    goal: state.goals.daily,
    current: todayStats.income,
    bar: elements.goalDailyBar,
    text: elements.goalDailyText,
  });

  renderGoalItem({
    label: "Weekly",
    goal: state.goals.weekly,
    current: weekStats.income,
    bar: elements.goalWeeklyBar,
    text: elements.goalWeeklyText,
  });

  renderGoalItem({
    label: "Monthly",
    goal: state.goals.monthly,
    current: monthStats.income,
    bar: elements.goalMonthlyBar,
    text: elements.goalMonthlyText,
  });
}

function renderGoalItem({ label, goal, current, bar, text }) {
  if (!isPositiveNumber(goal)) {
    bar.style.width = "0%";
    text.textContent = `${label}: Goal not set`;
    return;
  }

  const progress = (current / goal) * 100;
  const remaining = Math.max(goal - current, 0);

  bar.style.width = `${Math.min(progress, 100)}%`;
  text.textContent = `${label}: ${formatNumber(progress, 1)}% | ${formatNumber(current, 4)}/${formatNumber(goal, 4)} USDT | Remaining ${formatNumber(remaining, 4)} USDT`;
}

function updateAnalytics() {
  const currentWeek = getPeriodStats("week");
  const lastWeekBounds = getShiftedWeekBounds(-1);
  const lastWeek = {
    income: sumTransactions(state.incomes, lastWeekBounds.start, lastWeekBounds.end),
    expense: sumTransactions(state.expenses, lastWeekBounds.start, lastWeekBounds.end),
  };
  lastWeek.net = lastWeek.income - lastWeek.expense;

  const currentMonth = getPeriodStats("month");
  const lastMonthBounds = getShiftedMonthBounds(-1);
  const lastMonth = {
    income: sumTransactions(state.incomes, lastMonthBounds.start, lastMonthBounds.end),
    expense: sumTransactions(state.expenses, lastMonthBounds.start, lastMonthBounds.end),
  };
  lastMonth.net = lastMonth.income - lastMonth.expense;

  renderComparison(elements.weekCompareValue, elements.weekCompareMeta, currentWeek.net, lastWeek.net, "Week");
  renderComparison(elements.monthCompareValue, elements.monthCompareMeta, currentMonth.net, lastMonth.net, "Month");

  const monthBounds = getPeriodBounds("month");
  const incomeByDate = aggregateByDate(state.incomes, monthBounds.start, monthBounds.end);
  const entriesThisMonth = getAllTransactions().filter((tx) => {
    const d = parseDateOnly(tx.date);
    return d && d >= monthBounds.start && d < monthBounds.end;
  });

  let bestDate = null;
  let bestAmount = 0;
  for (const [date, amount] of incomeByDate.entries()) {
    if (amount > bestAmount) {
      bestAmount = amount;
      bestDate = date;
    }
  }

  if (bestDate) {
    elements.bestDayValue.textContent = `${formatDisplayDate(bestDate)} (${formatNumber(bestAmount, 4)} USDT)`;
    elements.bestDayMeta.textContent = formatFiat(convertUsdtToCurrency(bestAmount, state.selectedCurrency), state.selectedCurrency);
  } else {
    elements.bestDayValue.textContent = "-";
    elements.bestDayMeta.textContent = "No income data";
  }

  const daysElapsed = dateOnly(new Date()).getDate();
  const avgDailyNet = currentMonth.net / Math.max(daysElapsed, 1);
  elements.avgNetValue.textContent = signedUsdt(avgDailyNet);
  elements.avgNetMeta.textContent = `${entriesThisMonth.length} entries this month`;
  setPositiveNegativeClass(elements.avgNetValue, avgDailyNet);
}

function renderComparison(valueEl, metaEl, current, previous, label) {
  const diff = current - previous;
  const pct = previous === 0 ? null : (diff / Math.abs(previous)) * 100;

  valueEl.textContent = `${signedUsdt(diff)}`;
  setPositiveNegativeClass(valueEl, diff);

  if (pct === null) {
    metaEl.textContent = `${label}: Current ${signedUsdt(current)}, previous ${signedUsdt(previous)}.`;
  } else {
    metaEl.textContent = `${label}: ${signedUsdt(current)} vs ${signedUsdt(previous)} (${formatNumber(pct, 1)}%).`;
  }
}

function renderHeatmap() {
  const monthStart = firstDayOfMonth(state.heatmapMonth);
  const monthEnd = firstDayOfMonth(addMonths(monthStart, 1));

  elements.heatmapMonthLabel.textContent = monthStart.toLocaleDateString("en-IN", {
    month: "long",
    year: "numeric",
  });

  const incomeByDate = aggregateByDate(state.incomes, monthStart, monthEnd);
  const max = Math.max(...incomeByDate.values(), 0);

  const daysInMonth = new Date(monthStart.getFullYear(), monthStart.getMonth() + 1, 0).getDate();
  const offset = (monthStart.getDay() + 6) % 7;

  elements.heatmapGrid.innerHTML = "";

  for (let i = 0; i < offset; i += 1) {
    const empty = document.createElement("div");
    empty.className = "heat-cell empty";
    empty.textContent = "-";
    elements.heatmapGrid.appendChild(empty);
  }

  for (let day = 1; day <= daysInMonth; day += 1) {
    const date = new Date(monthStart.getFullYear(), monthStart.getMonth(), day);
    const key = toDateInputValue(date);
    const amount = incomeByDate.get(key) || 0;
    const level = heatLevel(amount, max);

    const cell = document.createElement("div");
    cell.className = `heat-cell h${level}`;
    cell.textContent = String(day);
    cell.title = `${formatDisplayDate(key)}: ${formatNumber(amount, 4)} USDT income`;

    elements.heatmapGrid.appendChild(cell);
  }

  const totalCells = offset + daysInMonth;
  const tail = (7 - (totalCells % 7)) % 7;
  for (let i = 0; i < tail; i += 1) {
    const empty = document.createElement("div");
    empty.className = "heat-cell empty";
    empty.textContent = "-";
    elements.heatmapGrid.appendChild(empty);
  }
}

function updateCharts() {
  if (!window.Chart) {
    elements.chartStatus.textContent = "Charts unavailable (Chart.js not loaded).";
    return;
  }

  const series = buildChartSeries(state.chartGranularity);
  const themeText = getComputedStyle(document.body).getPropertyValue("--text").trim() || "#10233d";
  const themeGrid = getComputedStyle(document.body).getPropertyValue("--border").trim() || "rgba(0,0,0,0.1)";

  const trendData = {
    labels: series.labels,
    datasets: [
      {
        label: "Income",
        data: series.income,
        borderColor: "#1ab88e",
        backgroundColor: "rgba(26,184,142,0.25)",
        tension: 0.28,
      },
      {
        label: "Expense",
        data: series.expense,
        borderColor: "#de9a45",
        backgroundColor: "rgba(222,154,69,0.25)",
        tension: 0.28,
      },
      {
        label: "Net",
        data: series.net,
        borderColor: "#4f7cff",
        backgroundColor: "rgba(79,124,255,0.22)",
        tension: 0.28,
      },
    ],
  };

  const comparisonData = {
    labels: series.labels,
    datasets: [
      {
        label: "Income",
        data: series.income,
        backgroundColor: "rgba(26,184,142,0.65)",
      },
      {
        label: "Expense",
        data: series.expense,
        backgroundColor: "rgba(222,154,69,0.65)",
      },
    ],
  };

  if (!state.charts.trend) {
    state.charts.trend = new Chart(elements.trendChart, {
      type: "line",
      data: trendData,
      options: chartOptions(themeText, themeGrid, false),
    });
  } else {
    state.charts.trend.data = trendData;
    state.charts.trend.options = chartOptions(themeText, themeGrid, false);
    state.charts.trend.update();
  }

  if (!state.charts.comparison) {
    state.charts.comparison = new Chart(elements.comparisonChart, {
      type: "bar",
      data: comparisonData,
      options: chartOptions(themeText, themeGrid, true),
    });
  } else {
    state.charts.comparison.data = comparisonData;
    state.charts.comparison.options = chartOptions(themeText, themeGrid, true);
    state.charts.comparison.update();
  }

  elements.chartStatus.textContent = `${capitalize(state.chartGranularity)} charts updated.`;
}

function chartOptions(textColor, gridColor, isBar) {
  return {
    responsive: true,
    maintainAspectRatio: false,
    interaction: {
      mode: "index",
      intersect: false,
    },
    plugins: {
      legend: {
        labels: {
          color: textColor,
        },
      },
    },
    scales: {
      x: {
        stacked: isBar,
        ticks: {
          color: textColor,
          maxRotation: 0,
          autoSkip: true,
        },
        grid: {
          color: gridColor,
        },
      },
      y: {
        stacked: isBar,
        ticks: {
          color: textColor,
        },
        grid: {
          color: gridColor,
        },
      },
    },
  };
}

function buildChartSeries(granularity) {
  const buckets = createBuckets(granularity);

  const income = buckets.map((bucket) => sumTransactions(state.incomes, bucket.start, bucket.end));
  const expense = buckets.map((bucket) => sumTransactions(state.expenses, bucket.start, bucket.end));
  const net = income.map((value, index) => value - expense[index]);

  return {
    labels: buckets.map((bucket) => bucket.label),
    income,
    expense,
    net,
  };
}

function createBuckets(granularity) {
  const today = dateOnly(new Date());

  if (granularity === "daily") {
    const count = 30;
    const buckets = [];
    for (let i = count - 1; i >= 0; i -= 1) {
      const start = addDays(today, -i);
      const end = addDays(start, 1);
      buckets.push({
        start,
        end,
        label: start.toLocaleDateString("en-IN", { day: "2-digit", month: "short" }),
      });
    }
    return buckets;
  }

  if (granularity === "weekly") {
    const count = 12;
    const currentWeekStart = getWeekStart(today);
    const buckets = [];

    for (let i = count - 1; i >= 0; i -= 1) {
      const start = addDays(currentWeekStart, -i * 7);
      const end = addDays(start, 7);
      buckets.push({
        start,
        end,
        label: start.toLocaleDateString("en-IN", { day: "2-digit", month: "short" }),
      });
    }

    return buckets;
  }

  const count = 12;
  const thisMonthStart = firstDayOfMonth(today);
  const buckets = [];

  for (let i = count - 1; i >= 0; i -= 1) {
    const start = firstDayOfMonth(addMonths(thisMonthStart, -i));
    const end = firstDayOfMonth(addMonths(start, 1));
    buckets.push({
      start,
      end,
      label: start.toLocaleDateString("en-IN", { month: "short", year: "2-digit" }),
    });
  }

  return buckets;
}

async function refreshRates() {
  elements.rateStatus.textContent = "Refreshing market rates...";

  try {
    const [usdtResponse, fxResponse] = await Promise.all([
      fetch("https://api.coingecko.com/api/v3/simple/price?ids=tether&vs_currencies=usd,inr"),
      fetch("https://api.frankfurter.app/latest?from=USD"),
    ]);

    if (!usdtResponse.ok || !fxResponse.ok) {
      throw new Error("Rate API error");
    }

    const usdtData = await usdtResponse.json();
    const fxData = await fxResponse.json();

    const usdtInfo = usdtData?.tether;
    if (!usdtInfo || typeof usdtInfo.usd !== "number") {
      throw new Error("Missing USDT/USD rate");
    }

    state.rates.usdtUsd = usdtInfo.usd;
    state.rates.usdRates = { USD: 1, ...(fxData?.rates || {}) };

    if (typeof usdtInfo.inr === "number") {
      state.rates.usdtInr = usdtInfo.inr;
    } else if (typeof state.rates.usdRates.INR === "number") {
      state.rates.usdtInr = state.rates.usdtUsd * state.rates.usdRates.INR;
    }

    updateRatePanel();
    updateSummaries();
    renderTransactions();
    updateGoalProgress();

    const timeLabel = new Date().toLocaleTimeString("en-IN", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });

    elements.rateStatus.textContent = `Live rates updated at ${timeLabel}`;
  } catch (error) {
    elements.rateStatus.textContent = "Live rate refresh failed. Showing last available values.";
    updateRatePanel();
    updateSummaries();
    renderTransactions();
    updateGoalProgress();
  }
}

async function populateCurrencies() {
  const currencies = await fetchCurrencies();
  const options = [{ code: "USDT", label: "Tether (USDT)" }];

  Object.entries(currencies)
    .sort(([a], [b]) => a.localeCompare(b))
    .forEach(([code, label]) => {
      if (code !== "USDT") {
        options.push({ code, label });
      }
    });

  const priority = ["INR", "USD", "USDT", "EUR", "GBP"];
  options.sort((a, b) => {
    const ai = priority.indexOf(a.code);
    const bi = priority.indexOf(b.code);
    if (ai !== -1 || bi !== -1) {
      if (ai === -1) {
        return 1;
      }
      if (bi === -1) {
        return -1;
      }
      return ai - bi;
    }
    return a.code.localeCompare(b.code);
  });

  elements.displayCurrency.innerHTML = "";
  for (const option of options) {
    const el = document.createElement("option");
    el.value = option.code;
    el.textContent = `${option.code} - ${option.label}`;
    elements.displayCurrency.appendChild(el);
  }
}

async function fetchCurrencies() {
  try {
    const response = await fetch("https://api.frankfurter.app/currencies");
    if (!response.ok) {
      throw new Error("currency list unavailable");
    }
    return await response.json();
  } catch (error) {
    return FALLBACK_CURRENCIES;
  }
}

function updateRatePanel() {
  const selected = state.selectedCurrency;
  elements.selectedCurrencyLabel.textContent = selected;
  elements.selectedRate.textContent = rateText(selected);
  elements.inrRate.textContent = rateText("INR");
  elements.usdRate.textContent = rateText("USD");
}

function rateText(currency) {
  const value = convertUsdtToCurrency(1, currency);
  if (value === null) {
    return "--";
  }

  if (currency === "USDT") {
    return `${formatNumber(value, 4)} USDT`;
  }

  return formatFiat(value, currency);
}

function convertUsdtToCurrency(usdtAmount, currencyCode) {
  if (typeof usdtAmount !== "number" || Number.isNaN(usdtAmount)) {
    return null;
  }

  if (currencyCode === "USDT") {
    return usdtAmount;
  }

  if (currencyCode === "USD") {
    return state.rates.usdtUsd === null ? null : usdtAmount * state.rates.usdtUsd;
  }

  if (currencyCode === "INR" && state.rates.usdtInr !== null) {
    return usdtAmount * state.rates.usdtInr;
  }

  if (state.rates.usdtUsd === null) {
    return null;
  }

  const usdToTarget = state.rates.usdRates[currencyCode];
  if (typeof usdToTarget !== "number") {
    return null;
  }

  return usdtAmount * state.rates.usdtUsd * usdToTarget;
}

function exportCsv() {
  const all = getAllTransactions();
  if (!all.length) {
    elements.toolsStatus.textContent = "No data to export.";
    return;
  }

  const headers = ["type", "date", "usdt", "category", "note", "id", "createdAt", "updatedAt"];
  const lines = [headers.join(",")];

  for (const tx of all) {
    const row = [
      tx.type,
      tx.date,
      String(tx.usdt),
      tx.category || "",
      tx.note || "",
      tx.id,
      tx.createdAt || "",
      tx.updatedAt || "",
    ].map(csvEscape);

    lines.push(row.join(","));
  }

  const csv = lines.join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);

  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `rozusdt-transactions-${toDateInputValue(new Date())}.csv`;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);

  elements.toolsStatus.textContent = "CSV exported.";
}

async function onImportCsv(event) {
  const file = event.target.files && event.target.files[0];
  if (!file) {
    return;
  }

  try {
    const text = await file.text();
    const parsed = parseCsv(text);

    if (!parsed.length) {
      elements.toolsStatus.textContent = "CSV import failed: no valid rows.";
      return;
    }

    const imported = {
      income: [],
      expense: [],
    };

    for (const row of parsed) {
      const type = String(row.type || "").trim().toLowerCase();
      const date = String(row.date || "").trim();
      const usdt = Number.parseFloat(row.usdt);
      if (!isValidDateInput(date) || !isPositiveNumber(usdt)) {
        continue;
      }

      const tx = {
        id: sanitizeText(String(row.id || "").trim(), 80) || buildId(),
        date,
        usdt,
        category: sanitizeText(String(row.category || ""), 50),
        note: sanitizeText(String(row.note || ""), 140),
        createdAt: String(row.createdAt || new Date().toISOString()),
        updatedAt: String(row.updatedAt || new Date().toISOString()),
      };

      if (type === "expense") {
        imported.expense.push(tx);
      } else {
        imported.income.push({ ...tx, category: "" });
      }
    }

    if (!imported.income.length && !imported.expense.length) {
      elements.toolsStatus.textContent = "CSV import failed: rows invalid.";
      return;
    }

    const mode = elements.importMode.value;
    if (mode === "replace") {
      state.incomes = dedupeTransactions(imported.income);
      state.expenses = dedupeTransactions(imported.expense);
    } else {
      state.incomes = dedupeTransactions([...state.incomes, ...imported.income]);
      state.expenses = dedupeTransactions([...state.expenses, ...imported.expense]);
    }

    saveDataAndRefresh(`CSV imported (${imported.income.length + imported.expense.length} rows).`);
    elements.toolsStatus.textContent = "CSV import successful.";
  } catch (error) {
    elements.toolsStatus.textContent = "CSV import failed (parse error).";
  }
}

function parseCsv(text) {
  const rows = [];
  let cell = "";
  let row = [];
  let inQuotes = false;

  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];

    if (ch === '"') {
      const next = text[i + 1];
      if (inQuotes && next === '"') {
        cell += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
      continue;
    }

    if (ch === "," && !inQuotes) {
      row.push(cell);
      cell = "";
      continue;
    }

    if ((ch === "\n" || ch === "\r") && !inQuotes) {
      if (ch === "\r" && text[i + 1] === "\n") {
        i += 1;
      }

      row.push(cell);
      if (row.some((item) => item.trim() !== "")) {
        rows.push(row);
      }

      row = [];
      cell = "";
      continue;
    }

    cell += ch;
  }

  if (cell.length > 0 || row.length > 0) {
    row.push(cell);
    if (row.some((item) => item.trim() !== "")) {
      rows.push(row);
    }
  }

  if (!rows.length) {
    return [];
  }

  const headers = rows[0].map((value) => value.trim());
  const dataRows = rows.slice(1);

  const output = [];
  for (const values of dataRows) {
    const rowObj = {};
    headers.forEach((header, index) => {
      rowObj[header] = values[index] ?? "";
    });
    output.push(rowObj);
  }

  return output;
}

function csvEscape(value) {
  const text = String(value ?? "");
  if (/[",\n\r]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

function dedupeTransactions(list) {
  const seen = new Set();
  const out = [];

  for (const tx of list) {
    let id = tx.id;
    while (seen.has(id)) {
      id = buildId();
    }
    seen.add(id);

    out.push({ ...tx, id });
  }

  return out;
}

function getPeriodBounds(period) {
  const today = dateOnly(new Date());

  if (period === "today") {
    return { start: today, end: addDays(today, 1) };
  }

  if (period === "week") {
    const start = getWeekStart(today);
    return { start, end: addDays(start, 7) };
  }

  if (period === "month") {
    const start = firstDayOfMonth(today);
    return { start, end: firstDayOfMonth(addMonths(start, 1)) };
  }

  return { start: null, end: null };
}

function getShiftedWeekBounds(shiftWeeks) {
  const base = getWeekStart(dateOnly(new Date()));
  const start = addDays(base, shiftWeeks * 7);
  return { start, end: addDays(start, 7) };
}

function getShiftedMonthBounds(shiftMonths) {
  const base = firstDayOfMonth(dateOnly(new Date()));
  const start = firstDayOfMonth(addMonths(base, shiftMonths));
  return { start, end: firstDayOfMonth(addMonths(start, 1)) };
}

function aggregateByDate(data, start, end) {
  const map = new Map();

  for (const tx of data) {
    const d = parseDateOnly(tx.date);
    if (!d) {
      continue;
    }

    if (start && d < start) {
      continue;
    }

    if (end && d >= end) {
      continue;
    }

    const key = toDateInputValue(d);
    map.set(key, (map.get(key) || 0) + (Number(tx.usdt) || 0));
  }

  return map;
}

function heatLevel(amount, max) {
  if (max <= 0 || amount <= 0) {
    return 0;
  }

  const ratio = amount / max;
  if (ratio < 0.25) {
    return 1;
  }
  if (ratio < 0.5) {
    return 2;
  }
  if (ratio < 0.75) {
    return 3;
  }
  return 4;
}

function signedUsdt(value) {
  const sign = value > 0 ? "+" : value < 0 ? "-" : "";
  return `${sign}${formatNumber(Math.abs(value), 4)} USDT`;
}

function signedCurrency(value, currencyCode, type) {
  const sign = type === "expense" ? "-" : "+";
  const label = currencyCode === "USDT" ? `${formatNumber(value, 4)} USDT` : formatFiat(value, currencyCode);
  return `${sign}${label.replace(/^[+-]/, "")}`;
}

function formatFiat(value, currencyCode) {
  if (value === null) {
    return `-- ${currencyCode}`;
  }

  if (currencyCode === "USDT") {
    return `${formatNumber(value, 4)} USDT`;
  }

  try {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: currencyCode,
      maximumFractionDigits: 2,
    }).format(value);
  } catch (error) {
    return `${formatNumber(value, 2)} ${currencyCode}`;
  }
}

function formatNumber(value, maxFractionDigits = 2) {
  return new Intl.NumberFormat("en-IN", {
    minimumFractionDigits: 0,
    maximumFractionDigits: maxFractionDigits,
  }).format(value);
}

function formatDisplayDate(dateString) {
  const date = parseDateOnly(dateString);
  if (!date) {
    return dateString;
  }

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function setPositiveNegativeClass(element, value) {
  element.classList.remove("positive", "negative");
  if (value > 0) {
    element.classList.add("positive");
  }
  if (value < 0) {
    element.classList.add("negative");
  }
}

function saveDataAndRefresh(message) {
  persistData(true);
  renderAll();
  setMainMessage(message);
}

function persistData(touchMeta) {
  if (touchMeta) {
    state.meta.lastLocalUpdate = new Date().toISOString();
  }

  localStorage.setItem(STORAGE_KEYS.incomes, JSON.stringify(state.incomes));
  localStorage.setItem(STORAGE_KEYS.expenses, JSON.stringify(state.expenses));
  localStorage.setItem(STORAGE_KEYS.goals, JSON.stringify(state.goals));
  localStorage.setItem(STORAGE_KEYS.reminder, JSON.stringify(state.reminder));
  localStorage.setItem(STORAGE_KEYS.meta, JSON.stringify(state.meta));
}

function saveReminder() {
  state.reminder.time = elements.reminderTime.value;
  state.reminder.enabled = elements.reminderEnabled.checked;
  localStorage.setItem(STORAGE_KEYS.reminder, JSON.stringify(state.reminder));
}

function setMainMessage(text) {
  elements.formMessage.textContent = text;
}

function updateReminderStatus() {
  if (!state.reminder.enabled) {
    elements.reminderStatus.textContent = "Reminder is off.";
    return;
  }

  elements.reminderStatus.textContent = `Reminder active at ${state.reminder.time}.`;
}

function checkReminderDue() {
  if (!state.reminder.enabled || !/^\d{2}:\d{2}$/.test(state.reminder.time || "")) {
    return;
  }

  const now = new Date();
  const todayKey = toDateInputValue(now);

  if (state.reminder.lastShownDate === todayKey) {
    return;
  }

  const currentMinutes = now.getHours() * 60 + now.getMinutes();
  const reminderMinutes = timeToMinutes(state.reminder.time);

  if (currentMinutes < reminderMinutes) {
    return;
  }

  showReminderNotification();
  state.reminder.lastShownDate = todayKey;
  localStorage.setItem(STORAGE_KEYS.reminder, JSON.stringify(state.reminder));
}

function showReminderNotification() {
  const title = "RozUSDT Pulse Reminder";
  const body = "Aaj ka income/expense entry add karna mat bhoolna.";

  if (!("Notification" in window)) {
    elements.reminderStatus.textContent = "Browser notification support unavailable.";
    return;
  }

  if (Notification.permission === "granted") {
    new Notification(title, { body });
    elements.reminderStatus.textContent = `Reminder sent at ${new Date().toLocaleTimeString("en-IN")}.`;
    return;
  }

  if (Notification.permission === "denied") {
    elements.reminderStatus.textContent = "Notification blocked. Browser settings se allow karo.";
    return;
  }

  elements.reminderStatus.textContent = "Notification permission pending.";
}

function registerServiceWorker() {
  if (!("serviceWorker" in navigator)) {
    return;
  }

  navigator.serviceWorker.register("sw.js").catch(() => {
    // silent fail
  });
}

function setupInstallPrompt() {
  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    state.deferredInstallPrompt = event;
    elements.installBtn.classList.remove("hidden");
  });

  elements.installBtn.addEventListener("click", async () => {
    if (!state.deferredInstallPrompt) {
      return;
    }

    state.deferredInstallPrompt.prompt();
    try {
      await state.deferredInstallPrompt.userChoice;
    } catch (error) {
      // ignore choice errors
    }
    state.deferredInstallPrompt = null;
    elements.installBtn.classList.add("hidden");
  });

  window.addEventListener("appinstalled", () => {
    state.deferredInstallPrompt = null;
    elements.installBtn.classList.add("hidden");
  });
}

function applyTheme(theme) {
  const active = theme === "dark" ? "dark" : "light";
  document.body.dataset.theme = active;
  elements.themeToggle.textContent = active === "dark" ? "Light Mode" : "Dark Mode";
}

function getPreferredTheme() {
  return window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function hasCurrency(code) {
  return Array.from(elements.displayCurrency.options).some((option) => option.value === code);
}

function loadTransactions(key) {
  const parsed = loadObject(key, []);
  if (!Array.isArray(parsed)) {
    return [];
  }
  return loadTransactionsFromArray(parsed);
}

function loadTransactionsFromArray(input) {
  const output = [];

  for (const item of input) {
    if (!item || typeof item !== "object") {
      continue;
    }

    const date = String(item.date || "");
    const usdt = Number(item.usdt);
    if (!isValidDateInput(date) || !isPositiveNumber(usdt)) {
      continue;
    }

    output.push({
      id: sanitizeText(String(item.id || buildId()), 80),
      date,
      usdt,
      category: sanitizeText(String(item.category || ""), 50),
      note: sanitizeText(String(item.note || ""), 140),
      createdAt: String(item.createdAt || new Date().toISOString()),
      updatedAt: String(item.updatedAt || item.createdAt || new Date().toISOString()),
    });
  }

  return dedupeTransactions(output);
}

function loadObject(key, fallbackValue) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) {
      return fallbackValue;
    }
    return JSON.parse(raw);
  } catch (error) {
    return fallbackValue;
  }
}

function sanitizeText(value, maxLength) {
  return String(value || "").trim().slice(0, maxLength);
}

function clampNonNegative(value) {
  const num = Number.parseFloat(value);
  if (!Number.isFinite(num) || num < 0) {
    return 0;
  }
  return num;
}

function isPositiveNumber(value) {
  return Number.isFinite(value) && value > 0;
}

function isValidDateInput(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value || "")) {
    return false;
  }
  const date = parseDateOnly(value);
  return Boolean(date);
}

function parseDateOnly(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value || "")) {
    return null;
  }

  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day);
}

function toDateInputValue(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function dateOnly(date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function addDays(date, amount) {
  const out = new Date(date);
  out.setDate(out.getDate() + amount);
  return out;
}

function firstDayOfMonth(date) {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

function addMonths(date, amount) {
  return new Date(date.getFullYear(), date.getMonth() + amount, 1);
}

function shiftMonth(date, amount) {
  return firstDayOfMonth(addMonths(date, amount));
}

function getWeekStart(date) {
  const out = new Date(date);
  const index = (out.getDay() + 6) % 7;
  out.setDate(out.getDate() - index);
  return out;
}

function timeToMinutes(value) {
  const [hour, minute] = value.split(":").map(Number);
  return hour * 60 + minute;
}

function buildId() {
  return `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 9)}`;
}

function capitalize(value) {
  if (!value) {
    return "";
  }
  return value[0].toUpperCase() + value.slice(1);
}
