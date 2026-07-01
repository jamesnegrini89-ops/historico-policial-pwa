(() => {
  const typeLabels = {
    preparacao_servico: "preparação para o serviço",
    abordagem: "abordagem policial",
    atitude_suspeita: "verificação de pessoa em atitude suspeita",
    prisao: "prisão em flagrante",
    mandado: "cumprimento de mandado",
    preservacao_local: "preservação de local de crime",
    perseguicao_veiculo: "acompanhamento ou perseguição de veículo",
    conducao_preso: "condução de preso ou apreendido",
    documentacao: "documentação operacional",
    apoio_area: "apoio ou recobrimento de área",
    homicidio: "ocorrência de homicídio",
    feminicidio: "ocorrência de feminicídio",
    roubo: "ocorrência de roubo",
    furto: "ocorrência de furto",
    trafico: "ocorrência de tráfico de drogas",
    drogas_consumo: "ocorrência de posse de drogas",
    arma_fogo: "ocorrência envolvendo arma de fogo ou munição",
    lesao_corporal: "ocorrência de lesão corporal",
    vias_fato: "ocorrência de vias de fato ou rixa",
    dano: "ocorrência de dano",
    ameaca_injuria: "ocorrência de ameaça, injúria ou difamação",
    perseguicao_perturbacao: "ocorrência de perseguição ou perturbação",
    desacato: "ocorrência de desacato",
    desobediencia: "ocorrência de desobediência",
    jogos_azar: "ocorrência de jogos de azar",
    direito_autoral: "ocorrência de violação de direito autoral",
    exercicio_ilegal: "ocorrência de exercício ilegal de profissão ou atividade",
    violencia_domestica: "ocorrência de violência doméstica e familiar contra a mulher",
    monitoramento_agressor: "ocorrência relacionada ao monitoramento eletrônico do agressor",
    crianca_adolescente: "ocorrência envolvendo criança ou adolescente",
    henry_borel: "fiscalização de medida protetiva da Lei Henry Borel",
    saude_mental: "emergência em saúde mental",
    crise_suicida: "ocorrência com pessoa em crise suicida",
    pessoa_perdida: "encontro de pessoa perdida",
    transito_danos: "acidente de trânsito com danos materiais",
    transito_sem_habilitacao: "direção de veículo sem habilitação",
    transito_alcool: "condução de veículo sob influência de álcool ou com capacidade psicomotora alterada",
    transito_lesao: "lesão corporal culposa na direção de veículo",
    transito_homicidio: "homicídio culposo na direção de veículo",
    estrangeiros: "ocorrência envolvendo estrangeiro ou veículo estrangeiro",
    encontro_cadaver: "encontro de cadáver",
    bomba: "ocorrência com bomba ou objeto suspeito",
    refem: "ocorrência com refém localizado",
    agressor_ativo: "ocorrência com agressor ativo",
    sequestro: "ocorrência de sequestro relâmpago",
    crime_financeiro: "roubo ou furto a estabelecimento financeiro",
    alarme_bancario: "disparo de alarme bancário",
    manifestacao: "manifestação em via ou local público",
    evento_religioso: "ocorrência em local de evento religioso",
    apoio_samu: "apoio à equipe do SAMU",
    animais_via: "animais em via pública",
    objeto_encontrado: "apreensão de objeto encontrado ou recuperado",
    seguranca_privada: "abordagem a prestador de segurança privada ou portaria",
    cac: "abordagem a caçador, atirador ou colecionador",
    flanelinha: "ocorrência com guardador autônomo de veículo",
    encerramento: "encerramento de ocorrência",
    outros: "ocorrência policial"
  };

  function normalizeText(text = "") {
    return String(text)
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/\s+/g, " ")
      .trim();
  }

  function cleanSentence(text = "") {
    const value = String(text).trim().replace(/\s+/g, " ");
    if (!value) return "";
    return /[.!?]$/.test(value) ? value : `${value}.`;
  }

  function formatDateTime(value) {
    if (!value) return "";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "";
    return new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short" }).format(date);
  }

  function buildHistory(data) {
    const parts = [];
    const label = typeLabels[data.type] || "ocorrência policial";
    const when = formatDateTime(data.dateTime);

    let opening = "A guarnição";
    if (data.team) opening += ` ${data.team.trim()}`;
    opening += " atuou";
    if (when) opening += ` em ${when}`;
    if (data.location) opening += `, no local informado como ${data.location.trim()}`;
    opening += `, em atendimento a ${label}.`;
    parts.push(opening);

    if (data.summary) parts.push(cleanSentence(data.summary));
    if (data.materials) parts.push(`Materiais ou objetos relacionados: ${cleanSentence(data.materials)}`);
    if (data.actions) parts.push(`Foram adotadas as seguintes providências: ${cleanSentence(data.actions)}`);
    if (data.missingInfo) parts.push(`Permaneceu não confirmado: ${cleanSentence(data.missingInfo)}`);

    let text = parts.join(" ").replace(/\.\./g, ".");
    if (data.mode === "500" && text.length > 500) {
      let reduced = text.slice(0, 497);
      const lastSpace = reduced.lastIndexOf(" ");
      if (lastSpace > 420) reduced = reduced.slice(0, lastSpace);
      text = `${reduced.trim()}...`;
    }
    return text;
  }

  function compactText(text, max = 460) {
    const value = String(text || "").replace(/\s+/g, " ").trim();
    if (value.length <= max) return value;
    const cut = value.slice(0, max);
    const last = cut.lastIndexOf(" ");
    return `${cut.slice(0, last > max * 0.75 ? last : max).trim()}…`;
  }

  function scoreProcedureItem(item, data, haystack) {
    const types = item.types || [];
    let score = 0;
    if (item.primaryType === data.type) score += 22;
    else if (types.includes(data.type)) score += 3;
    if (types.includes("*")) score += 1;

    const scoringKeywords = item.matchKeywords || item.keywords || [];
    const keywordHits = scoringKeywords.filter(k => haystack.includes(normalizeText(k))).length;
    score += keywordHits * 5;

    const titleTokens = normalizeText(item.title || "").split(" ").filter(t => t.length >= 5);
    score += titleTokens.filter(t => haystack.includes(t)).length * 2;

    if (data.facts.includes("busca_pessoal") && item.popNumber === "1.2") score += 18;
    if (data.facts.includes("abordagem") && item.popNumber === "1.4") score += 14;
    if (data.facts.includes("conducao") && ["1.5", "1.7", "1.8"].includes(item.popNumber)) score += 8;
    if (data.facts.includes("apreensao") && item.popNumber === "6.36") score += 6;
    if (["homicidio", "feminicidio", "encontro_cadaver"].includes(data.type) && item.popNumber === "1.9") score += 12;
    if (data.type === "transito_danos" && item.popNumber === "2.4") score += 10;
    if (data.type.startsWith("transito_") && item.popNumber === "2.5") score += 8;
    if (/algema/i.test(`${data.summary} ${data.actions}`) && item.popNumber === "1.3") score += 20;
    if (data.facts.includes("uso_forca") && item.popNumber === "1.4") score += 7;
    return score;
  }

  function collectApplicableItems(base, data) {
    const haystack = normalizeText([
      data.summary, data.materials, data.actions, data.missingInfo, data.location,
      ...(data.facts || [])
    ].join(" "));

    const ranked = (base.items || []).map(item => ({ item, score: scoreProcedureItem(item, data, haystack) }))
      .filter(entry => entry.score >= 8)
      .sort((a, b) => b.score - a.score);

    const selected = ranked.slice(0, 5).map(entry => entry.item);
    const isPop = selected.some(item => item.popNumber);
    if (isPop) {
      for (const number of ["2.3", "6.3"]) {
        const core = (base.items || []).find(item => item.popNumber === number);
        if (core && !selected.includes(core)) selected.push(core);
      }
    }
    return selected.slice(0, 7);
  }

  function collectLegalItems(legalBase, data) {
    const haystack = normalizeText([
      data.summary, data.materials, data.actions, data.missingInfo, data.location,
      ...(data.facts || [])
    ].join(" "));

    return (legalBase?.items || []).map(item => {
      const typeMatch = item.occurrenceTypes?.includes("*") || item.occurrenceTypes?.includes(data.type);
      const tagHits = (item.tags || []).filter(tag => haystack.includes(normalizeText(tag))).length;
      let score = (typeMatch ? 2 : 0) + tagHits * 3;
      if (data.facts.includes("ingresso_domicilio") && item.tags?.some(tag => normalizeText(tag).includes("domicilio"))) score += 8;
      if (data.facts.includes("busca_pessoal") && item.tags?.some(tag => normalizeText(tag).includes("busca pessoal"))) score += 8;
      if (data.facts.includes("uso_forca") && item.tags?.some(tag => normalizeText(tag).includes("uso da forca"))) score += 8;
      if (/algema/i.test(`${data.summary} ${data.actions}`) && item.tags?.some(tag => normalizeText(tag).includes("algema"))) score += 8;
      return { item, score };
    }).filter(entry => entry.score > 1)
      .sort((a, b) => b.score - a.score)
      .slice(0, 8)
      .map(entry => entry.item);
  }

  function unique(items) {
    return [...new Set(items.filter(Boolean).map(item => String(item).trim()))];
  }

  function analyze(base, legalBase, data) {
    const applicable = collectApplicableItems(base, data);
    const legalItems = collectLegalItems(legalBase, data);
    const questions = [];
    const procedures = [];
    const alerts = ["Revisar o texto e excluir qualquer afirmação que não corresponda a fato constatado ou declaração devidamente identificada."];
    const popReferences = [];

    applicable.forEach(item => {
      questions.push(...(item.questions || []));
      const prefix = item.popNumber ? `[POP ${item.popNumber}] ` : "";
      (item.procedures || []).slice(0, item.popNumber ? 4 : 3).forEach(p => procedures.push(`${prefix}${compactText(p)}`));
      (item.alerts || []).slice(0, 3).forEach(a => alerts.push(compactText(a, 360)));
      if (item.popNumber) {
        const pages = item.startPage === item.endPage ? `p. ${item.startPage}` : `p. ${item.startPage}-${item.endPage}`;
        popReferences.push(`POP ${item.popNumber} - ${item.title} (${pages}${item.updated ? `; ${item.updated}` : ""})`);
      }
    });

    if (!data.summary?.trim()) questions.unshift("Descreva os fatos efetivamente constatados, em ordem cronológica.");
    if (data.facts.includes("busca_pessoal") && !/suspeit|fundad|volume|objeto|denúncia|denuncia/i.test(data.summary)) {
      questions.push("Qual elemento objetivo motivou a busca pessoal e onde ele foi percebido?");
    }
    if (data.facts.includes("apreensao") && !data.materials?.trim()) questions.push("Qual objeto foi apreendido, onde estava e como foi acondicionado ou relacionado?");
    if (data.facts.includes("ingresso_domicilio")) {
      questions.push("Qual foi o fundamento concreto do ingresso, quem autorizou ou quais elementos indicavam situação juridicamente autorizadora?");
      alerts.push("Ingresso em domicílio exige justificativa concreta e registro detalhado; não trate informação genérica como autorização automática.");
    }
    if (data.facts.includes("uso_forca")) {
      questions.push("Qual resistência, risco ou necessidade concreta justificou o uso da força e quais meios foram empregados?");
      alerts.push("Descrever necessidade, proporcionalidade, meios utilizados, resultado e eventual atendimento médico.");
    }
    if (["drogas_consumo", "trafico"].includes(data.type)) {
      questions.push("Foram registradas quantidade, forma de acondicionamento, local exato da localização e demais circunstâncias objetivas?");
      alerts.push("A classificação jurídica não deve ser definida apenas por impressão subjetiva; registre as circunstâncias concretas observadas.");
    }
    if (["violencia_domestica", "feminicidio", "monitoramento_agressor"].includes(data.type)) {
      questions.push("A vítima foi ouvida em ambiente seguro e foi verificada necessidade de atendimento médico e proteção imediata?");
    }

    if (!procedures.length) {
      procedures.push("Conferir identificação das partes, cronologia, diligências, objetos relacionados, testemunhas e destino da ocorrência.");
      procedures.push("Consultar o POP e a legislação vigentes antes de concluir a providência.");
    }

    const legalReferences = legalItems.map(item => {
      const refs = (item.references || []).slice(0, 3).map(ref => `${ref.ref}: ${ref.summary}`).join(" | ");
      return `${item.title} (${item.number}) — ${refs}`;
    });

    return {
      questions: unique(questions).slice(0, 14),
      procedures: unique(procedures).slice(0, 16),
      alerts: unique(alerts).slice(0, 12),
      popReferences: unique(popReferences).slice(0, 7),
      legalReferences: unique(legalReferences).slice(0, 8)
    };
  }

  window.PoliceRules = { buildHistory, analyze, normalizeText };
})();
