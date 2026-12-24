const config = window.EXPENSE_CONTROL_CONFIG || {};
const supabaseClient =
  window.supabase && config.supabaseUrl && config.supabasePublishableKey
    ? window.supabase.createClient(config.supabaseUrl, config.supabasePublishableKey)
    : null;

const $ = (selector) => document.querySelector(selector);

const authSection = $("#auth-section");
const appSection = $("#app-section");
const authForm = $("#auth-form");
const authEmail = $("#auth-email");
const authPassword = $("#auth-password");
const authSubmit = $("#auth-submit");
const authToggle = $("#auth-toggle");
const authError = $("#auth-error");
const localDataNote = $("#local-data-note");
const authTitle = $("#auth-title");
const authSwitchText = $("#auth-switch-text");
const userEmail = $("#user-email");
const syncStatus = $("#sync-status");
const migrationBanner = $("#migration-banner");
const migrationText = $("#migration-text");
const importLocalButton = $("#import-local");

const transactionsUl = $("#transactions");
const incomeDisplay = $("#money-plus");
const expenseDisplay = $("#money-minus");
const balanceDisplay = $("#balance");
const form = $("#form");
const inputName = $("#text");
const inputAmount = $("#amount");
const inputCategory = $("#category");
const inputPaymentMethod = $("#payment-method");
const inputInstallmentCurrent = $("#installment-current");
const inputInstallmentTotal = $("#installment-total");
const inputDate = $("#date");
const inputMonth = $("#history-month");
const errorMessage = $("#error-message");
const btnIncome = $("#btn-income");
const btnExpense = $("#btn-expense");
const insights = $("#insights");

let currentUser = null;
let transactions = [];
let transactionType = "expense";
let authMode = "sign-in";

const formatBRL = (cents) =>
  (Number(cents || 0) / 100).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });

const escapeHtml = (value) =>
  String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");

const todayISO = () => {
  const now = new Date();
  const local = new Date(now.getTime() - now.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 10);
};

const showMessage = (element, message, type = "error") => {
  element.textContent = message;
  element.classList.toggle("success", type === "success");
  element.classList.add("show");
  window.setTimeout(() => element.classList.remove("show"), 6000);
};

const setSyncStatus = (message) => {
  syncStatus.textContent = message;
};

const setType = (type) => {
  transactionType = type;
  btnIncome.classList.toggle("active", type === "income");
  btnExpense.classList.toggle("active", type === "expense");
  if (type === "income" && inputCategory.value !== "Salário") {
    inputCategory.value = "Salário";
  }
};

btnIncome.addEventListener("click", () => setType("income"));
btnExpense.addEventListener("click", () => setType("expense"));

const categoryHints = [
  [/mercado|supermercado|mercearia|frios|atacad/i, "Mercado"],
  [/padaria|açaí|acai|restaurante|mcdonald|lanche|pizza|delicatessen/i, "Alimentação"],
  [/shopee|mercado ?livre|amazon|aliexpress/i, "Compras online"],
  [/posto|gasolina|combustível|combustivel|uber|99/i, "Transporte"],
  [/auto ?peças|auto ?pecas|pneus|oficina/i, "Carro"],
  [/farmácia|farmacia|drogaria|clínica|clinica|saúde|saude/i, "Saúde"],
  [/netflix|spotify|assinatura|nu ?cel|seguro/i, "Assinaturas"],
  [/energia|coelba|água|agua|internet|aluguel|condomínio|condominio/i, "Moradia e contas"],
  [/salário|salario|pagamento recebido/i, "Salário"],
];

inputName.addEventListener("input", () => {
  const hint = categoryHints.find(([pattern]) => pattern.test(inputName.value));
  if (hint) inputCategory.value = hint[1];
});

inputAmount.addEventListener("input", (event) => {
  const digits = event.target.value.replace(/\D/g, "");
  event.target.value = digits
    ? (Number(digits) / 100).toLocaleString("pt-BR", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })
    : "";
});

const parseAmountCents = (value) => {
  const digits = String(value || "").replace(/\D/g, "");
  return digits ? Number(digits) : 0;
};

const readLocalTransactions = () => {
  try {
    const parsed = JSON.parse(localStorage.getItem("transactions") || "[]");
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item) =>
        item &&
        typeof item === "object" &&
        item.name &&
        typeof item.amount === "number" &&
        Number.isFinite(item.amount) &&
        item.amount !== 0,
    );
  } catch {
    return [];
  }
};

const localTransactions = readLocalTransactions();
if (localTransactions.length) {
  localDataNote.textContent = `Encontramos ${localTransactions.length} lançamento(s) salvos neste navegador. Depois de entrar, você poderá importá-los para a sua conta.`;
}

const migrationKey = () => `expense-control:local-imported:${currentUser?.id || "anonymous"}`;

const updateMigrationBanner = () => {
  const shouldShow =
    currentUser && localTransactions.length > 0 && localStorage.getItem(migrationKey()) !== "true";
  migrationBanner.hidden = !shouldShow;
  if (shouldShow) {
    migrationText.textContent = `Há ${localTransactions.length} lançamento(s) antigos neste navegador. Importe para sincronizar sem apagar o backup local.`;
  }
};

const friendlyError = (error) => {
  const message = error?.message || "Algo deu errado. Tente novamente.";
  if (/relation .*transactions.* does not exist|Could not find the table/i.test(message)) {
    return "A tabela ainda não foi criada no Supabase. Rode o arquivo supabase/schema.sql no SQL Editor e tente de novo.";
  }
  if (/Invalid login credentials/i.test(message)) return "E-mail ou senha incorretos.";
  if (/Email not confirmed/i.test(message)) {
    return "Confirme seu e-mail pelo link enviado pelo Supabase e depois entre novamente.";
  }
  if (/User already registered/i.test(message)) return "Esse e-mail já tem conta. Use a opção Entrar.";
  return message;
};

const setAuthMode = (mode) => {
  authMode = mode;
  authSubmit.textContent = mode === "sign-in" ? "Entrar" : "Criar conta";
  authTitle.textContent = mode === "sign-in" ? "Entrar" : "Criar conta";
  authSwitchText.textContent = mode === "sign-in" ? "Ainda não tem conta?" : "Já tem conta?";
  authToggle.textContent = mode === "sign-in" ? "Criar conta" : "Entrar";
  authError.classList.remove("show");
  authPassword.autocomplete = mode === "sign-in" ? "current-password" : "new-password";
};

authToggle.addEventListener("click", () => {
  setAuthMode(authMode === "sign-in" ? "sign-up" : "sign-in");
});

authForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!supabaseClient) {
    showMessage(authError, "Não foi possível conectar ao Supabase. Recarregue a página e tente de novo.");
    return;
  }

  authSubmit.disabled = true;
  try {
    const credentials = {
      email: authEmail.value.trim(),
      password: authPassword.value,
    };
    const result =
      authMode === "sign-in"
        ? await supabaseClient.auth.signInWithPassword(credentials)
        : await supabaseClient.auth.signUp({
            ...credentials,
            options: { emailRedirectTo: window.location.origin + window.location.pathname },
          });

    if (result.error) throw result.error;

    if (authMode === "sign-up" && !result.data.session) {
      showMessage(
        authError,
        "Conta criada. Se o Supabase pedir confirmação, abra o link enviado para o seu e-mail e depois entre aqui.",
        "success",
      );
      setAuthMode("sign-in");
    }
  } catch (error) {
    showMessage(authError, friendlyError(error));
  } finally {
    authSubmit.disabled = false;
  }
});

$("#sign-out").addEventListener("click", async () => {
  await supabaseClient?.auth.signOut();
});

const loadTransactions = async () => {
  if (!currentUser) return;
  setSyncStatus("Sincronizando com o Supabase…");

  const { data, error } = await supabaseClient
    .from("transactions")
    .select("*")
    .order("transaction_date", { ascending: false })
    .order("created_at", { ascending: false });

  if (error) {
    setSyncStatus(friendlyError(error));
    transactions = [];
  } else {
    transactions = data || [];
    setSyncStatus(`Sincronizado • ${transactions.length} lançamento(s) na sua conta`);
  }
  render();
};

const renderSession = async (user) => {
  currentUser = user;
  authSection.hidden = Boolean(user);
  appSection.hidden = !user;

  if (!user) {
    transactions = [];
    return;
  }

  userEmail.textContent = user.email || "Conta conectada";
  updateMigrationBanner();
  await loadTransactions();
};

const initAuth = async () => {
  inputDate.value = todayISO();
  inputMonth.value = todayISO().slice(0, 7);
  setType("expense");
  setAuthMode("sign-in");

  if (!supabaseClient) {
    authSection.hidden = false;
    showMessage(authError, "Não foi possível conectar ao Supabase. Verifique sua internet e recarregue a página.");
    return;
  }

  const { data, error } = await supabaseClient.auth.getSession();
  if (error) showMessage(authError, friendlyError(error));
  await renderSession(data.session?.user || null);

  supabaseClient.auth.onAuthStateChange(async (_event, session) => {
    const nextUser = session?.user || null;
    if (nextUser?.id !== currentUser?.id) {
      await renderSession(nextUser);
    }
  });
};

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!currentUser) return;

  const name = inputName.value.trim();
  const amountCents = parseAmountCents(inputAmount.value);
  const installmentCurrent = inputInstallmentCurrent.value
    ? Number(inputInstallmentCurrent.value)
    : null;
  const installmentTotal = inputInstallmentTotal.value ? Number(inputInstallmentTotal.value) : null;

  if (!name || !amountCents) {
    showMessage(errorMessage, "Preencha o nome e o valor da transação.");
    return;
  }
  if (
    (installmentCurrent && !installmentTotal) ||
    (!installmentCurrent && installmentTotal) ||
    (installmentCurrent && installmentTotal && installmentCurrent > installmentTotal)
  ) {
    showMessage(errorMessage, "Confira as parcelas: informe a parcela atual e o total, com atual menor ou igual ao total.");
    return;
  }

  const submitButton = $("#submit-transaction");
  submitButton.disabled = true;
  try {
    const { error } = await supabaseClient.from("transactions").insert({
      user_id: currentUser.id,
      name,
      amount_cents: transactionType === "expense" ? -amountCents : amountCents,
      type: transactionType,
      category: inputCategory.value,
      payment_method: inputPaymentMethod.value,
      installments_current: installmentCurrent,
      installments_total: installmentTotal,
      transaction_date: inputDate.value || todayISO(),
      source: "manual",
    });
    if (error) throw error;

    const addedMonth = (inputDate.value || todayISO()).slice(0, 7);
    inputMonth.value = addedMonth;
    form.reset();
    inputDate.value = todayISO();
    inputPaymentMethod.value = "Cartão Nubank";
    setType("expense");
    inputName.focus();
    await loadTransactions();
  } catch (error) {
    showMessage(errorMessage, friendlyError(error));
  } finally {
    submitButton.disabled = false;
  }
});

const removeTransaction = async (id) => {
  if (!window.confirm("Excluir este lançamento?")) return;
  const { error } = await supabaseClient.from("transactions").delete().eq("id", id);
  if (error) {
    showMessage(errorMessage, friendlyError(error));
    return;
  }
  await loadTransactions();
};

transactionsUl.addEventListener("click", (event) => {
  const button = event.target.closest("[data-delete-id]");
  if (button) removeTransaction(button.dataset.deleteId);
});

// Seletor de mês: tudo na tela (saldo, gargalo e lista) segue o mês escolhido.
const monthLabel = $("#month-label");
const monthLabelText = $("#month-label-text");
const monthToday = $("#month-today");
const balanceTitle = $("#balance-title");
const transactionsTitle = $("#current-month-title");
const supportsMonthPicker = inputMonth.type === "month";

const selectedMonth = () => inputMonth.value || todayISO().slice(0, 7);

const monthName = (month) => {
  const [year, monthIndex] = month.split("-").map(Number);
  const text = new Date(year, monthIndex - 1, 1).toLocaleDateString("pt-BR", { month: "long", year: "numeric" });
  return text.charAt(0).toUpperCase() + text.slice(1);
};

const shiftMonth = (delta) => {
  const [year, monthIndex] = selectedMonth().split("-").map(Number);
  const date = new Date(year, monthIndex - 1 + delta, 1);
  inputMonth.value = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
  render();
};

$("#month-prev").addEventListener("click", () => shiftMonth(-1));
$("#month-next").addEventListener("click", () => shiftMonth(1));
monthToday.addEventListener("click", () => {
  inputMonth.value = todayISO().slice(0, 7);
  render();
});
monthLabel.addEventListener("click", () => {
  if (!supportsMonthPicker) return;
  try {
    inputMonth.showPicker();
  } catch {
    inputMonth.focus();
  }
});
if (!supportsMonthPicker) monthLabel.classList.add("no-picker");
inputMonth.addEventListener("change", render);
inputMonth.addEventListener("input", render);

function monthTransactions() {
  const month = selectedMonth();
  return transactions.filter((item) => item.transaction_date?.startsWith(month));
}

function sumBy(items, keyFn, valueFn) {
  const totals = new Map();
  items.forEach((item) => {
    const key = keyFn(item);
    totals.set(key, (totals.get(key) || 0) + valueFn(item));
  });
  return [...totals.entries()].sort((a, b) => b[1] - a[1]);
}

function renderInsights(items) {
  const expenses = items.filter((item) => item.amount_cents < 0);
  const totalExpenses = expenses.reduce((sum, item) => sum + Math.abs(item.amount_cents), 0);
  const byCategory = sumBy(expenses, (item) => item.category || "Outros", (item) => Math.abs(item.amount_cents));
  const byMerchant = sumBy(expenses, (item) => item.name, (item) => Math.abs(item.amount_cents)).slice(0, 5);
  const small = expenses.filter((item) => Math.abs(item.amount_cents) <= 4000);
  const smallTotal = small.reduce((sum, item) => sum + Math.abs(item.amount_cents), 0);
  const installments = expenses.filter((item) => item.installments_total > 1);
  const installmentsTotal = installments.reduce((sum, item) => sum + Math.abs(item.amount_cents), 0);
  const remainingInstallments = installments.reduce((sum, item) => {
    const remaining = Math.max(0, item.installments_total - (item.installments_current || item.installments_total));
    return sum + remaining * Math.abs(item.amount_cents);
  }, 0);

  if (!expenses.length) {
    insights.innerHTML = `
      <h3>Onde você mais gastou em ${escapeHtml(monthName(selectedMonth()).split(" de ")[0].toLowerCase())}</h3>
      <p class="muted">Nenhuma despesa em ${escapeHtml(monthName(selectedMonth()).toLowerCase())}. Quando você lançar gastos, aqui aparece para onde foi o seu dinheiro.</p>`;
    return;
  }

  const categoryRows = byCategory
    .map(([category, total]) => {
      const percent = totalExpenses ? Math.round((total / totalExpenses) * 100) : 0;
      return `
        <div class="insight-row">
          <span>${escapeHtml(category)}</span>
          <strong>${formatBRL(total)} <small>(${percent}%)</small></strong>
        </div>
        <div class="bar"><span style="width: ${percent}%"></span></div>`;
    })
    .join("");

  const merchantRows = byMerchant
    .map(
      ([name, total]) => `
        <div class="insight-row">
          <span>${escapeHtml(name)}</span>
          <strong>${formatBRL(total)}</strong>
        </div>`,
    )
    .join("");

  insights.innerHTML = `
    <h3>Onde você mais gastou em ${escapeHtml(monthName(selectedMonth()).split(" de ")[0].toLowerCase())}</h3>
    <p class="muted insight-help">Gastos por categoria. A barra mostra quanto cada uma pesa no total de despesas do mês (${formatBRL(totalExpenses)}).</p>
    ${categoryRows}
    <h4 class="insight-subtitle">Onde você mais comprou</h4>
    ${merchantRows}
    <div class="insight-cards">
      <div>
        <span>Compras pequenas (até R$ 40)</span>
        <strong>${small.length} • ${formatBRL(smallTotal)}</strong>
      </div>
      <div>
        <span>Parcelas no mês</span>
        <strong>${formatBRL(installmentsTotal)}</strong>
      </div>
      <div>
        <span>Ainda falta pagar das parcelas</span>
        <strong>${formatBRL(remainingInstallments)}</strong>
      </div>
    </div>`;
}

function render() {
  const month = selectedMonth();
  const name = monthName(month);
  monthLabelText.textContent = name;
  monthToday.hidden = month === todayISO().slice(0, 7);
  balanceTitle.textContent = `Saldo de ${name.toLowerCase()}`;
  transactionsTitle.textContent = `Transações de ${name.toLowerCase()}`;

  const items = monthTransactions();
  const income = items
    .filter((item) => item.amount_cents > 0)
    .reduce((sum, item) => sum + item.amount_cents, 0);
  const expenses = items
    .filter((item) => item.amount_cents < 0)
    .reduce((sum, item) => sum + Math.abs(item.amount_cents), 0);

  balanceDisplay.textContent = formatBRL(income - expenses);
  incomeDisplay.textContent = formatBRL(income);
  expenseDisplay.textContent = formatBRL(expenses);
  renderInsights(items);

  transactionsUl.innerHTML = items.length
    ? items
        .map((item) => {
          const isExpense = item.amount_cents < 0;
          const date = new Date(`${item.transaction_date}T12:00:00`).toLocaleDateString("pt-BR");
          const installment =
            item.installments_total > 1
              ? ` • Parcela ${item.installments_current || "?"}/${item.installments_total}`
              : "";
          return `
            <li class="${isExpense ? "minus" : "plus"}">
              <div>
                <span>${escapeHtml(item.name)}</span>
                <small>${escapeHtml(item.category || "Outros")} • ${escapeHtml(item.payment_method || "Sem forma de pagamento")}${installment}<br>${date}</small>
              </div>
              <span>${isExpense ? "-" : "+"} ${formatBRL(Math.abs(item.amount_cents))}</span>
              <button class="delete-btn" type="button" data-delete-id="${item.id}" title="Excluir">×</button>
            </li>`;
        })
        .join("")
    : `<li class="empty">Nenhuma transação em ${escapeHtml(name.toLowerCase())}. Use as setas do topo para ver outro mês.</li>`;
}

const localToRemote = (item, index) => {
  const amountCents = Math.round(Math.abs(item.amount) * 100);
  const date = item.date ? new Date(item.date) : new Date();
  const transactionDate = Number.isNaN(date.getTime()) ? todayISO() : date.toISOString().slice(0, 10);
  return {
    user_id: currentUser.id,
    name: String(item.name).slice(0, 80),
    amount_cents: item.amount < 0 ? -amountCents : amountCents,
    type: item.amount < 0 ? "expense" : "income",
    category: item.category || "Outros",
    payment_method: item.payment_method || null,
    installments_current: item.installments_current || null,
    installments_total: item.installments_total || null,
    transaction_date: transactionDate,
    source: "local-storage-import",
    external_id: `local-${item.id ?? index}-${transactionDate}-${amountCents}-${String(item.name).toLowerCase()}`,
  };
};

importLocalButton.addEventListener("click", async () => {
  if (!currentUser || !localTransactions.length) return;
  importLocalButton.disabled = true;
  try {
    const rows = localTransactions.map(localToRemote);
    const { error } = await supabaseClient
      .from("transactions")
      .upsert(rows, { onConflict: "user_id,source,external_id", ignoreDuplicates: true });
    if (error) throw error;
    localStorage.setItem(migrationKey(), "true");
    updateMigrationBanner();
    await loadTransactions();
  } catch (error) {
    showMessage(errorMessage, friendlyError(error));
  } finally {
    importLocalButton.disabled = false;
  }
});

const download = (filename, content, type) => {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
};

$("#export-json").addEventListener("click", () => {
  download("expense-control.json", JSON.stringify(transactions, null, 2), "application/json");
});

$("#export-csv").addEventListener("click", () => {
  const escapeCsv = (value) => `"${String(value ?? "").replaceAll('"', '""')}"`;
  const rows = [
    ["data", "nome", "valor", "categoria", "forma_pagamento", "parcela_atual", "total_parcelas"],
    ...transactions.map((item) => [
      item.transaction_date,
      item.name,
      (item.amount_cents / 100).toFixed(2).replace(".", ","),
      item.category || "Outros",
      item.payment_method || "",
      item.installments_current || "",
      item.installments_total || "",
    ]),
  ];
  download(
    "expense-control.csv",
    rows.map((row) => row.map(escapeCsv).join(";")).join("\n"),
    "text/csv;charset=utf-8",
  );
});

const parseImportedAmount = (value) => {
  if (typeof value === "number") return Math.round(value * 100);
  const normalized = String(value || "")
    .replace(/[R$\s]/g, "")
    .replace(/\.(?=\d{3}(?:\D|$))/g, "")
    .replace(",", ".");
  const number = Number(normalized);
  return Number.isFinite(number) ? Math.round(number * 100) : 0;
};

const normalizeImported = (item, index) => {
  const amountCents = item.amount_cents ?? parseImportedAmount(item.amount ?? item.valor);
  const rawDate = item.transaction_date || item.date || item.data || todayISO();
  const parsedDate = /^\d{2}\/\d{2}\/\d{4}$/.test(rawDate)
    ? rawDate.split("/").reverse().join("-")
    : String(rawDate).slice(0, 10);
  return {
    user_id: currentUser.id,
    name: String(item.name || item.nome || "Transação importada").slice(0, 80),
    amount_cents: amountCents,
    type: amountCents < 0 ? "expense" : "income",
    category: item.category || item.categoria || "Outros",
    payment_method: item.payment_method || item.forma_pagamento || null,
    installments_current: item.installments_current || item.parcela_atual || null,
    installments_total: item.installments_total || item.total_parcelas || null,
    transaction_date: parsedDate,
    source: "file-import",
    external_id: `file-${parsedDate}-${amountCents}-${String(item.name || item.nome || index).toLowerCase()}`,
  };
};

$("#import-file").addEventListener("change", async (event) => {
  const [file] = event.target.files;
  if (!file || !currentUser) return;

  try {
    const text = await file.text();
    let rows;
    if (file.name.toLowerCase().endsWith(".json")) {
      const parsed = JSON.parse(text);
      rows = (Array.isArray(parsed) ? parsed : parsed.transactions || []).map(normalizeImported);
    } else {
      const [headerLine, ...lines] = text.trim().split(/\r?\n/);
      const delimiter = headerLine.includes(";") ? ";" : ",";
      const headers = headerLine.split(delimiter).map((header) => header.trim().replace(/^"|"$/g, "").toLowerCase());
      rows = lines
        .filter(Boolean)
        .map((line, index) => {
          const values = line.split(delimiter).map((value) => value.trim().replace(/^"|"$/g, ""));
          return normalizeImported(Object.fromEntries(headers.map((header, i) => [header, values[i]])), index);
        });
    }

    rows = rows.filter((row) => row.amount_cents !== 0);
    if (!rows.length) throw new Error("Nenhuma transação válida foi encontrada no arquivo.");

    const { error } = await supabaseClient
      .from("transactions")
      .upsert(rows, { onConflict: "user_id,source,external_id", ignoreDuplicates: true });
    if (error) throw error;
    await loadTransactions();
  } catch (error) {
    showMessage(errorMessage, friendlyError(error));
  } finally {
    event.target.value = "";
  }
});

const themeToggle = $("#theme-toggle");
if (localStorage.getItem("theme") === "dark") {
  document.body.classList.add("dark-mode");
  themeToggle.textContent = "☀️";
}
themeToggle.addEventListener("click", () => {
  const dark = document.body.classList.toggle("dark-mode");
  themeToggle.textContent = dark ? "☀️" : "🌙";
  localStorage.setItem("theme", dark ? "dark" : "light");
});

initAuth();


// Apoio via Pix: link discreto no fim da tela, só aparece se houver chave configurada.
(() => {
  const pixKey = String(config.pixKey || "").trim();
  const link = $("#support-link");
  const dialog = $("#support-dialog");
  if (!pixKey || !link || !dialog) return;

  link.hidden = false;
  $("#support-key").value = pixKey;
  const pixName = String(config.pixName || "").trim();
  $("#support-name").textContent = pixName ? `Recebedor: ${pixName}` : "";

  $("#support-open").addEventListener("click", () => dialog.showModal());
  $("#support-close").addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) dialog.close();
  });

  const copyButton = $("#support-copy");
  copyButton.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(pixKey);
    } catch {
      $("#support-key").select();
      document.execCommand("copy");
    }
    copyButton.textContent = "Copiada!";
    setTimeout(() => (copyButton.textContent = "Copiar"), 2000);
  });
})();
