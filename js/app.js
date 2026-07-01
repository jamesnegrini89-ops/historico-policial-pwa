(() => {
  const DEFAULT_BASE_URL = "./data/base-procedimentos.json";
  const DEFAULT_LEGAL_BASE_URL = "./data/base-juridica.json";
  const OPTIONAL_LOCAL_POP_URL = "./data/base-pop-bm-2026.json";
  let currentBase = null;
  let currentLegalBase = null;
  let deferredInstallPrompt = null;

  const $ = selector => document.querySelector(selector);
  const $$ = selector => [...document.querySelectorAll(selector)];

  function toast(message) {
    const element = $("#toast");
    element.textContent = message;
    element.classList.add("show");
    setTimeout(() => element.classList.remove("show"), 2600);
  }

  async function loadDefaultBase() {
    const response = await fetch(DEFAULT_BASE_URL, { cache: "no-store" });
    if (!response.ok) throw new Error("Não foi possível carregar a base padrão.");
    return response.json();
  }

  async function loadLegalBase() {
    const response = await fetch(DEFAULT_LEGAL_BASE_URL, { cache: "no-store" });
    if (!response.ok) throw new Error("Não foi possível carregar a base jurídica.");
    return response.json();
  }

  async function loadOptionalBundledPop() {
    try {
      const response = await fetch(OPTIONAL_LOCAL_POP_URL, { cache: "no-store" });
      if (!response.ok) return null;
      const parsed = await response.json();
      validateBase(parsed);
      return parsed;
    } catch {
      return null;
    }
  }

  function validateBase(base) {
    if (!base || typeof base !== "object") throw new Error("Arquivo inválido.");
    if (!Array.isArray(base.items)) throw new Error("A base precisa possuir a propriedade 'items' como lista.");

    for (const item of base.items) {
      if (!item.id) throw new Error("Cada item da base precisa possuir um 'id'.");
      for (const field of ["types", "keywords", "questions", "procedures", "alerts", "references"]) {
        if (item[field] && !Array.isArray(item[field])) {
          throw new Error(`O campo '${field}' do item '${item.id}' precisa ser uma lista.`);
        }
      }
    }
    return true;
  }

  async function initializeBase() {
    try {
      const saved = await PoliceDB.getSetting("procedureBase");
      const ignoreBundled = await PoliceDB.getSetting("ignoreBundledPop");
      if (saved) {
        validateBase(saved);
        currentBase = saved;
      } else {
        currentBase = ignoreBundled ? await loadDefaultBase() : (await loadOptionalBundledPop() || await loadDefaultBase());
      }
      renderBaseStatus();
      renderBaseItems();
    } catch (error) {
      $("#baseStatus").textContent = `Erro ao carregar a base: ${error.message}`;
    }
  }

  async function initializeLegalBase() {
    try {
      currentLegalBase = await loadLegalBase();
      renderLawBaseStatus();
      renderLaws();
    } catch (error) {
      $("#lawBaseStatus").textContent = "Erro na base";
      $("#lawList").innerHTML = `<p>Erro ao carregar a base jurídica: ${escapeHtml(error.message)}</p>`;
    }
  }

  function renderLawBaseStatus() {
    if (!currentLegalBase) return;
    $("#lawBaseStatus").textContent =
      `${currentLegalBase.items?.length || 0} fontes · revisão ${currentLegalBase.reviewedAt || "não informada"}`;
  }

  function renderLaws(query = "") {
    const container = $("#lawList");
    if (!currentLegalBase) return;

    const normalized = PoliceRules.normalizeText(query);
    const items = (currentLegalBase.items || []).filter(item => {
      const text = PoliceRules.normalizeText([
        item.title,
        item.number,
        item.kind,
        ...(item.tags || []),
        ...(item.references || []).flatMap(ref => [ref.ref, ref.summary])
      ].join(" "));
      return !normalized || text.includes(normalized);
    });

    if (!items.length) {
      container.innerHTML = "<p>Nenhuma fonte encontrada para essa pesquisa.</p>";
      return;
    }

    container.innerHTML = items.map(item => `
      <article class="law-card">
        <h3>${escapeHtml(item.title)}</h3>
        <div class="law-number">${escapeHtml(item.number)}</div>
        <span class="law-kind">${escapeHtml(item.kind)}</span>
        <ul class="law-reference">
          ${(item.references || []).map(ref =>
            `<li><strong>${escapeHtml(ref.ref)}</strong> — ${escapeHtml(ref.summary)}</li>`
          ).join("")}
        </ul>
        ${(item.cautions || []).length
          ? `<p class="hint"><strong>Cuidado:</strong> ${escapeHtml(item.cautions.join(" "))}</p>`
          : ""}
        <a class="official-link" href="${escapeHtml(item.officialUrl)}" target="_blank" rel="noopener noreferrer">
          Abrir fonte oficial quando estiver online
        </a>
      </article>
    `).join("");
  }

  function renderBaseStatus() {
    const status = $("#baseStatus");
    const count = currentBase?.items?.length || 0;
    const isPop = (currentBase?.items || []).some(item => item.popNumber);
    $("#procedureBaseBadge").textContent = `${count} itens · ${isPop ? "POP ativo" : "base demonstrativa"}`;
    status.innerHTML = `
      <strong>Base ativa:</strong> ${escapeHtml(currentBase?.source || "Não identificada")}<br>
      <strong>Versão:</strong> ${escapeHtml(currentBase?.version || "sem versão")}<br>
      <strong>Atualização informada:</strong> ${escapeHtml(currentBase?.updatedAt || "não informada")}<br>
      <strong>Itens:</strong> ${count}
      ${currentBase?.classificationNotice ? `<br><strong>Aviso:</strong> ${escapeHtml(currentBase.classificationNotice)}` : ""}
    `;
  }

  function renderBaseItems(query = "") {
    const container = $("#baseList");
    if (!currentBase) return;
    const normalized = PoliceRules.normalizeText(query);
    const items = (currentBase.items || []).filter(item => {
      const text = PoliceRules.normalizeText([
        item.popNumber, item.title, item.updated, ...(item.keywords || []),
        ...(item.procedures || []), ...(item.observations || []), ...(item.avoid || [])
      ].join(" "));
      return !normalized || text.includes(normalized);
    }).slice(0, normalized ? 30 : 12);

    if (!items.length) {
      container.innerHTML = "<p>Nenhum procedimento encontrado.</p>";
      return;
    }

    container.innerHTML = items.map(item => `
      <details class="law-card procedure-card">
        <summary>
          <strong>${item.popNumber ? `POP ${escapeHtml(item.popNumber)} - ` : ""}${escapeHtml(item.title || item.id)}</strong>
          <span class="law-number">${item.startPage ? `p. ${item.startPage}${item.endPage && item.endPage !== item.startPage ? `-${item.endPage}` : ""}` : ""}</span>
        </summary>
        ${item.updated ? `<p class="hint">${escapeHtml(item.updated)}</p>` : ""}
        <h4>Providências</h4>
        <ol>${(item.procedures || []).map(p => `<li>${escapeHtml(p.replace(/^\d+\.\s*/, ""))}</li>`).join("") || "<li>Sem itens estruturados.</li>"}</ol>
        ${(item.observations || []).length ? `<h4>Observações</h4><ul>${item.observations.map(p => `<li>${escapeHtml(p.replace(/^\d+\.\s*/, ""))}</li>`).join("")}</ul>` : ""}
        ${(item.avoid || []).length ? `<h4>Práticas a serem evitadas</h4><ul class="alert-list">${item.avoid.map(p => `<li>${escapeHtml(p.replace(/^\d+\.\s*/, ""))}</li>`).join("")}</ul>` : ""}
      </details>
    `).join("");
  }

  function getFormData() {
    return {
      type: $("#occurrenceType").value,
      dateTime: $("#dateTime").value,
      location: $("#location").value,
      team: $("#team").value,
      summary: $("#summary").value,
      materials: $("#materials").value,
      actions: $("#actions").value,
      missingInfo: $("#missingInfo").value,
      mode: $("#outputMode").value,
      title: $("#historyTitle").value,
      facts: $$(".fact-check:checked").map(input => input.value)
    };
  }

  function setList(selector, items, emptyMessage) {
    const list = $(selector);
    list.innerHTML = "";
    const values = items?.length ? items : [emptyMessage];
    values.forEach(value => {
      const li = document.createElement("li");
      li.textContent = value;
      list.appendChild(li);
    });
  }

  function generate() {
    const data = getFormData();

    if (!data.type) {
      toast("Selecione o tipo principal da ocorrência.");
      $("#occurrenceType").focus();
      return;
    }

    if (!data.summary.trim()) {
      toast("Informe ao menos um resumo dos fatos constatados.");
      $("#summary").focus();
      return;
    }

    const history = PoliceRules.buildHistory(data);
    const analysis = PoliceRules.analyze(currentBase || { items: [] }, currentLegalBase || { items: [] }, data);

    $("#historyOutput").value = history;
    updateCharacterCount();
    setList("#questionsOutput", analysis.questions, "Nenhum ponto adicional identificado.");
    setList("#proceduresOutput", analysis.procedures, "Nenhum procedimento encontrado na base local.");
    setList("#popReferencesOutput", analysis.popReferences, "Nenhum POP específico foi relacionado. Importe a base POP BM 2026 no aparelho.");
    setList("#legalOutput", analysis.legalReferences, "Nenhuma referência jurídica específica foi relacionada.");
    setList("#alertsOutput", analysis.alerts, "Nenhum alerta adicional.");
    toast("Histórico gerado. Revise antes de utilizar.");
  }

  function updateCharacterCount() {
    const count = $("#historyOutput").value.length;
    $("#charCount").textContent = `${count} caracteres`;
  }

  function clearForm() {
    $$("input[type='text'], input[type='datetime-local'], textarea").forEach(input => input.value = "");
    $$("input[type='checkbox']").forEach(input => input.checked = false);
    $("#occurrenceType").value = "";
    $("#outputMode").value = "complete";
    $("#historyOutput").value = "";
    updateCharacterCount();
    setList("#questionsOutput", [], "Preencha o formulário e gere a análise.");
    setList("#proceduresOutput", [], "A base local será consultada conforme o tipo e as palavras do relato.");
    setList("#popReferencesOutput", [], "Os POPs mais aderentes serão indicados após a análise.");
    setList("#legalOutput", [], "A base jurídica será relacionada conforme o tipo e os fatos descritos.");
    setList("#alertsOutput", [], "Não acrescente fatos que não tenham sido constatados ou declarados.");
  }

  async function copyHistory() {
    const text = $("#historyOutput").value.trim();
    if (!text) return toast("Não há histórico para copiar.");

    try {
      await navigator.clipboard.writeText(text);
      toast("Histórico copiado.");
    } catch {
      $("#historyOutput").select();
      document.execCommand("copy");
      toast("Histórico copiado.");
    }
  }

  async function saveHistory() {
    const text = $("#historyOutput").value.trim();
    if (!text) return toast("Gere ou escreva um histórico antes de salvar.");

    const data = getFormData();
    const record = {
      title: data.title.trim() || `Histórico de ${new Date().toLocaleDateString("pt-BR")}`,
      type: data.type,
      history: text,
      createdAt: new Date().toISOString(),
      sourceBaseVersion: currentBase?.version || "não informada"
    };

    await PoliceDB.addHistory(record);
    await renderSaved();
    toast("Histórico salvo somente neste aparelho.");
  }

  async function renderSaved() {
    const container = $("#savedList");
    const records = (await PoliceDB.getHistories()).sort((a, b) => b.createdAt.localeCompare(a.createdAt));

    if (!records.length) {
      container.innerHTML = "<p>Nenhum histórico salvo.</p>";
      return;
    }

    container.innerHTML = "";
    records.forEach(record => {
      const item = document.createElement("article");
      item.className = "saved-item";
      item.innerHTML = `
        <h3>${escapeHtml(record.title)}</h3>
        <div class="saved-meta">
          ${new Date(record.createdAt).toLocaleString("pt-BR")} · Base ${escapeHtml(record.sourceBaseVersion)}
        </div>
        <p class="saved-preview">${escapeHtml(record.history)}</p>
        <div class="button-row">
          <button class="button secondary" data-action="load" data-id="${record.id}">Abrir no editor</button>
          <button class="button ghost" data-action="copy" data-id="${record.id}">Copiar</button>
          <button class="button danger" data-action="delete" data-id="${record.id}">Excluir</button>
        </div>
      `;
      container.appendChild(item);
    });

    container.querySelectorAll("button[data-action]").forEach(button => {
      button.addEventListener("click", async () => {
        const id = Number(button.dataset.id);
        const record = records.find(item => item.id === id);
        if (!record) return;

        if (button.dataset.action === "load") {
          $("#historyOutput").value = record.history;
          $("#historyTitle").value = record.title;
          updateCharacterCount();
          activateTab("editor");
          toast("Histórico aberto para revisão.");
        }

        if (button.dataset.action === "copy") {
          await navigator.clipboard.writeText(record.history);
          toast("Histórico copiado.");
        }

        if (button.dataset.action === "delete") {
          if (confirm("Excluir este histórico do aparelho?")) {
            await PoliceDB.deleteHistory(id);
            await renderSaved();
            toast("Histórico excluído.");
          }
        }
      });
    });
  }

  function exportText() {
    const text = $("#historyOutput").value.trim();
    if (!text) return toast("Não há histórico para exportar.");
    downloadFile("historico-policial.txt", text, "text/plain;charset=utf-8");
  }

  function downloadFile(filename, content, type) {
    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    link.click();
    URL.revokeObjectURL(url);
  }

  async function importBase() {
    const file = $("#baseFile").files[0];
    if (!file) return toast("Selecione um arquivo JSON.");

    try {
      const content = await file.text();
      const parsed = JSON.parse(content);
      validateBase(parsed);
      await PoliceDB.setSetting("procedureBase", parsed);
      await PoliceDB.setSetting("ignoreBundledPop", false);
      currentBase = parsed;
      renderBaseStatus();
      renderBaseItems($("#baseSearch").value);
      toast("Base importada e salva somente neste aparelho.");
    } catch (error) {
      toast(`Falha na importação: ${error.message}`);
    }
  }

  async function restoreDefaultBase() {
    if (!confirm("Restaurar a base padrão e remover a base importada?")) return;

    await PoliceDB.deleteSetting("procedureBase");
    await PoliceDB.setSetting("ignoreBundledPop", true);
    currentBase = await loadDefaultBase();
    renderBaseStatus();
    renderBaseItems();
    toast("Base padrão restaurada.");
  }

  function exportBase() {
    if (!currentBase) return toast("Nenhuma base carregada.");
    const content = JSON.stringify(currentBase, null, 2);
    downloadFile("base-procedimentos-ativa.json", content, "application/json;charset=utf-8");
  }

  function activateTab(id) {
    $$(".tab").forEach(tab => tab.classList.toggle("active", tab.dataset.tab === id));
    $$(".tab-panel").forEach(panel => panel.classList.toggle("active", panel.id === id));
  }

  function escapeHtml(value = "") {
    return String(value).replace(/[&<>"']/g, char => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;"
    }[char]));
  }

  function updateConnectionBadge() {
    const badge = $("#connectionBadge");
    const online = navigator.onLine;
    badge.textContent = online ? "Online — app continua disponível offline" : "Offline";
    badge.classList.toggle("offline", !online);
  }

  function registerServiceWorker() {
    if ("serviceWorker" in navigator) {
      window.addEventListener("load", () => {
        navigator.serviceWorker.register("./service-worker.js")
          .catch(error => console.error("Falha no service worker:", error));
      });
    }
  }

  function setupInstallPrompt() {
    window.addEventListener("beforeinstallprompt", event => {
      event.preventDefault();
      deferredInstallPrompt = event;
      $("#installButton").hidden = false;
    });

    $("#installButton").addEventListener("click", async () => {
      if (!deferredInstallPrompt) return;
      deferredInstallPrompt.prompt();
      await deferredInstallPrompt.userChoice;
      deferredInstallPrompt = null;
      $("#installButton").hidden = true;
    });
  }

  function bindEvents() {
    $$(".tab").forEach(tab => tab.addEventListener("click", () => activateTab(tab.dataset.tab)));
    $("#generateButton").addEventListener("click", generate);
    $("#clearButton").addEventListener("click", clearForm);
    $("#copyButton").addEventListener("click", copyHistory);
    $("#saveButton").addEventListener("click", saveHistory);
    $("#exportButton").addEventListener("click", exportText);
    $("#historyOutput").addEventListener("input", updateCharacterCount);
    $("#importBaseButton").addEventListener("click", importBase);
    $("#restoreBaseButton").addEventListener("click", restoreDefaultBase);
    $("#exportBaseButton").addEventListener("click", exportBase);
    $("#deleteAllButton").addEventListener("click", async () => {
      if (confirm("Apagar todos os históricos salvos neste aparelho?")) {
        await PoliceDB.clearHistories();
        await renderSaved();
        toast("Todos os históricos foram apagados.");
      }
    });
    window.addEventListener("online", updateConnectionBadge);
    window.addEventListener("offline", updateConnectionBadge);
    $("#lawSearch").addEventListener("input", event => renderLaws(event.target.value));
    $("#baseSearch").addEventListener("input", event => renderBaseItems(event.target.value));
  }

  async function init() {
    bindEvents();
    updateConnectionBadge();
    registerServiceWorker();
    setupInstallPrompt();
    await initializeBase();
    await initializeLegalBase();
    await renderSaved();
    updateCharacterCount();
  }

  document.addEventListener("DOMContentLoaded", init);
})();
