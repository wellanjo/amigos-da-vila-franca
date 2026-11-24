// =============================================================
//  Idiomas do app: português (original), inglês e espanhol.
//  Como funciona:
//   - O app é escrito em português. Este arquivo troca os textos
//     da tela pelo idioma escolhido, usando os dicionários de
//     idiomas.js (frase em português -> tradução).
//   - Na primeira vez, usa o idioma do celular. Depois, vale a
//     escolha feita no seletor (fica guardada no aparelho).
//   - O que os moradores escrevem (nome do animal, descrição,
//     avisos do mural) NÃO é traduzido: aparece como foi escrito.
//   - Os valores gravados no banco continuam em português, então
//     quem usa idiomas diferentes enxerga os mesmos cadastros.
// =============================================================
(function () {
  "use strict";
  const IDIOMAS = {
    pt: { nome: "Português", bandeira: "🇧🇷", local: "pt-BR" },
    en: { nome: "English", bandeira: "🇺🇸", local: "en-US" },
    es: { nome: "Español", bandeira: "🇪🇸", local: "es-ES" }
  };
  const CHAVE = "amigos_idioma";

  function lerEscolha() {
    try { const v = localStorage.getItem(CHAVE); if (IDIOMAS[v]) return v; } catch (e) {}
    const nav = ((navigator.languages && navigator.languages[0]) || navigator.language || "pt").toLowerCase();
    if (nav.startsWith("en")) return "en";
    if (nav.startsWith("es")) return "es";
    return "pt";
  }
  const lang = lerEscolha();
  const DIC = (window.IDIOMAS_DIC || {})[lang] || null;

  // Traduz uma frase. Mantém os espaços do começo e do fim.
  function traduzir(s) {
    if (!DIC || typeof s !== "string") return s;
    const m = s.match(/^(\s*)([\s\S]*?)(\s*)$/);
    const nucleo = m[2].replace(/\s+/g, " ");
    if (!nucleo) return s;
    let r = DIC.frases[nucleo];
    if (r === undefined && DIC.padroes) {
      for (const [re, troca] of DIC.padroes) {
        if (re.test(nucleo)) { r = nucleo.replace(re, typeof troca === "function" ? troca : troca); break; }
      }
    }
    // Textos montados com " · " (ex.: "Macho · Médio · caramelo"): traduz cada parte conhecida
    if (r === undefined && nucleo.includes(" · ")) {
      const partes = nucleo.split(" · "), trad = partes.map(x => traduzir(x));
      if (trad.some((x, i) => x !== partes[i])) r = trad.join(" · ");
    }
    return r === undefined ? s : m[1] + r + m[3];
  }
  // Mensagens com várias linhas (as que vão para o WhatsApp): traduz linha por linha
  const traduzirLinhas = s => typeof s === "string" ? s.split("\n").map(traduzir).join("\n") : s;

  window.I18N = {
    lang, idiomas: IDIOMAS, local: IDIOMAS[lang].local,
    t: traduzir, tLinhas: traduzirLinhas,
    trocar(novo) {
      if (!IDIOMAS[novo]) return;
      try { localStorage.setItem(CHAVE, novo); } catch (e) {}
      location.reload();
    }
  };
  document.documentElement.lang = IDIOMAS[lang].local;

  // ---------- seletor de idioma ----------
  // Aparece na tela de entrada, no menu "Aa" e no rodapé do Início.
  function seletor(classe) {
    const d = document.createElement("div");
    d.className = "idiomas " + (classe || "");
    d.setAttribute("role", "group");
    d.setAttribute("aria-label", "Idioma / Language / Idioma");
    d.setAttribute("data-sem-traducao", "");
    Object.keys(IDIOMAS).forEach(k => {
      const b = document.createElement("button");
      b.type = "button"; b.className = "idioma-btn" + (k === lang ? " ativo" : "");
      b.setAttribute("aria-pressed", String(k === lang));
      b.lang = IDIOMAS[k].local;
      b.innerHTML = `<span aria-hidden="true">${IDIOMAS[k].bandeira}</span> ${IDIOMAS[k].nome}`;
      b.addEventListener("click", () => { if (k !== lang) window.I18N.trocar(k); });
      d.appendChild(b);
    });
    return d;
  }
  function colocarSeletores() {
    const login = document.querySelector("#login .login-top");
    if (login) login.insertBefore(seletor("idiomas-login"), login.firstChild);
    const menu = document.querySelector("#acess-menu");
    if (menu) menu.appendChild(seletor("idiomas-menu"));
    const rodape = document.querySelector(".rodape-links");
    if (rodape) rodape.parentNode.insertBefore(seletor("idiomas-rodape"), rodape.nextSibling);
  }
  colocarSeletores();

  if (!DIC) return; // português: nada mais a fazer

  // Perguntas do quiz já traduzidas (mesma ordem do arquivo original)
  if (DIC.quiz && Array.isArray(window.QUIZ_PERGUNTAS)) {
    window.QUIZ_PERGUNTAS = window.QUIZ_PERGUNTAS.map((q, i) => DIC.quiz[i] ? Object.assign({}, q, DIC.quiz[i]) : q);
  }

  // ---------- tradução da página ----------
  const ATRIBUTOS = ["placeholder", "aria-label", "title", "alt"];
  const feitos = new WeakMap(); // texto já traduzido em cada nó (evita traduzir de novo)
  const pular = el => !el || el.closest("script,style,[data-sem-traducao],[contenteditable]");

  function traduzirTexto(n) {
    const v = n.nodeValue;
    if (!v || feitos.get(n) === v || !/[A-Za-zÀ-ú]/.test(v)) return;
    if (pular(n.parentElement)) return;
    const t = traduzir(v);
    if (t !== v) n.nodeValue = t;
    feitos.set(n, n.nodeValue);
  }
  function traduzirAtributos(el) {
    if (pular(el)) return;
    // <option> sem value: guarda o texto original como valor (o banco continua em português)
    if (el.tagName === "OPTION" && !el.hasAttribute("value")) el.setAttribute("value", el.textContent);
    // botões de formulário com value visível
    if (el.tagName === "INPUT" && (el.type === "submit" || el.type === "button") && el.value) {
      const t = traduzir(el.value); if (t !== el.value) el.value = t;
    }
    for (const a of ATRIBUTOS) {
      const v = el.getAttribute(a);
      if (v && /[A-Za-zÀ-ú]/.test(v)) { const t = traduzir(v); if (t !== v) el.setAttribute(a, t); }
    }
  }
  function traduzirArvore(raiz) {
    if (raiz.nodeType === 3) { traduzirTexto(raiz); return; }
    if (raiz.nodeType !== 1) return;
    if (pular(raiz)) return;
    traduzirAtributos(raiz);
    raiz.querySelectorAll("option:not([value])").forEach(traduzirAtributos);
    raiz.querySelectorAll("[placeholder],[aria-label],[title],[alt],input[type=submit],input[type=button]").forEach(traduzirAtributos);
    const w = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT);
    let n; while ((n = w.nextNode())) traduzirTexto(n);
  }

  traduzirArvore(document.body);
  document.title = traduzir(document.title);
  const metaDesc = document.querySelector('meta[name="description"]');
  if (metaDesc) metaDesc.setAttribute("content", traduzir(metaDesc.getAttribute("content")));

  // Tudo que o app desenhar depois também é traduzido
  new MutationObserver(lista => {
    for (const m of lista) {
      if (m.type === "childList") m.addedNodes.forEach(traduzirArvore);
      else if (m.type === "characterData") traduzirTexto(m.target);
      else if (m.type === "attributes") traduzirAtributos(m.target);
    }
  }).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATRIBUTOS });
  new MutationObserver(() => { const t = traduzir(document.title); if (t !== document.title) document.title = t; })
    .observe(document.querySelector("title") || document.head, { childList: true, characterData: true, subtree: true });

  // Janelinhas do navegador (confirmar, avisar)
  const conf = window.confirm.bind(window), alerta = window.alert.bind(window), perg = window.prompt.bind(window);
  window.confirm = msg => conf(traduzir(String(msg)));
  window.alert = msg => alerta(traduzir(String(msg)));
  window.prompt = (msg, v) => perg(traduzir(String(msg)), v);
})();
