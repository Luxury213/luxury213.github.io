"use strict";

(() => {
  const form = document.querySelector(".search-form");
  const input = document.querySelector("#project-search");
  const dropdown = document.querySelector("#search-dropdown");
  const list = document.querySelector("#search-suggestions");
  const suggestionHeading = document.querySelector("#suggestions-heading");
  const suggestionStatus = document.querySelector("#suggestions-status");
  const cards = [...document.querySelectorAll(".project-card")];
  const viewButtons = [...document.querySelectorAll(".feed-filter")];
  const count = document.querySelector("#result-count");
  const filterBar = document.querySelector("#active-search");
  const filterDescription = document.querySelector("#filter-description");
  const emptyState = document.querySelector("#empty-state");
  const feed = document.querySelector("#project-feed");
  const categorySelect = document.querySelector("#project-category");
  const currentCategory = document.querySelector("#current-category");
  const state = { view: "all", query: "", category: "all" };
  let suggestions = [];
  let activeIndex = -1;

  const normalize = (value) =>
    value
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .trim();
  const categoryLabels = {
    ai: "IA y datos",
    backend: "Backend y automatización",
    systems: "Sistemas y videojuegos",
    tools: "Herramientas y código abierto",
  };
  const sections = [
    {
      label: "Proyectos",
      meta: "Los 10 proyectos de mi portafolio",
      target: "#projects",
      keywords: "trabajos destacados código repositorios",
    },
    {
      label: "Sobre mí",
      meta: "Formación, experiencia e idiomas",
      target: "#about",
      keywords: "perfil luis usc cali ingeniero",
    },
    {
      label: "Tecnologías",
      meta: "Backend, bases de datos e inteligencia artificial",
      target: "#skills",
      keywords: "skills herramientas python fastapi ia pytorch",
    },
    {
      label: "Analytics",
      meta: "Mi informe interactivo de Power BI",
      target: "#analytics",
      keywords: "datos dashboard certificado mintic",
    },
    {
      label: "Contacto",
      meta: "luisitodam@gmail.com",
      target: "#contact",
      keywords: "correo email escribir github",
    },
  ].map((section) => ({
    ...section,
    label: document.querySelector(`${section.target} h2`).textContent.trim(),
    keywords: `${section.label} ${section.keywords}`,
    kind: "Sección",
  }));
  const projectEntries = cards.map((card) => ({
    label: card.querySelector("h3").textContent.replace(/\s+/g, " ").trim(),
    meta: categoryLabels[card.dataset.category],
    target: `#${card.id}`,
    kind: "Proyecto",
    searchText: normalize(
      `${card.textContent} ${categoryLabels[card.dataset.category]}`,
    ),
  }));

  function updateProjects() {
    const terms = normalize(state.query).split(/\s+/).filter(Boolean);
    let visible = 0;
    cards.forEach((card, index) => {
      const matchesView =
        state.view === "all" || card.dataset.featured === "true";
      const matchesSearch = terms.every((term) =>
        projectEntries[index].searchText.includes(term),
      );
      const matchesCategory =
        state.category === "all" || card.dataset.category === state.category;
      card.hidden = !(matchesView && matchesSearch && matchesCategory);
      if (!card.hidden) visible += 1;
    });
    viewButtons.forEach((button) => {
      const selected = button.dataset.view === state.view;
      button.classList.toggle("is-active", selected);
      button.setAttribute("aria-pressed", String(selected));
    });
    count.textContent = `${visible} ${visible === 1 ? "proyecto" : "proyectos"}`;
    emptyState.hidden = visible !== 0;
    feed.hidden = visible === 0;
    feed
      .querySelectorAll(".featured-projects, .secondary-projects")
      .forEach((group) => {
        group.hidden = ![...group.querySelectorAll(".project-card")].some(
          (card) => !card.hidden,
        );
      });
    const labels = [];
    categorySelect.value = state.category;
    currentCategory.textContent =
      state.category === "all"
        ? "Todas las categorías"
        : categoryLabels[state.category];
    if (state.category !== "all") labels.push(categoryLabels[state.category]);
    if (state.view === "featured") labels.push("Destacados");
    if (state.query.trim()) labels.push(`Búsqueda: «${state.query.trim()}»`);
    filterBar.hidden = labels.length === 0;
    filterDescription.textContent = labels.join(" · ");
  }

  function closeSuggestions() {
    dropdown.hidden = true;
    input.setAttribute("aria-expanded", "false");
    input.removeAttribute("aria-activedescendant");
    activeIndex = -1;
  }

  function renderSuggestions() {
    const query = normalize(input.value);
    const terms = query.split(/\s+/).filter(Boolean);
    if (!query) {
      suggestions = [...sections];
      suggestionHeading.textContent = "Elige una sección para ir directamente";
    } else {
      const matchingSections = sections.filter((section) =>
        terms.every((term) =>
          normalize(
            `${section.label} ${section.meta} ${section.keywords}`,
          ).includes(term),
        ),
      );
      const matchingProjects = projectEntries.filter((project) =>
        terms.every((term) => project.searchText.includes(term)),
      );
      suggestions = [...matchingSections, ...matchingProjects].slice(0, 7);
      suggestions.push({
        label: `Buscar «${input.value.trim()}»`,
        meta: "Filtrar los proyectos del portafolio",
        kind: "Buscar",
        search: true,
      });
      suggestionHeading.textContent = "Sugerencias";
    }
    list.replaceChildren();
    activeIndex = -1;
    input.removeAttribute("aria-activedescendant");
    suggestions.forEach((suggestion, index) => {
      const option = document.createElement("li");
      option.id = `search-option-${index}`;
      option.className = suggestion.search
        ? "suggestion suggestion-search"
        : "suggestion";
      option.dataset.index = String(index);
      option.setAttribute("role", "option");
      option.setAttribute("aria-selected", "false");
      const main = document.createElement("span");
      main.className = "suggestion-main";
      const label = document.createElement("span");
      label.className = "suggestion-label";
      label.textContent = suggestion.label;
      const meta = document.createElement("span");
      meta.className = "suggestion-meta";
      meta.textContent = suggestion.meta;
      const kind = document.createElement("span");
      kind.className = "suggestion-kind";
      kind.textContent = suggestion.kind;
      main.append(label, meta);
      option.append(main);
      if (query) option.append(kind);
      list.append(option);
    });
    dropdown.hidden = false;
    input.setAttribute("aria-expanded", "true");
    suggestionStatus.textContent = `${suggestions.length} sugerencias disponibles. Usa las flechas para elegir.`;
  }

  function selectOption(index) {
    activeIndex = index;
    [...list.children].forEach((option, position) => {
      const selected = position === index;
      option.classList.toggle("is-selected", selected);
      option.setAttribute("aria-selected", String(selected));
    });
    const active = list.children[index];
    if (active) {
      input.setAttribute("aria-activedescendant", active.id);
      active.scrollIntoView({ block: "nearest" });
    }
  }

  function goTo(target) {
    const element = document.querySelector(target);
    if (!element) return;
    closeSuggestions();
    window.location.hash = target;
    element.focus({ preventScroll: true });
  }

  function resetFilters({ focus = true } = {}) {
    state.view = "all";
    state.query = "";
    state.category = "all";
    input.value = "";
    updateProjects();
    closeSuggestions();
    if (focus) viewButtons[0].focus({ preventScroll: true });
  }

  function submitSearch() {
    state.query = input.value;
    updateProjects();
    goTo("#projects");
  }

  function activateSuggestion(index) {
    const suggestion = suggestions[index];
    if (!suggestion) return;
    if (suggestion.search) submitSearch();
    else {
      resetFilters({ focus: false });
      goTo(suggestion.target);
    }
  }

  input.addEventListener("focus", renderSuggestions);
  document.querySelector(".search-field").addEventListener("click", (event) => {
    if (!event.target.closest("button")) input.focus();
  });
  input.addEventListener("click", () => {
    if (dropdown.hidden) renderSuggestions();
  });
  input.addEventListener("input", () => {
    state.query = input.value;
    updateProjects();
    renderSuggestions();
  });
  input.addEventListener("keydown", (event) => {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (dropdown.hidden) renderSuggestions();
      const next =
        event.key === "ArrowDown"
          ? (activeIndex + 1) % suggestions.length
          : activeIndex <= 0
            ? suggestions.length - 1
            : activeIndex - 1;
      selectOption(next);
    } else if (event.key === "Escape") {
      event.preventDefault();
      closeSuggestions();
    } else if (event.key === "Enter" && !dropdown.hidden && activeIndex >= 0) {
      event.preventDefault();
      activateSuggestion(activeIndex);
    } else if (event.key === "Tab") closeSuggestions();
  });
  list.addEventListener("mousedown", (event) => event.preventDefault());
  list.addEventListener("click", (event) => {
    const option = event.target.closest('[role="option"]');
    if (option) activateSuggestion(Number(option.dataset.index));
  });
  document.addEventListener("pointerdown", (event) => {
    if (!form.contains(event.target)) closeSuggestions();
  });
  form.addEventListener("focusout", (event) => {
    if (!form.contains(event.relatedTarget)) closeSuggestions();
  });
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    submitSearch();
  });
  document.querySelectorAll("[data-tech-query]").forEach((link) => {
    link.addEventListener("click", (event) => {
      if (
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      )
        return;
      event.preventDefault();
      state.view = "all";
      state.category = "all";
      input.value = link.dataset.techQuery;
      submitSearch();
    });
  });
  viewButtons.forEach((button) =>
    button.addEventListener("click", () => {
      state.view = button.dataset.view;
      updateProjects();
    }),
  );
  categorySelect.addEventListener("change", () => {
    state.category = categorySelect.value;
    updateProjects();
  });
  document
    .querySelector("#clear-filters")
    .addEventListener("click", () => resetFilters());
  document
    .querySelector("#reset-search")
    .addEventListener("click", () => resetFilters());

  const copyButton = document.querySelector("#copy-email");
  const copyStatus = document.querySelector("#copy-status");
  copyButton.hidden = false;
  copyButton.addEventListener("click", async () => {
    const email = "luisitodam@gmail.com";
    let copied = false;
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(email);
        copied = true;
      }
    } catch {
      /* Intentamos la alternativa local si se restringe el portapapeles. */
    }
    if (!copied) {
      const field = document.createElement("textarea");
      field.value = email;
      field.className = "visually-hidden";
      field.setAttribute("aria-label", "Correo para copiar");
      document.body.append(field);
      field.select();
      try {
        copied = document.execCommand("copy");
      } catch {
        copied = false;
      }
      field.remove();
      copyButton.focus({ preventScroll: true });
    }
    copyStatus.textContent = copied
      ? "Correo copiado."
      : "Puedes seleccionar y copiar el correo directamente.";
  });

  // El espacio de las anclas sigue la altura real de la cabecera, incluso al ampliar el texto.
  const header = document.querySelector(".site-header");
  const measureHeader = () =>
    document.documentElement.style.setProperty(
      "--header-height",
      `${header.getBoundingClientRect().height}px`,
    );
  updateProjects();
  document.documentElement.classList.add("js-ready");
  measureHeader();
  if ("ResizeObserver" in window)
    new ResizeObserver(measureHeader).observe(header);
  window.addEventListener("resize", measureHeader, { passive: true });
  if (document.fonts) document.fonts.ready.then(measureHeader);
})();
