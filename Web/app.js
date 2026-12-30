(() => {
  "use strict";

  const app = document.querySelector("#app");
  const dialog = document.querySelector("#dialog");
  const toast = document.querySelector("#toast");
  const pendingSaves = new Map();
  let profileUpdateQueue = Promise.resolve();
  let profile = null;
  let currencies = [];
  let screen = "welcome";
  let modal = null;
  let modalOnDialogCancel = null;
  let isSavingForm = false;
  let businessRangeDays = 30;
  let toastTimer;
  let nextRequestId = 1;
  const initializationTimer = setTimeout(() => {
    if (!profile) showStartupError("Нет ответа от приложения. Проверьте запуск WebView2 и перезапустите MoniWatch.");
  }, 8000);
  dialog.addEventListener("cancel", (event) => {
    if (isSavingForm) {
      event.preventDefault();
      return;
    }
    modal = modalOnDialogCancel;
    modalOnDialogCancel = null;
    if (modal) event.preventDefault();
    render();
  });
  function dispatchAction(event, host) {
    const target = event.target instanceof Element ? event.target.closest("[data-action]") : null;
    if (!target || !host.contains(target)) return;
    const action = target.dataset.action;
    if (action !== "settings") sound("click");
    if (target.dataset.scheduleId && modal) modal.scheduleId = target.dataset.scheduleId;
    handleAction(action).catch((error) => showToast(error.message));
  }
  app.addEventListener("click", (event) => dispatchAction(event, app));
  dialog.addEventListener("click", (event) => dispatchAction(event, dialog));

  const icons = {
    wallet: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6.5A2.5 2.5 0 0 1 6.5 4H20v3H6.5a2.5 2.5 0 0 0 0 5H20v8H6.5A2.5 2.5 0 0 1 4 17.5z"/><path d="M4 7h15a2 2 0 0 1 2 2v3h-5a2 2 0 0 0 0 4h5"/><path d="M16 14h.01"/></svg>',
    settings: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7Z"/><path d="m19.4 15 .1.1a1.8 1.8 0 1 1-2.5 2.5l-.1-.1a1.8 1.8 0 0 0-3 .9v.2a1.8 1.8 0 1 1-3.6 0v-.2a1.8 1.8 0 0 0-3-.9l-.1.1a1.8 1.8 0 1 1-2.5-2.5l.1-.1a1.8 1.8 0 0 0-.9-3h-.2a1.8 1.8 0 1 1 0-3.6h.2a1.8 1.8 0 0 0 .9-3l-.1-.1a1.8 1.8 0 1 1 2.5-2.5l.1.1a1.8 1.8 0 0 0 3-.9v-.2a1.8 1.8 0 1 1 3.6 0v.2a1.8 1.8 0 0 0 3 .9l.1-.1a1.8 1.8 0 1 1 2.5 2.5l-.1.1a1.8 1.8 0 0 0 .9 3h.2a1.8 1.8 0 1 1 0 3.6h-.2a1.8 1.8 0 0 0-.9 3Z"/></svg>',
    info: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-8h.01"/></svg>',
    globe: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18m0-18a14 14 0 0 0 0 18"/></svg>',
    bulb: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 18h6m-5 3h4m-2-19a7 7 0 0 0-4 12.7c.5.4 1 1 1 1.8h6c0-.8.5-1.4 1-1.8A7 7 0 0 0 12 2Z"/></svg>',
    person: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4.5 21a7.5 7.5 0 0 1 15 0"/></svg>',
    edit: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 5 4 4M4 20l4-.8L19 8a2.1 2.1 0 0 0-3-3L5 16z"/></svg>',
    check: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 4 4L19 6"/></svg>',
    close: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg>',
    plus: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
    arrow: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14m-6-6 6 6-6 6"/></svg>',
    income: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5m-6 6 6-6 6 6"/></svg>',
    expense: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14m6-6-6 6-6-6"/></svg>',
    briefcase: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="7" width="18" height="14" rx="2"/><path d="M8 7V4h8v3m-13 6h18m-11 0v2h4v-2"/></svg>',
    target: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/></svg>',
    trash: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16m-10 4v6m4-6v6M6 7l1 14h10l1-14M9 7V4h6v3"/></svg>',
    exit: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>'
  };

  const businessSectors = [
    { id: "manufacturing", ru: "Производство", en: "Manufacturing" },
    { id: "retail", ru: "Розничная торговля", en: "Retail" },
    { id: "wholesale", ru: "Оптовая торговля", en: "Wholesale" },
    { id: "construction", ru: "Строительство и ремонт", en: "Construction and renovation" },
    { id: "technology", ru: "IT и технологии", en: "IT and technology" },
    { id: "professional_services", ru: "Профессиональные услуги", en: "Professional services" },
    { id: "food_service", ru: "Общепит и продукты", en: "Food and hospitality" },
    { id: "agriculture", ru: "Сельское хозяйство", en: "Agriculture" },
    { id: "transport", ru: "Транспорт и логистика", en: "Transport and logistics" },
    { id: "healthcare", ru: "Здравоохранение", en: "Healthcare" },
    { id: "education", ru: "Образование", en: "Education" },
    { id: "finance", ru: "Финансы и страхование", en: "Finance and insurance" },
    { id: "real_estate", ru: "Недвижимость", en: "Real estate" },
    { id: "tourism", ru: "Туризм и гостиничный бизнес", en: "Tourism and lodging" },
    { id: "energy", ru: "Энергетика и коммунальные услуги", en: "Energy and utilities" },
    { id: "media", ru: "Медиа и маркетинг", en: "Media and marketing" },
    { id: "other", ru: "Другое", en: "Other" }
  ];
  const businessTransactionCategories = {
    Income: [
      { id: "sales", ru: "Продажа товаров", en: "Product sales" },
      { id: "services", ru: "Услуги", en: "Services" },
      { id: "contracts", ru: "Контракты и проекты", en: "Contracts and projects" },
      { id: "rental_income", ru: "Доход от аренды", en: "Rental income" },
      { id: "other_income", ru: "Прочие операционные поступления", en: "Other operating income" }
    ],
    Expense: [
      { id: "cost_of_goods", ru: "Себестоимость и закупки", en: "Cost of goods and purchases" },
      { id: "payroll", ru: "Зарплата и персонал", en: "Payroll and staff" },
      { id: "rent", ru: "Аренда", en: "Rent" },
      { id: "taxes", ru: "Налоги", en: "Taxes" },
      { id: "duties", ru: "Пошлины и сборы", en: "Duties and fees" },
      { id: "utilities", ru: "Коммунальные расходы", en: "Utilities" },
      { id: "marketing", ru: "Маркетинг и реклама", en: "Marketing and advertising" },
      { id: "transport", ru: "Транспорт и доставка", en: "Transport and delivery" },
      { id: "supplies", ru: "Материалы и расходники", en: "Materials and supplies" },
      { id: "equipment", ru: "Оборудование", en: "Equipment" },
      { id: "software", ru: "Программы и связь", en: "Software and communications" },
      { id: "professional_services", ru: "Профессиональные услуги", en: "Professional services" },
      { id: "loan_interest", ru: "Проценты по кредиту", en: "Loan interest" },
      { id: "other_expense", ru: "Прочие расходы", en: "Other expenses" }
    ]
  };

  const text = {
    ru: {
      personalFinance: "Личные финансы", welcome: "Деньги под контролем.", welcomeLead: "Спокойное и ясное пространство для ваших ежедневных финансов.",
      start: "Начать", purpose: "Для чего вы будете использовать MoniWatch?", business: "Для бизнеса", personal: "Для себя",
      businessDesc: "Финансы компании, команды или бизнеса", personalDesc: "Бюджет, расходы и личные накопления",
      chooseAgain: "Вернуться к выбору",
      businessSetupTitle: "Настройка бизнес-профиля", businessSetupLead: "Укажите владельца, компанию и начальный остаток. Позже данные можно будет изменить.",
      ownerName: "Ваше имя", businessName: "Название компании или бизнеса", businessCategory: "Сфера деятельности",
      openingBalance: "Начальный денежный остаток", openingBalanceHint: "Наличные и средства на счетах на дату начала учета.",
      createBusiness: "Создать бизнес-профиль", businessOverview: "Финансовая сводка по внесенным операциям",
      cashFlow: "Движение денежных средств", revenue: "Поступления", expenses: "Расходы", netProfit: "Расчетная прибыль",
      profitMargin: "Рентабельность продаж", incomeSeries: "Поступления", expenseSeries: "Расходы", profitSeries: "Результат",
      range30: "30 дней", range90: "90 дней", range365: "12 месяцев", expenseBreakdown: "Структура расходов",
      incomeBreakdown: "Структура поступлений", recentBusinessTransactions: "Последние операции",
      noBusinessTransactions: "Добавьте операцию, чтобы увидеть финансовую динамику.",
      businessFinancialNotice: "Управленческая сводка по внесенным денежным операциям, не бухгалтерская или налоговая отчетность. Налоговые правила и пошлины зависят от страны и здесь не рассчитываются.",
      businessIncome: "Добавить поступление", businessExpense: "Добавить расход", profitReport: "Прибыль",
      profitReportTitle: "Расчет прибыли", profitReportNote: "Поступления минус внесенные расходы за выбранный период. Это ориентир по введенным данным, а не бухгалтерская или налоговая прибыль.",
      rent: "Аренда", taxes: "Налоги", duties: "Пошлина", category: "Статья",
      requiredBusinessDetails: "Укажите имя, название бизнеса, сферу, валюту и корректный начальный остаток.",
      noData: "Нет данных", otherCategories: "Другие статьи", allTime: "Все время",
      currencyTitle: "В какой валюте вести учёт?", currencyDesc: "Выберите основную валюту для баланса и операций.",
      currency: "Валюта", continue: "Продолжить", goalAsk: "У вас есть конкретная цель накопления?",
      goalAskDesc: "Например, отпуск, автомобиль или финансовая подушка. Цель можно добавить позже.",
      yesGoal: "Добавить цель", notNow: "Не сейчас", goalTitle: "Цель накопления", goalName: "На что копим?",
      goalAmount: "Стоимость цели", saveGoal: "Сохранить цель", cancel: "Отмена", balanceAsk: "С какого баланса начнём?",
      currentBalance: "Текущий баланс", nameAsk: "Как к вам обращаться?", yourName: "Ваше имя",
      personalSpace: "Ваше имя будет отображаться в личном пространстве.", complete: "Продолжить",
      hello: "Добро пожаловать", quote: "Небольшие регулярные решения создают большой запас прочности.",
      settings: "Настройки", info: "Информация", income: "Добавить доход", expense: "Добавить расход",
      scheduledExpenses: "Обязательные расходы", scheduledIncome: "Обязательные доходы",
      recent: "Последние операции", emptyTransactions: "Операций пока нет", goalOf: "Цель",
      remaining: "Осталось", reached: "Цель достигнута!", editGoal: "Изменить цель", addGoal: "Добавить цель накопления",
      removeGoal: "Удалить цель", theme: "Тема", dark: "Тёмная", light: "Светлая", language: "Язык",
      animations: "Плавные анимации", resetHistory: "Сбросить историю операций", resetBalance: "Сбросить баланс",
      resetAccount: "Сбросить аккаунт", done: "Готово", currencyNote: "Смена валюты меняет обозначение, но не пересчитывает суммы.",
      amount: "Сумма", description: "Описание", save: "Сохранить", goalPrompt: "Создайте цель и следите за накоплениями.",
      goalProgress: "накоплено", scheduled: "Регулярные операции", scheduleName: "Название", interval: "Каждые",
      period: "Период", firstDate: "Ближайшая дата", addSchedule: "Добавить", noSchedules: "Пока нет регулярных операций.",
      days: "Дней", weeks: "Недель", months: "Месяцев", years: "Лет", about: "О MoniWatch",
      version: "Версия", developer: "Разработчик", beta: "Дата бета-разработки",
      confirmDelete: "Вы уверены? Это действие нельзя отменить.", yes: "Да", no: "Нет",
      invalidAmount: "Введите сумму больше нуля.", requiredName: "Заполните это поле.",
      unknownDate: "Дата неизвестна",
      requiredGoal: "Укажите название и стоимость цели больше нуля.", saved: "Сохранено",
      resetHistoryQuestion: "Удалить историю? Баланс останется без изменений.",
      resetBalanceQuestion: "Обнулить баланс? История операций сохранится.",
      resetAccountQuestion: "Удалить профиль, настройки, баланс и историю операций?",
      expenseDue: "Наступил срок обязательной операции:",
      confirmSchedule: "Добавить эту операцию в историю и обновить баланс?",
      account: "Профиль", action: "Действие", noTransactions: "Здесь появятся ваши операции",
      exit: "Выход"
// в en:

    },
    en: {
      personalFinance: "Personal finance", welcome: "Your money, in balance.", welcomeLead: "A calm, clear space for your everyday finances.",
      start: "Get started", purpose: "What will you use MoniWatch for?", business: "For business", personal: "For myself",
      businessDesc: "Company, team, or business finances", personalDesc: "Budget, spending, and personal savings",
      chooseAgain: "Back to choices",
      businessSetupTitle: "Set up your business", businessSetupLead: "Add the owner, company, and opening balance. You can update these details later.",
      ownerName: "Your name", businessName: "Company or business name", businessCategory: "Industry",
      openingBalance: "Opening cash balance", openingBalanceHint: "Cash and bank funds available when you start tracking.",
      createBusiness: "Create business profile", businessOverview: "Financial overview of recorded transactions",
      cashFlow: "Cash flow", revenue: "Income", expenses: "Expenses", netProfit: "Estimated profit",
      profitMargin: "Profit margin", incomeSeries: "Income", expenseSeries: "Expenses", profitSeries: "Net",
      range30: "30 days", range90: "90 days", range365: "12 months", expenseBreakdown: "Expenses by category",
      incomeBreakdown: "Income by category", recentBusinessTransactions: "Recent transactions",
      noBusinessTransactions: "Add a transaction to see your financial trend.",
      businessFinancialNotice: "A management summary of recorded cash transactions, not financial statements or a tax return. Tax and customs rules vary by country and are not calculated here.",
      businessIncome: "Add income", businessExpense: "Add expense", profitReport: "Profit",
      profitReportTitle: "Profit calculation", profitReportNote: "Recorded income minus recorded expenses for the selected period. This is an estimate based on entered data, not accounting or taxable profit.",
      rent: "Rent", taxes: "Taxes", duties: "Duty", category: "Category",
      requiredBusinessDetails: "Enter your name, business name, industry, currency, and a valid opening balance.",
      noData: "No data", otherCategories: "Other categories", allTime: "All time",
      currencyTitle: "Which currency do you use?", currencyDesc: "Choose the main currency for your balance and transactions.",
      currency: "Currency", continue: "Continue", goalAsk: "Do you have a specific savings goal?",
      goalAskDesc: "For example, a trip, a car, or an emergency fund. You can add a goal later.",
      yesGoal: "Add a goal", notNow: "Not now", goalTitle: "Savings goal", goalName: "What are you saving for?",
      goalAmount: "Target amount", saveGoal: "Save goal", cancel: "Cancel", balanceAsk: "What is your current balance?",
      currentBalance: "Current balance", nameAsk: "What should we call you?", yourName: "Your name",
      personalSpace: "Your name will appear in your personal workspace.", complete: "Continue",
      hello: "Welcome", quote: "Small, consistent choices build a stronger safety net.",
      settings: "Settings", info: "Information", income: "Add income", expense: "Add expense",
      scheduledExpenses: "Scheduled expenses", scheduledIncome: "Scheduled income",
      recent: "Recent transactions", emptyTransactions: "No transactions yet", goalOf: "Target",
      remaining: "Remaining", reached: "Goal reached!", editGoal: "Edit goal", addGoal: "Add savings goal",
      removeGoal: "Remove goal", theme: "Theme", dark: "Dark", light: "Light", language: "Language",
      animations: "Smooth animations", resetHistory: "Reset transaction history", resetBalance: "Reset balance",
      resetAccount: "Reset account", done: "Done", currencyNote: "Changing currency updates the symbol only; amounts are not converted.",
      amount: "Amount", description: "Description", save: "Save", goalPrompt: "Create a goal and track your savings.",
      goalProgress: "saved", scheduled: "Recurring transactions", scheduleName: "Name", interval: "Every",
      period: "Period", firstDate: "Next date", addSchedule: "Add", noSchedules: "No recurring transactions yet.",
      days: "Days", weeks: "Weeks", months: "Months", years: "Years", about: "About MoniWatch",
      version: "Version", developer: "Developer", beta: "Beta development date",
      confirmDelete: "Are you sure? This action cannot be undone.", yes: "Yes", no: "No",
      invalidAmount: "Enter an amount greater than zero.", requiredName: "Please fill in this field.",
      unknownDate: "Unknown date",
      requiredGoal: "Enter a name and a target amount greater than zero.", saved: "Saved",
      resetHistoryQuestion: "Delete the transaction history? Your balance will remain unchanged.",
      resetBalanceQuestion: "Set your balance to zero? Transaction history will remain.",
      resetAccountQuestion: "Delete your profile, settings, balance, and transaction history?",
      expenseDue: "A scheduled transaction is due:",
      confirmSchedule: "Add this transaction to history and update the balance?",
      account: "Profile", action: "Action", noTransactions: "Your transactions will appear here",
      exit: "Exit"
    }

  };
  const t = (key) => text[profile?.Language === "en" ? "en" : "ru"][key] || key;
  const tr = (value) => value === "Expense" ? (profile.Language === "en" ? "Expense" : "Расход") :
    value === "Income" ? (profile.Language === "en" ? "Income" : "Доход") : value;
  const formatMoney = (value) => `${Number(value || 0).toLocaleString(profile.Language === "en" ? "en-US" : "ru-RU", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${profile.Currency || ""}`;
  const formatDate = (date) => {
    const parsedDate = new Date(date);
    return Number.isFinite(parsedDate.getTime())
      ? parsedDate.toLocaleDateString(profile.Language === "en" ? "en-US" : "ru-RU", { day: "numeric", month: "short" })
      : t("unknownDate");
  };
  const localDateInputValue = (date = new Date()) => {
    const localDate = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
    return localDate.toISOString().slice(0, 10);
  };
  const esc = (value) => String(value ?? "").replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char]));
  const cloneProfile = () => JSON.parse(JSON.stringify(profile));

  function bridge(message) {
    if (window.chrome?.webview) window.chrome.webview.postMessage(JSON.stringify(message));
  }

  function persist() {
    const id = String(nextRequestId++);
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        pendingSaves.delete(id);
        reject(new Error(profile.Language === "en" ? "Save timed out." : "Истекло время ожидания сохранения."));
      }, 10000);
      pendingSaves.set(id, { resolve, reject, timer });
      bridge({ type: "saveProfile", id, profile });
    });
  }

  function updateProfile(change, rerender = true) {
    const operation = profileUpdateQueue.then(async () => {
      const previous = cloneProfile();
      try {
        change();
        await persist();
        if (rerender) render();
        return true;
      } catch (error) {
        profile = previous;
        showToast(error.message);
        if (rerender) render();
        return false;
      }
    });
    profileUpdateQueue = operation.then(() => undefined, () => undefined);
    return operation;
  }

  function sound(name) { bridge({ type: "playSound", sound: name }); }
  function showToast(message) {
    toast.textContent = message;
    toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("show"), 2600);
  }

  function setFormBusy(busy) {
    dialog.querySelectorAll("#dialog-message input, #dialog-message select, #dialog-actions button")
      .forEach((element) => { element.disabled = busy; });
  }

  function showStartupError(message) {
    const panel = document.createElement("section");
    panel.className = "screen setup-card glass startup-failure";
    const title = document.createElement("h2");
    title.textContent = "Интерфейс не подключился";
    const details = document.createElement("p");
    details.className = "muted";
    details.textContent = message;
    const retry = document.createElement("button");
    retry.className = "button primary";
    retry.type = "button";
    retry.textContent = "Повторить подключение";
    retry.addEventListener("click", () => {
      panel.remove();
      bridge({ type: "ready" });
      setTimeout(() => {
        if (!profile) showStartupError(message);
      }, 3000);
    });
    panel.append(title, details, retry);
    app.replaceChildren(panel);
  }

  function openDialog(title, message, actions) {
    modalOnDialogCancel = modal;
    document.querySelector("#dialog-title").textContent = title;
    document.querySelector("#dialog-message").textContent = message;
    const host = document.querySelector("#dialog-actions");
    host.innerHTML = "";
    actions.forEach(({ label, primary = false, action }) => {
      const button = document.createElement("button");
      button.className = `button ${primary ? "primary" : "ghost"}`;
      button.textContent = label;
      button.addEventListener("click", () => {
        modalOnDialogCancel = null;
        dialog.close();
        action?.();
      }, { once: true });
      host.append(button);
    });
    if (!dialog.open) dialog.showModal();
  }

  function iconButton(icon, label, action) {
    return `<button class="icon-button" type="button" aria-label="${esc(label)}" title="${esc(label)}" data-action="${action}">${icons[icon]}</button>`;
  }

  function button(label, action, style = "ghost", icon = null, extra = "") {
    return `<button class="button ${style} ${extra}" type="button" data-action="${action}">${icon ? icons[icon] : ""}${esc(label)}</button>`;
  }

  function shell(content, toolbar = "", screenClass = "") {
    return `<section class="screen ${screenClass}">
      <header class="topbar"><div class="brand"><span class="brand-mark">M</span><span>MONIWATCH</span></div><div class="toolbar">${toolbar}</div></header>
      ${content}
    </section>`;
  }

  function render() {
    if (!profile) return;
    if (!modal && dialog.open) {
      modalOnDialogCancel = null;
      dialog.close();
    }
    app.classList.toggle("business-mode", profile.Mode === "business" && screen !== "welcome" && screen !== "purpose");
    document.documentElement.dataset.theme = profile.Theme === "light" ? "light" : "dark";
    document.documentElement.dataset.motion = profile.IsAnimationsEnabled === false ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "off" : "on";
    document.documentElement.lang = profile.Language === "en" ? "en" : "ru";
    switch (screen) {
      case "welcome": renderWelcome(); break;
      case "purpose": renderPurpose(); break;
      case "businessSetup": renderBusinessSetup(); break;
      case "business": renderBusiness(); break;
      case "currency": renderCurrency(); break;
      case "goalChoice": renderGoalChoice(); break;
      case "balance": renderBalanceSetup(); break;
      case "name": renderNameSetup(); break;
      case "dashboard": renderDashboard(); break;
      default: screen = "welcome"; renderWelcome();
    }
    if (modal) renderModal();
    attachActions();
  }

  function renderWelcome() {
    app.innerHTML = `<section class="screen"><div class="hero">
      <span class="eyebrow">PERSONAL FINANCE, MADE CALM</span>
      <h1>${esc(t("welcome"))}</h1><p class="lead">${esc(t("welcomeLead"))}</p>
      ${button(t("start"), "start", "primary", "arrow")}
    </div></section>`;
  }

  function renderPurpose() {
    app.innerHTML = shell(`<div class="hero center" style="margin-top:7vh">
      <span class="eyebrow">MONIWATCH</span><h2>${esc(t("purpose"))}</h2>
      <div class="choice-grid">
        <button class="choice-card glass" data-action="business"><div class="choice-icon">${icons.briefcase}</div><h3>${esc(t("business"))}</h3><p>${esc(t("businessDesc"))}</p></button>
        <button class="choice-card glass" data-action="personal"><div class="choice-icon">${icons.person}</div><h3>${esc(t("personal"))}</h3><p>${esc(t("personalDesc"))}</p></button>
      </div>
    </div>`);
  }

  function renderBusinessSetup() {
    const language = profile.Language === "en" ? "en" : "ru";
    const sectorOptions = businessSectors.map((sector) =>
      `<option value="${sector.id}" ${sector.id === profile.BusinessCategory ? "selected" : ""}>${esc(sector[language])}</option>`
    ).join("");
    const currencyOptions = currencies.map((currency) =>
      `<option value="${esc(currency)}" ${currency === profile.Currency ? "selected" : ""}>${esc(currency)}</option>`
    ).join("");
    app.innerHTML = shell(`<section class="business-setup-card panel glass">
      <div class="business-setup-intro"><span class="eyebrow">${esc(t("business"))}</span>
        <h1>${esc(t("businessSetupTitle"))}</h1><p>${esc(t("businessSetupLead"))}</p></div>
      <div class="business-setup-grid">
        <label class="field"><span>${esc(t("ownerName"))}</span><input id="business-owner" class="input" maxlength="80" value="${esc(profile.Name)}" autocomplete="name" autofocus></label>
        <label class="field"><span>${esc(t("businessName"))}</span><input id="business-name" class="input" maxlength="120" value="${esc(profile.BusinessName)}" autocomplete="organization"></label>
        <label class="field"><span>${esc(t("businessCategory"))}</span><select id="business-category" class="input">${sectorOptions}</select></label>
        <label class="field"><span>${esc(t("currency"))}</span><select id="business-currency" class="input">${currencyOptions}</select></label>
        <label class="field"><span>${esc(t("openingBalance"))}</span><input id="business-opening-balance" class="input" type="number" min="0" step="0.01" value="${Number(profile.Balance || 0)}"></label>
      </div>
      <p class="business-setup-note">${esc(t("openingBalanceHint"))}</p>
      <div class="button-row">${button(t("chooseAgain"), "chooseAgain", "ghost")}${button(t("createBusiness"), "saveBusinessSetup", "primary", "check")}</div>
    </section>`, "", "business-setup-screen");
  }

  function renderBusiness() {
    const summary = businessPeriodSummary();
    const margin = summary.income > 0 ? summary.net / summary.income * 100 : null;
    const latest = [...(profile.Transactions || [])]
      .sort((a, b) => new Date(b.Date) - new Date(a.Date)).slice(0, 8);
    const latestMarkup = latest.length ? latest.map((item) => {
      const income = item.Type === "Income";
      const category = businessCategoryLabel(item.Category, item.Type);
      return `<article class="business-transaction ${income ? "income" : "expense"}">
        <span class="business-transaction-mark">${income ? icons.income : icons.expense}</span>
        <span class="business-transaction-info"><strong>${esc(item.Description || category)}</strong><small>${esc(category)} · ${esc(formatDate(item.Date))}</small></span>
        <strong class="business-transaction-amount">${income ? "+" : "−"}${esc(formatMoney(item.Amount))}</strong>
      </article>`;
    }).join("") : `<div class="business-empty">${esc(t("noBusinessTransactions"))}</div>`;
    const toolbar = `${iconButton("info", t("info"), "info")}${iconButton("settings", t("settings"), "settings")}${iconButton("exit", t("exit"), "exit")}`;
    app.innerHTML = shell(`
      <header class="business-heading">
        <div><span class="eyebrow">${esc(businessSectorLabel(profile.BusinessCategory))}</span>
          <h1>${esc(profile.BusinessName || t("business"))}</h1>
          <p>${esc(t("businessOverview"))} · ${esc(profile.Name)}</p></div>
        <div class="business-heading-actions">
          ${button(t("businessIncome"), "income", "primary", "income")}
          ${button(t("businessExpense"), "expense", "ghost", "expense")}
        </div>
      </header>
      <section class="business-kpis" aria-label="${esc(t("businessOverview"))}">
        ${businessKpi(t("revenue"), summary.income, "income")}
        ${businessKpi(t("expenses"), summary.expenses, "expense")}
        ${businessKpi(t("netProfit"), summary.net, summary.net >= 0 ? "income" : "expense")}
        ${businessKpi(t("currentBalance"), Number(profile.Balance || 0), "cash", false)}
        <article class="business-kpi"><span>${esc(t("profitMargin"))}</span><strong>${margin === null ? "—" : `${margin.toFixed(1)}%`}</strong><small>${esc(t("range" + businessRangeDays))}</small></article>
      </section>
      <section class="business-panel glass business-chart-panel">
        <div class="business-panel-heading"><div><h2>${esc(t("cashFlow"))}</h2><p>${esc(t("businessFinancialNotice"))}</p></div>
          <div class="business-periods" role="group" aria-label="${esc(t("cashFlow"))}">
            ${button(t("range30"), "businessRange30", businessRangeDays === 30 ? "primary" : "ghost")}
            ${button(t("range90"), "businessRange90", businessRangeDays === 90 ? "primary" : "ghost")}
            ${button(t("range365"), "businessRange365", businessRangeDays === 365 ? "primary" : "ghost")}
          </div></div>
        ${businessChartMarkup()}
        <div class="business-chart-legend"><span><i class="income-dot"></i>${esc(t("incomeSeries"))}</span><span><i class="expense-dot"></i>${esc(t("expenseSeries"))}</span><span><i class="profit-dot"></i>${esc(t("profitSeries"))}</span></div>
      </section>
      <div class="business-quick-actions">
        ${button(t("profitReport"), "profitReport", "ghost", "target")}
        ${button(t("rent"), "rentTransaction", "ghost")}
        ${button(t("taxes"), "taxTransaction", "ghost")}
        ${button(t("duties"), "dutyTransaction", "ghost")}
      </div>
      <section class="business-lower-grid">
        <div class="business-panel glass business-breakdown-panel">
          <div class="business-panel-heading"><div><h2>${esc(t("expenseBreakdown"))}</h2><p>${esc(t("incomeBreakdown"))}</p></div></div>
          <div class="business-donuts">${businessDonutMarkup("Expense", t("expenseBreakdown"))}${businessDonutMarkup("Income", t("incomeBreakdown"))}</div>
        </div>
        <div class="business-panel glass business-recent-panel">
          <div class="business-panel-heading"><h2>${esc(t("recentBusinessTransactions"))}</h2></div>
          <div class="business-transaction-list">${latestMarkup}</div>
        </div>
      </section>`, toolbar, "business-screen");
  }

  function businessKpi(title, value, kind, isPeriod = true) {
    return `<article class="business-kpi ${kind}"><span>${esc(title)}</span><strong>${esc(formatMoney(value))}</strong><small>${esc(isPeriod ? t("range" + businessRangeDays) : t("allTime"))}</small></article>`;
  }

  function businessPeriodTransactions() {
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    if (businessRangeDays === 365) {
      start.setDate(1);
      start.setMonth(start.getMonth() - 11);
    } else {
      start.setDate(start.getDate() - businessRangeDays + 1);
    }
    const now = new Date();
    return (profile.Transactions || []).filter((item) => {
      const date = new Date(item.Date);
      return Number.isFinite(date.getTime()) && date >= start && date <= now;
    });
  }

  function businessPeriodSummary() {
    return businessPeriodTransactions().reduce((summary, item) => {
      const amount = Number(item.Amount) || 0;
      if (item.Type === "Income") summary.income += amount;
      else if (item.Type === "Expense") summary.expenses += amount;
      summary.net = summary.income - summary.expenses;
      return summary;
    }, { income: 0, expenses: 0, net: 0 });
  }

  function businessChartMarkup() {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const monthly = businessRangeDays === 365;
    const bucketCount = monthly ? 12 : businessRangeDays;
    const firstDate = new Date(today);
    if (monthly) firstDate.setDate(1);
    firstDate.setDate(firstDate.getDate() - (monthly ? 0 : businessRangeDays - 1));
    if (monthly) firstDate.setMonth(firstDate.getMonth() - 11);

    const buckets = Array.from({ length: bucketCount }, (_, index) => {
      const date = new Date(firstDate);
      if (monthly) date.setMonth(date.getMonth() + index);
      else date.setDate(date.getDate() + index);
      return {
        date,
        key: monthly ? `${date.getFullYear()}-${date.getMonth()}` : businessDayKey(date),
        income: 0,
        expenses: 0
      };
    });
    const bucketByKey = new Map(buckets.map((bucket) => [bucket.key, bucket]));
    businessPeriodTransactions().forEach((item) => {
      const date = new Date(item.Date);
      const key = monthly ? `${date.getFullYear()}-${date.getMonth()}` : businessDayKey(date);
      const bucket = bucketByKey.get(key);
      if (!bucket) return;
      if (item.Type === "Income") bucket.income += Number(item.Amount) || 0;
      else if (item.Type === "Expense") bucket.expenses += Number(item.Amount) || 0;
    });
    const values = buckets.flatMap((bucket) => [bucket.income, bucket.expenses, bucket.income - bucket.expenses]);
    let minValue = Math.min(0, ...values);
    let maxValue = Math.max(0, ...values);
    if (maxValue === minValue) maxValue = minValue + 1;
    const padding = (maxValue - minValue) * .08;
    minValue -= padding;
    maxValue += padding;

    const left = 74, right = 976, top = 24, bottom = 278;
    const x = (index) => bucketCount === 1 ? (left + right) / 2 : left + index / (bucketCount - 1) * (right - left);
    const y = (value) => bottom - (value - minValue) / (maxValue - minValue) * (bottom - top);
    const series = [
      { key: "income", className: "income-line", label: t("incomeSeries"), value: (bucket) => bucket.income },
      { key: "expenses", className: "expense-line", label: t("expenseSeries"), value: (bucket) => bucket.expenses },
      { key: "net", className: "profit-line", label: t("profitSeries"), value: (bucket) => bucket.income - bucket.expenses }
    ];
    const grid = Array.from({ length: 5 }, (_, index) => {
      const value = maxValue - index / 4 * (maxValue - minValue);
      const lineY = y(value);
      return `<line class="business-chart-gridline" x1="${left}" y1="${lineY}" x2="${right}" y2="${lineY}"></line>
        <text class="business-chart-axis" x="${left - 12}" y="${lineY + 4}" text-anchor="end">${esc(Math.round(value).toLocaleString(profile.Language === "en" ? "en-US" : "ru-RU"))}</text>`;
    }).join("");
    const lines = series.map((item) => {
      const points = buckets.map((bucket, index) => `${x(index)},${y(item.value(bucket))}`).join(" ");
      const markers = buckets.map((bucket, index) =>
        `<circle class="business-chart-point ${item.className}" cx="${x(index)}" cy="${y(item.value(bucket))}" r="${bucketCount > 90 ? 2 : 3}">
          <title>${esc(formatDate(bucket.date))} · ${esc(item.label)}: ${esc(formatMoney(item.value(bucket)))}</title></circle>`
      ).join("");
      return `<polyline class="business-chart-line ${item.className}" points="${points}"></polyline>${markers}`;
    }).join("");
    const tickIndexes = [...new Set([0, Math.round((bucketCount - 1) / 3), Math.round((bucketCount - 1) * 2 / 3), bucketCount - 1])];
    const labels = tickIndexes.map((index) =>
      `<text class="business-chart-axis" x="${x(index)}" y="316" text-anchor="middle">${esc(monthly
        ? buckets[index].date.toLocaleDateString(profile.Language === "en" ? "en-US" : "ru-RU", { month: "short", year: "2-digit" })
        : formatDate(buckets[index].date))}</text>`
    ).join("");
    return `<svg class="business-chart" viewBox="0 0 1000 340" role="img" aria-label="${esc(t("cashFlow"))}">
      ${grid}<line class="business-chart-zero" x1="${left}" y1="${y(0)}" x2="${right}" y2="${y(0)}"></line>
      ${lines}${labels}</svg>`;
  }

  function businessDayKey(date) {
    return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
  }

  function businessDonutMarkup(type, title) {
    const categoryTotals = new Map();
    businessPeriodTransactions().filter((item) => item.Type === type).forEach((item) => {
      const key = item.Category || (type === "Income" ? "other_income" : "other_expense");
      categoryTotals.set(key, (categoryTotals.get(key) || 0) + (Number(item.Amount) || 0));
    });
    const categories = [...categoryTotals.entries()].sort((a, b) => b[1] - a[1]);
    const visible = categories.slice(0, 5).map(([id, amount]) => ({
      id, amount, label: businessCategoryLabel(id, type)
    }));
    if (categories.length > 5) {
      visible.push({
        id: "other-categories",
        amount: categories.slice(5).reduce((sum, item) => sum + item[1], 0),
        label: t("otherCategories")
      });
    }
    const total = visible.reduce((sum, category) => sum + category.amount, 0);
    const colors = ["#8cdaa3", "#7daeff", "#e7b874", "#cd91e8", "#f08078", "#85c7c0"];
    let degrees = 0;
    const stops = visible.map((category, index) => {
      const end = degrees + (total ? category.amount / total * 360 : 0);
      const stop = `${colors[index % colors.length]} ${degrees.toFixed(2)}deg ${end.toFixed(2)}deg`;
      degrees = end;
      return stop;
    });
    const donutStyle = total
      ? `--donut:conic-gradient(${stops.join(",")})`
      : "--donut:conic-gradient(var(--line) 0deg 360deg)";
    const legend = visible.map((category, index) => {
      const percent = total ? category.amount / total * 100 : 0;
      return `<li><i style="--category-color:${colors[index % colors.length]}"></i>
        <span>${esc(category.label)}</span><strong>${percent.toFixed(0)}%</strong></li>`;
    }).join("");
    return `<article class="business-donut-card">
      <h3>${esc(title)}</h3><div class="business-donut-content">
        <div class="business-donut ${total ? "" : "no-data"}" style="${donutStyle}" role="img" aria-label="${esc(title)}: ${esc(formatMoney(total))}">
          <span>${esc(total ? formatMoney(total) : t("noData"))}</span></div>
        <ul class="business-donut-legend">${legend || `<li class="muted">${esc(t("noData"))}</li>`}</ul>
      </div></article>`;
  }

  function businessSectorLabel(id) {
    const language = profile.Language === "en" ? "en" : "ru";
    return businessSectors.find((sector) => sector.id === id)?.[language] || businessSectors[businessSectors.length - 1][language];
  }

  function businessCategoryLabel(id, type) {
    const language = profile.Language === "en" ? "en" : "ru";
    return businessTransactionCategories[type]?.find((category) => category.id === id)?.[language] ||
      businessTransactionCategories[type]?.[businessTransactionCategories[type].length - 1]?.[language] || "";
  }

  function setupCard(kicker, title, description, body) {
    app.innerHTML = shell(`<section class="setup-card glass">
      <div class="center"><span class="eyebrow">${esc(kicker)}</span><h2>${esc(title)}</h2><p class="muted">${esc(description)}</p></div>
      ${body}
    </section>`);
  }

  function renderCurrency() {
    const options = currencies.map((currency) => `<option value="${esc(currency)}" ${currency === profile.Currency ? "selected" : ""}>${esc(currency)}</option>`).join("");
    setupCard(t("currency"), t("currencyTitle"), t("currencyDesc"),
      `<label class="field"><span>${esc(t("currency"))}</span><select class="input" id="currency">${options}</select></label>${button(t("continue"), "currencyNext", "primary", "arrow", "full")}`);
  }

  function renderGoalChoice() {
    setupCard("MONIWATCH", t("goalAsk"), t("goalAskDesc"),
      `<div class="button-row">${button(t("yesGoal"), "initialGoal", "primary", "check", "full")}${button(t("notNow"), "skipGoal", "ghost", "close", "full")}</div>`);
  }

  function renderBalanceSetup() {
    setupCard(t("personal"), t("balanceAsk"), `${t("currentBalance")} · ${esc(profile.Currency)}`,
      `<label class="field"><span>${esc(t("currentBalance"))}</span><input id="setup-balance" class="input" type="number" step="0.01" value="${Number(profile.Balance || 0)}" autofocus></label>${button(t("continue"), "balanceNext", "primary", "arrow", "full")}`);
  }

  function renderNameSetup() {
    setupCard(t("personal"), t("nameAsk"), t("personalSpace"),
      `<label class="field"><span>${icons.person} ${esc(t("yourName"))}</span><input id="setup-name" class="input" maxlength="80" value="${esc(profile.Name)}" autocomplete="name" autofocus></label>${button(t("complete"), "nameNext", "primary", "arrow", "full")}`);
  }

  function renderDashboard() {
    const name = profile.Name || t("personal");
    const hour = new Date().getHours();
    const greeting = profile.Language === "en"
      ? hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening"
      : hour < 12 ? "Доброе утро" : hour < 18 ? "Добрый день" : "Добрый вечер";
    const toolbar = `${iconButton("info", t("info"), "info")}${iconButton("settings", t("settings"), "settings")}${iconButton("exit", t("exit"), "exit")}`;
    const goal = profile.SavingsGoal ? goalMarkup(profile.SavingsGoal) :
      `<div class="goal"><div class="goal-head"><span class="choice-icon">${icons.bulb}</span><h3>${esc(t("goalPrompt"))}</h3></div>${button(t("addGoal"), "editGoal", "ghost", "plus")}</div>`;
    const transactions = [...(profile.Transactions || [])].sort((a, b) => new Date(b.Date) - new Date(a.Date)).slice(0, 30);
    const transactionMarkup = transactions.length ? transactions.map((item, index) => {
      const expense = item.Type === "Expense";
      return `<article class="transaction ${expense ? "expense" : "income"}" style="animation-delay:${Math.min(index, 9) * 40}ms">
        <div class="transaction-icon">${expense ? icons.expense : icons.income}</div>
        <div><div class="transaction-title">${esc(item.Description || tr(item.Type))}</div><div class="transaction-date">${esc(formatDate(item.Date))} · ${esc(tr(item.Type))}</div></div>
        <div class="transaction-amount">${expense ? "−" : "+"}${esc(formatMoney(item.Amount))}</div>
      </article>`;
    }).join("") : `<div class="empty">${icons.wallet}<strong>${esc(t("emptyTransactions"))}</strong><span>${esc(t("noTransactions"))}</span></div>`;
    app.innerHTML = shell(`
      <div class="dashboard-head"><div><span class="eyebrow">${esc(greeting)}</span><h1>${esc(name)}</h1><p>${esc(t("quote"))}</p></div></div>
      <div class="dashboard-grid">
        <section class="panel glass">
          <div class="balance-label">${esc(t("currentBalance"))}</div><div class="balance">${esc(formatMoney(profile.Balance))}</div>
          <div class="actions">${button(t("income"), "income", "primary", "income")}${button(t("expense"), "expense", "ghost", "expense")}</div>
          <div class="quick-actions">${button(t("scheduledIncome"), "schedulesIncome", "ghost")}${button(t("scheduledExpenses"), "schedulesExpense", "ghost")}</div>
          ${goal}
        </section>
        <section class="panel glass">
          <div class="transactions-head"><h2>${esc(t("recent"))}</h2>${iconButton("plus", t("income"), "income")}</div>
          <div class="transaction-list">${transactionMarkup}</div>
        </section>
      </div>`, toolbar);
  }

  function goalMarkup(goal) {
    const balance = Math.max(0, Number(profile.Balance || 0));
    const target = Math.max(0.01, Number(goal.TargetAmount || 0));
    const percent = Math.min(100, Math.max(0, balance / target * 100));
    const remaining = Math.max(0, target - balance);
    return `<div class="goal">
      <div class="goal-head"><span class="choice-icon">${icons.bulb}</span><h3>${esc(goal.Description)}</h3>${button("", "editGoal", "ghost", "edit")}</div>
      <div class="goal-meta">${esc(t("goalOf"))}: ${esc(formatMoney(target))}</div>
      <div class="progress-track"><div class="progress" style="width:${percent}%"></div></div>
      <div class="goal-footer"><span>${esc(formatMoney(Math.min(balance, target)))} · ${percent.toFixed(0)}% ${esc(t("goalProgress"))}</span><span>${remaining > 0 ? `${esc(t("remaining"))}: ${esc(formatMoney(remaining))}` : esc(t("reached"))}</span></div>
      <div class="quick-actions">${button(t("editGoal"), "editGoal", "ghost", "edit")}${button(t("removeGoal"), "removeGoal", "danger", "trash")}</div>
    </div>`;
  }

  function submitInputOnEnter(input) {
    input.addEventListener("keydown", (event) => {
      if (event.key !== "Enter") return;
      event.preventDefault();
      const action = input.id === "setup-name" ? "nameNext" :
        input.id === "setup-balance" ? "balanceNext" :
        input.id.startsWith("business-") ? "saveBusinessSetup" :
        input.id === "goal-amount" || input.id === "goal-description" ? "saveGoal" :
        input.id === "transaction-amount" || input.id === "transaction-description" ? "saveTransaction" :
        input.id.startsWith("schedule-") ? "saveSchedule" : null;
      if (action) handleAction(action).catch((error) => showToast(error.message));
    });
  }

  function attachActions() {
    app.querySelectorAll("input").forEach(submitInputOnEnter);
    dialog.querySelectorAll("#dialog-message input").forEach(submitInputOnEnter);
  }

  async function handleAction(action) {
    switch (action) {
      case "exit":
        return openDialog(t("exit"), profile.Language === "en" ? "Close MoniWatch?" : "Закрыть MoniWatch?", [
        { label: t("no") },
        { label: t("yes"), primary: true, action: () => bridge({ type: "exit" }) }
      ]);
      case "start": screen = "purpose"; render(); return;
      case "business":
        screen = "businessSetup"; render(); return;
      case "personal":
        if (!await updateProfile(() => { profile.Mode = "personal"; }, false)) return;
        continueSetup(); render(); return;
      case "chooseAgain":
        if (!await updateProfile(() => { profile.Mode = null; }, false)) return;
        screen = "purpose"; render(); return;
      case "saveBusinessSetup": {
        const ownerName = document.querySelector("#business-owner")?.value.trim();
        const businessName = document.querySelector("#business-name")?.value.trim();
        const category = document.querySelector("#business-category")?.value;
        const currency = document.querySelector("#business-currency")?.value;
        const openingBalance = parseAmount(document.querySelector("#business-opening-balance")?.value);
        if (!ownerName || !businessName || !category || !currency || openingBalance === null) {
          return showToast(t("requiredBusinessDetails"));
        }
        if (!await updateProfile(() => {
          profile.Mode = "business";
          profile.Name = ownerName;
          profile.BusinessName = businessName;
          profile.BusinessCategory = category;
          profile.BusinessSetupComplete = true;
          profile.Currency = currency;
          profile.IsCurrencySelected = true;
          profile.Balance = openingBalance;
          profile.IsSetupComplete = true;
        }, false)) return;
        sound("apply"); screen = "business"; render(); return;
      }
      case "businessRange30": businessRangeDays = 30; render(); return;
      case "businessRange90": businessRangeDays = 90; render(); return;
      case "businessRange365": businessRangeDays = 365; render(); return;
      case "rentTransaction": modal = { kind: "transaction", type: "Expense", category: "rent" }; render(); return;
      case "taxTransaction": modal = { kind: "transaction", type: "Expense", category: "taxes" }; render(); return;
      case "dutyTransaction": modal = { kind: "transaction", type: "Expense", category: "duties" }; render(); return;
      case "profitReport": modal = { kind: "profit" }; render(); return;
      case "currencyNext": {
        const currency = document.querySelector("#currency")?.value;
        if (!currency) return;
        if (!await updateProfile(() => { profile.Currency = currency; profile.IsCurrencySelected = true; }, false)) return;
        sound("apply"); continueSetup(); render(); return;
      }
      case "initialGoal": modal = { kind: "goal", initial: true }; render(); return;
      case "cancelInitialGoal": modal = null; screen = "goalChoice"; render(); return;
      case "skipGoal":
        if (!await updateProfile(() => { profile.HasCompletedSavingsGoalSetup = true; }, false)) return;
        sound("apply"); continueSetup(); render(); return;
      case "balanceNext": {
        const amount = parseAmount(document.querySelector("#setup-balance")?.value);
        if (amount === null) return showToast(t("invalidAmount"));
        if (!await updateProfile(() => { profile.Balance = amount; }, false)) return;
        sound("apply"); screen = "name"; render(); return;
      }
      case "nameNext": {
        const name = document.querySelector("#setup-name")?.value.trim();
        if (!name) return showToast(t("requiredName"));
        if (!await updateProfile(() => { profile.Name = name; profile.IsSetupComplete = true; }, false)) return;
        sound("apply"); screen = "dashboard"; render(); return;
      }
      case "income": modal = { kind: "transaction", type: "Income" }; render(); return;
      case "expense": modal = { kind: "transaction", type: "Expense" }; render(); return;
      case "saveTransaction": return saveTransaction();
      case "settings":
        sound("settings");
        modal = { kind: "settings" };
        render();
        return;
      case "info": modal = { kind: "info" }; render(); return;
      case "done": modal = null; render(); return;
      case "saveGoal": return saveGoal();
      case "editGoal": modal = { kind: "goal", initial: false }; render(); return;
      case "removeGoal": return confirmAction(t("removeGoal"), t("confirmDelete"), async () => {
        if (await updateProfile(() => { profile.SavingsGoal = null; }, false)) { sound("apply"); modal = null; render(); }
      });
      case "schedulesIncome": modal = { kind: "schedules", income: true }; render(); return;
      case "schedulesExpense": modal = { kind: "schedules", income: false }; render(); return;
      case "saveSchedule": return saveSchedule();
      case "removeSchedule": return removeSchedule(elementScheduleId());
      case "resetHistory": return confirmAction(t("resetHistory"), t("resetHistoryQuestion"), async () => {
        if (await updateProfile(() => { profile.Transactions = []; }, false)) { sound("apply"); modal = { kind: "settings" }; render(); }
      });
      case "resetBalance": return confirmAction(t("resetBalance"), t("resetBalanceQuestion"), async () => {
        if (await updateProfile(() => { profile.Balance = 0; }, false)) { sound("apply"); modal = { kind: "settings" }; render(); }
      });
      case "resetAccount": return confirmAction(t("resetAccount"), t("resetAccountQuestion"), async () => {
        await profileUpdateQueue;
        const old = profile;
        profile = defaultProfile();
        try {
          await persist();
          screen = "welcome"; modal = null; sound("apply"); render();
        } catch (error) {
          profile = old; showToast(error.message); modal = { kind: "settings" }; render();
        }
      });
      case "toggleAnimations":
        return updateProfile(() => { profile.IsAnimationsEnabled = !profile.IsAnimationsEnabled; });
      case "theme":
        return updateProfile(() => { profile.Theme = profile.Theme === "light" ? "dark" : "light"; });
      case "language":
        return updateProfile(() => { profile.Language = profile.Language === "en" ? "ru" : "en"; });
      case "currency":
        return updateProfile(() => { profile.Currency = document.querySelector("#setting-currency").value; });
    }
  }

  function elementScheduleId() {
    return document.activeElement?.dataset?.scheduleId || modal?.scheduleId;
  }

  function parseAmount(value) {
    const amount = Number(String(value ?? "").replace(",", "."));
    return Number.isFinite(amount) && amount >= 0 ? amount : null;
  }

  function continueSetup() {
    if (profile.Mode === "business") {
      screen = profile.BusinessSetupComplete ? "business" : "businessSetup";
      return;
    }
    if (profile.IsSetupComplete && profile.Name) screen = "dashboard";
    else if (!profile.IsCurrencySelected) screen = "currency";
    else if (!profile.HasCompletedSavingsGoalSetup) screen = "goalChoice";
    else if (!profile.Name) screen = "balance";
    else screen = "name";
  }

  async function saveTransaction() {
    if (isSavingForm) return;
    const amount = parseAmount(document.querySelector("#transaction-amount")?.value);
    if (amount === null || amount <= 0) return showToast(t("invalidAmount"));
    const description = document.querySelector("#transaction-description")?.value.trim() ||
      (modal.type === "Income" ? (profile.Language === "en" ? "Income" : "Доход") : (profile.Language === "en" ? "Expense" : "Расход"));
    const category = document.querySelector("#transaction-category")?.value || modal.category || "";
    const transaction = { Type: modal.type, Category: category, Amount: amount, Description: description, Date: new Date().toISOString() };
    isSavingForm = true;
    setFormBusy(true);
    let previous;
    let previousBalance;
    try {
      await profileUpdateQueue;
      previous = cloneProfile();
      previousBalance = Number(profile.Balance) || 0;
      profile.Balance = modal.type === "Income" ? Number(profile.Balance) + amount : Number(profile.Balance) - amount;
      profile.Transactions.unshift(transaction);
      await persist();
      sound("apply"); modal = null; render(); animateBalanceChange(transaction.Type, previousBalance);
    } catch (error) {
      if (previous) profile = previous;
      showToast(error.message);
      render();
    } finally {
      isSavingForm = false;
      setFormBusy(false);
    }
  }

  async function saveGoal() {
    if (isSavingForm) return;
    const description = document.querySelector("#goal-description")?.value.trim();
    const amount = parseAmount(document.querySelector("#goal-amount")?.value);
    if (!description || amount === null || amount <= 0) return showToast(t("requiredGoal"));
    const initial = modal.initial;
    isSavingForm = true;
    setFormBusy(true);
    try {
      if (!await updateProfile(() => {
        profile.SavingsGoal = { Description: description, TargetAmount: amount };
        profile.HasCompletedSavingsGoalSetup = true;
      }, false)) return;
      sound("apply"); modal = null;
      if (initial) continueSetup();
      render();
    } finally {
      isSavingForm = false;
      setFormBusy(false);
    }
  }

  async function saveSchedule() {
    if (isSavingForm) return;
    const description = document.querySelector("#schedule-name")?.value.trim();
    const amount = parseAmount(document.querySelector("#schedule-amount")?.value);
    const interval = Number(document.querySelector("#schedule-interval")?.value);
    const unit = document.querySelector("#schedule-unit")?.value;
    const due = document.querySelector("#schedule-date")?.value;
    if (!description || amount === null || amount <= 0 || !Number.isInteger(interval) || interval <= 0 || !due) {
      return showToast(t("requiredGoal"));
    }
    const income = modal.income;
    const [year, month, day] = due.split("-").map(Number);
    const schedule = {
      Id: crypto.randomUUID(), Amount: amount, Description: description,
      Interval: interval, Unit: unit, NextDueDate: new Date(year, month - 1, day).toISOString()
    };
    isSavingForm = true;
    setFormBusy(true);
    try {
      if (!await updateProfile(() => {
        const list = income ? profile.RecurringIncomes : profile.RecurringExpenses;
        list.push(schedule);
      }, false)) return;
      sound("apply"); modal = { kind: "schedules", income }; render();
    } finally {
      isSavingForm = false;
      setFormBusy(false);
    }
  }

  async function removeSchedule(id) {
    if (!id) return;
    const income = modal.income;
    if (!await updateProfile(() => {
      const list = income ? profile.RecurringIncomes : profile.RecurringExpenses;
      const index = list.findIndex((item) => item.Id === id);
      if (index >= 0) list.splice(index, 1);
    }, false)) return;
    sound("apply"); modal = { kind: "schedules", income }; render();
  }

  function confirmAction(title, message, action) {
    const previousModal = modal;
    openDialog(title, message, [
      { label: t("no"), action: () => { modal = previousModal; render(); } },
      { label: t("yes"), primary: true, action }
    ]);
  }

  function renderModal() {
    let title = "", body = "", actions = "";
    if (modal.kind === "transaction") {
      const income = modal.type === "Income";
      title = income ? t("income") : t("expense");
      const categories = profile.Mode === "business" ? businessTransactionCategories[modal.type] : [];
      const categoryField = categories.length ? `<label class="field"><span>${esc(t("category"))}</span>
        <select id="transaction-category" class="input">${categories.map((category) =>
          `<option value="${category.id}" ${category.id === modal.category ? "selected" : ""}>${esc(category[profile.Language === "en" ? "en" : "ru"])}</option>`
        ).join("")}</select></label>` : "";
      body = `${categoryField}<label class="field"><span>${esc(t("amount"))} · ${esc(profile.Currency)}</span><input id="transaction-amount" class="input" type="number" min="0.01" step="0.01" autofocus></label>
        <label class="field"><span>${esc(t("description"))}</span><input id="transaction-description" class="input" maxlength="120"></label>`;
      actions = `${button(t("cancel"), "done")}${button(t("save"), "saveTransaction", "primary", "check")}`;
    } else if (modal.kind === "goal") {
      title = profile.SavingsGoal ? t("editGoal") : t("goalTitle");
      body = `<label class="field"><span>${icons.bulb} ${esc(t("goalName"))}</span><input id="goal-description" class="input" maxlength="120" value="${esc(profile.SavingsGoal?.Description || "")}" autofocus></label>
        <label class="field"><span>${esc(t("goalAmount"))} · ${esc(profile.Currency)}</span><input id="goal-amount" class="input" type="number" min="0.01" step="0.01" value="${profile.SavingsGoal?.TargetAmount || ""}"></label>`;
      actions = `${button(t("cancel"), modal.initial ? "cancelInitialGoal" : "done")}${button(t("saveGoal"), "saveGoal", "primary", "check")}`;
    } else if (modal.kind === "profit") {
      const summary = businessPeriodSummary();
      const margin = summary.income ? summary.net / summary.income * 100 : null;
      title = t("profitReportTitle");
      body = `<p>${esc(t("profitReportNote"))}</p><div class="profit-report">
        <div><span>${esc(t("revenue"))}</span><strong>${esc(formatMoney(summary.income))}</strong></div>
        <div><span>${esc(t("expenses"))}</span><strong>${esc(formatMoney(summary.expenses))}</strong></div>
        <div class="${summary.net >= 0 ? "positive" : "negative"}"><span>${esc(t("netProfit"))}</span><strong>${esc(formatMoney(summary.net))}</strong></div>
        <div><span>${esc(t("profitMargin"))}</span><strong>${margin === null ? "—" : `${margin.toFixed(1)}%`}</strong></div>
      </div>`;
      actions = button(t("done"), "done", "primary", "check");
    } else if (modal.kind === "settings") {
      title = t("settings");
      const currencyOptions = currencies.map((currency) => `<option value="${esc(currency)}" ${currency === profile.Currency ? "selected" : ""}>${esc(currency)}</option>`).join("");
      body = `<div class="settings-grid">
        <section class="settings-section"><h3>${icons.globe} ${esc(t("language"))}</h3>
          <button class="button ghost full" data-action="language">${profile.Language === "en" ? "English" : "Русский"}</button></section>
        <section class="settings-section"><h3>${esc(t("theme"))}</h3>
          <button class="button ghost full" data-action="theme">${profile.Theme === "light" ? esc(t("light")) : esc(t("dark"))}</button></section>
        <section class="settings-section"><h3>${esc(t("currency"))}</h3>
          <select class="input" id="setting-currency">${currencyOptions}</select><p class="muted">${esc(t("currencyNote"))}</p><button class="button ghost" data-action="currency">${esc(t("save"))}</button></section>
        <section class="settings-section"><h3>${esc(t("animations"))}</h3>
          <button class="button ghost full" data-action="toggleAnimations">${profile.IsAnimationsEnabled ? "✓" : "○"} ${esc(t("animations"))}</button></section>
        <section class="settings-section account-section"><h3>${esc(t("account"))}</h3>
          <div class="settings-actions">${button(t("resetHistory"), "resetHistory", "ghost", "trash")}${button(t("resetBalance"), "resetBalance", "ghost", "wallet")}${button(t("resetAccount"), "resetAccount", "danger", "close")}</div></section>
      </div>`;
      actions = button(t("done"), "done", "primary", "check");
    } else if (modal.kind === "info") {
      title = t("about");
      body = `<p>${esc(t("version"))}: 1.0<br>${esc(t("developer"))}: Даянч Курбанмурадов (Riks_Dev)<br>${esc(t("beta"))}: 04.12.2026</p>`;
      actions = button(t("done"), "done", "primary", "check");
    } else if (modal.kind === "schedules") {
      const income = modal.income;
      const schedules = income ? profile.RecurringIncomes : profile.RecurringExpenses;
      title = income ? t("scheduledIncome") : t("scheduledExpenses");
      const rows = schedules.length ? schedules.map((item) => `<div class="schedule-row"><div><strong>${esc(item.Description)}</strong><p>${esc(formatMoney(item.Amount))} · ${esc(t(item.Unit.toLowerCase()))} ${item.Interval} · ${esc(formatDate(item.NextDueDate))}</p></div><button class="icon-button" data-action="removeSchedule" data-schedule-id="${esc(item.Id)}" aria-label="${esc(t("removeGoal"))}">${icons.close}</button></div>`).join("") : `<p class="muted">${esc(t("noSchedules"))}</p>`;
      body = `<div class="schedule-list">${rows}</div><label class="field"><span>${esc(t("scheduleName"))}</span><input id="schedule-name" class="input" maxlength="120"></label>
        <label class="field"><span>${esc(t("amount"))} · ${esc(profile.Currency)}</span><input id="schedule-amount" class="input" type="number" min="0.01" step="0.01"></label>
        <div class="settings-grid"><label class="field"><span>${esc(t("interval"))}</span><input id="schedule-interval" class="input" type="number" min="1" value="1"></label>
        <label class="field"><span>${esc(t("period"))}</span><select id="schedule-unit" class="input"><option value="Days">${esc(t("days"))}</option><option value="Weeks">${esc(t("weeks"))}</option><option value="Months">${esc(t("months"))}</option><option value="Years">${esc(t("years"))}</option></select></label></div>
        <label class="field"><span>${esc(t("firstDate"))}</span><input id="schedule-date" class="input" type="date" value="${localDateInputValue()}"></label>`;
      actions = `${button(t("done"), "done")}${button(t("addSchedule"), "saveSchedule", "primary", "plus")}`;
    }
    dialog.classList.toggle("settings-dialog", modal.kind === "settings");
    if (!dialog.open) dialog.showModal();
    document.querySelector("#dialog-kicker").textContent = "MONIWATCH";
    document.querySelector("#dialog-title").textContent = title;
    document.querySelector("#dialog-message").innerHTML = body;
    const host = document.querySelector("#dialog-actions");
    host.innerHTML = actions;
    host.querySelectorAll("[data-schedule-id]").forEach((element) => {
      element.dataset.scheduleId = element.getAttribute("data-schedule-id");
    });
  }

  function animateBalanceChange(type, previousBalance) {
    const balance = app.querySelector(".balance");
    if (!balance || document.documentElement.dataset.motion === "off") return;
    const locale = profile.Language === "en" ? "en-US" : "ru-RU";
    const formatter = new Intl.NumberFormat(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    const previousParts = formatter.formatToParts(Number(previousBalance) || 0);
    const nextParts = formatter.formatToParts(Number(profile.Balance) || 0);
    const previousDigits = {
      integer: previousParts.filter((part) => part.type === "integer").flatMap((part) => Array.from(part.value, Number)),
      fraction: previousParts.filter((part) => part.type === "fraction").flatMap((part) => Array.from(part.value, Number))
    };
    const nextDigits = {
      integer: nextParts.filter((part) => part.type === "integer").flatMap((part) => Array.from(part.value, Number)),
      fraction: nextParts.filter((part) => part.type === "fraction").flatMap((part) => Array.from(part.value, Number))
    };
    const digitCount = nextDigits.integer.length + nextDigits.fraction.length;
    const drum = document.createElement("span");
    drum.className = `balance-container ${type === "Income" ? "income" : "expense"}`;
    drum.setAttribute("aria-label", formatMoney(profile.Balance));
    const number = document.createElement("span");
    number.className = "balance-number";
    number.setAttribute("aria-hidden", "true");
    let remainingReels = digitCount;
    let digitIndex = 0;
    let integerIndex = 0;
    let fractionIndex = 0;

    nextParts.forEach((part) => {
      if (part.type !== "integer" && part.type !== "fraction") {
        number.append(document.createTextNode(part.value));
        return;
      }

      Array.from(part.value, Number).forEach((targetDigit) => {
        const digitType = part.type;
        const position = digitType === "integer" ? integerIndex++ : fractionIndex++;
        const oldIndex = previousDigits[digitType].length - nextDigits[digitType].length + position;
        const startDigit = oldIndex >= 0 ? previousDigits[digitType][oldIndex] : 0;
        const steps = (targetDigit - startDigit + 10) % 10 + 10;
        const window = document.createElement("span");
        window.className = "balance-digit-window";
        const track = document.createElement("span");
        track.className = "balance-digit-track";
        track.style.setProperty("--roll-end", `-${steps}em`);
        track.style.setProperty("--roll-delay", `${Math.min(digitCount - digitIndex - 1, 7) * 0.08}s`);

        for (let step = 0; step <= steps; step += 1) {
          const digit = document.createElement("span");
          digit.className = "balance-digit";
          digit.textContent = String((startDigit + step) % 10);
          track.append(digit);
        }

        window.append(track);
        number.append(window);
        digitIndex += 1;
        track.addEventListener("animationend", () => {
          remainingReels -= 1;
          if (remainingReels === 0 && drum.isConnected) balance.textContent = formatMoney(profile.Balance);
        }, { once: true });
      });
    });

    const currency = document.createElement("span");
    currency.className = "balance-currency";
    currency.textContent = profile.Currency || "";
    currency.setAttribute("aria-hidden", "true");
    drum.append(number, currency);
    balance.replaceChildren(drum);
  }

  function defaultProfile() {
    return {
      Mode: null, Name: "", BusinessName: "", BusinessCategory: "", BusinessSetupComplete: false,
      Balance: 0, IsSetupComplete: false, Theme: "dark",
      Language: "ru", Currency: currencies[0] || "₽", IsAnimationsEnabled: true,
      IsCurrencySelected: false, Transactions: [], RecurringExpenses: [],
      RecurringIncomes: [], HasCompletedSavingsGoalSetup: false, SavingsGoal: null
    };
  }

  function processBridgeMessage(event) {
    let message;
    try {
      message = typeof event.data === "string" ? JSON.parse(event.data) : event.data;
    } catch {
      return;
    }
    if (!message || typeof message !== "object" || typeof message.type !== "string") return;
    if (message.type === "initialize") {
      clearTimeout(initializationTimer);
      profile = message.profile && typeof message.profile === "object" && !Array.isArray(message.profile)
        ? message.profile
        : defaultProfile();
      currencies = Array.isArray(message.currencies)
        ? message.currencies.filter((currency) => typeof currency === "string" && currency.length > 0)
        : [];
      profile.Transactions = Array.isArray(profile.Transactions)
        ? profile.Transactions.filter((item) => item && typeof item === "object")
        : [];
      profile.RecurringExpenses = Array.isArray(profile.RecurringExpenses)
        ? profile.RecurringExpenses.filter((item) => item && typeof item === "object")
        : [];
      profile.RecurringIncomes = Array.isArray(profile.RecurringIncomes)
        ? profile.RecurringIncomes.filter((item) => item && typeof item === "object")
        : [];
      profile.BusinessName ||= "";
      profile.BusinessCategory ||= "";
      profile.BusinessSetupComplete = profile.BusinessSetupComplete === true;
      profile.Language = profile.Language === "en" ? "en" : "ru";
      profile.Theme = profile.Theme === "light" ? "light" : "dark";
      if (!profile.Mode) screen = "welcome";
      else if (profile.Mode === "business") screen = profile.BusinessSetupComplete ? "business" : "businessSetup";
      else continueSetup();
      render();
      checkDueSchedules();
    } else if (message.type === "saved") {
      const pending = pendingSaves.get(String(message.id));
      if (pending) {
        clearTimeout(pending.timer);
        pendingSaves.delete(String(message.id));
        if (message.profile) profile = message.profile;
        pending.resolve();
      }
    } else if (message.type === "confirmExit") {
      openDialog(t("exit"), profile?.Language === "en" ? "Close MoniWatch?" : "Закрыть MoniWatch?", [
        { label: t("no") },
        { label: t("yes"), primary: true, action: () => bridge({ type: "exit" }) }
      ]);
    } else if (message.type === "error") {
      const pending = pendingSaves.get(String(message.id));
      if (pending) {
        clearTimeout(pending.timer);
        pendingSaves.delete(String(message.id));
        pending.reject(new Error(message.message || "Could not save your profile."));
      }
      showToast(message.message || "Error");
    }
  }

  function checkDueSchedules() {
    if (screen !== "dashboard" || !profile) return;
    const now = new Date();
    const schedule = [...profile.RecurringIncomes, ...profile.RecurringExpenses]
      .filter((item) => new Date(item.NextDueDate) <= now)
      .sort((a, b) => new Date(a.NextDueDate) - new Date(b.NextDueDate))[0];
    if (!schedule) return;
    openDialog(t("expenseDue"), `${schedule.Description} — ${formatMoney(schedule.Amount)}. ${t("confirmSchedule")}`, [
      { label: t("no"), action: () => advanceSchedule(schedule, false) },
      { label: t("yes"), primary: true, action: () => advanceSchedule(schedule, true) }
    ]);
  } 

  async function advanceSchedule(schedule, accepted) {
    await profileUpdateQueue;
    const previous = cloneProfile();
    try {
      if (accepted) {
        profile.Balance += schedule.Type === "Income" ? schedule.Amount : -schedule.Amount;
        profile.Transactions.unshift({
          Type: schedule.Type || (profile.RecurringIncomes.includes(schedule) ? "Income" : "Expense"),
          Amount: schedule.Amount, Description: schedule.Description, Date: new Date().toISOString()
        });
      }
      const date = new Date(schedule.NextDueDate);
      const interval = Number(schedule.Interval || 1);
      while (date <= new Date()) advanceDate(date, schedule.Unit, interval);
      schedule.NextDueDate = date.toISOString();
      await persist();
      if (accepted) sound("apply");
      modal = null; render(); checkDueSchedules();
    } catch (error) {
      profile = previous; showToast(error.message); modal = null; render();
    }
  }

  function advanceDate(date, unit, interval) {
    if (unit === "Days") date.setDate(date.getDate() + interval);
    else if (unit === "Weeks") date.setDate(date.getDate() + interval * 7);
    else if (unit === "Months") {
      const day = date.getDate();
      date.setDate(1);
      date.setMonth(date.getMonth() + interval);
      date.setDate(Math.min(day, new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate()));
    } else if (unit === "Years") {
      const month = date.getMonth();
      const day = date.getDate();
      date.setDate(1);
      date.setFullYear(date.getFullYear() + interval);
      date.setMonth(month);
      date.setDate(Math.min(day, new Date(date.getFullYear(), month + 1, 0).getDate()));
    } else {
      throw new Error("Unknown schedule interval.");
    }
  }

  if (window.chrome?.webview) {
    window.chrome.webview.addEventListener("message", processBridgeMessage);
    bridge({ type: "ready" });
  } else {
    clearTimeout(initializationTimer);
    showStartupError("Не обнаружен канал обмена сообщениями WebView2.");
  }
})();
