(() => {
  "use strict";
  document.documentElement.classList.add("js");

  const toggle = document.querySelector(".menu-toggle");
  const navigation = document.querySelector("#nav-links");
  if (toggle && navigation) {
    const mobile = window.matchMedia("(max-width: 650px)");
    const label = toggle.querySelector("[data-menu-label]");
    const expanded = () => toggle.getAttribute("aria-expanded") === "true";
    const setMenu = (open, returnFocus = false) => {
      if (returnFocus) toggle.focus({preventScroll: true});
      toggle.setAttribute("aria-expanded", String(open));
      label.textContent = open ? "Close" : "Menu";
      navigation.classList.toggle("is-open", open);
      navigation.inert = mobile.matches && !open;
    };
    setMenu(false);
    toggle.addEventListener("click", () => setMenu(!expanded()));
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && expanded()) setMenu(false, true);
    });
    document.addEventListener("click", (event) => {
      if (expanded() && (!event.target.closest(".site-header") || event.target.closest(".nav-links a"))) {
        setMenu(false, navigation.contains(document.activeElement));
      }
    });
    mobile.addEventListener("change", () => setMenu(false, mobile.matches && navigation.contains(document.activeElement)));
  }

  const clocks = document.querySelectorAll("[data-manila-clock]");
  if (clocks.length) {
    const formatter = new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Manila", hour: "numeric", minute: "2-digit" });
    const updateClock = () => clocks.forEach((clock) => { clock.textContent = formatter.format(new Date()) + " PHT"; });
    updateClock();
    window.setInterval(updateClock, 60000);
  }

  let observer;
  if ("IntersectionObserver" in window && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.remove("is-pending");
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.06, rootMargin: "0px 0px 35px 0px" });
  }
  function revealContent(root = document) {
    if (!observer) return;
    root.querySelectorAll(".reveal").forEach((element) => {
      if (element.getBoundingClientRect().top > window.innerHeight) {
        element.classList.add("is-pending");
        observer.observe(element);
      }
    });
  }
  revealContent();

  document.querySelectorAll("[data-workflow]").forEach((workflow) => {
    const tabs = [...workflow.querySelectorAll('[role="tab"]')];
    const activate = (tab) => {
      workflow.dataset.stage = tab.dataset.step;
      tabs.forEach((candidate) => {
        const selected = candidate === tab;
        candidate.setAttribute("aria-selected", String(selected));
        candidate.tabIndex = selected ? 0 : -1;
        document.getElementById(candidate.getAttribute("aria-controls")).hidden = !selected;
      });
    };
    tabs.forEach((tab, index) => {
      tab.addEventListener("click", () => activate(tab));
      tab.addEventListener("keydown", (event) => {
        let next;
        if (event.key === "ArrowRight") next = (index + 1) % tabs.length;
        if (event.key === "ArrowLeft") next = (index - 1 + tabs.length) % tabs.length;
        if (event.key === "Home") next = 0;
        if (event.key === "End") next = tabs.length - 1;
        if (next !== undefined) {
          event.preventDefault();
          activate(tabs[next]);
          tabs[next].focus();
        }
      });
    });
  });

  const solutionList = document.querySelector("[data-solution-list]");
  if (solutionList) {
    let activeSolution = null;
    let hoveredSolution = null;
    const selectSolution = (trigger) => {
      if (trigger === activeSolution) return;
      activeSolution?.setAttribute("aria-expanded", "false");
      activeSolution = trigger;
      activeSolution?.setAttribute("aria-expanded", "true");
    };
    const dismissSolution = () => {
      selectSolution(null);
      solutionList.setAttribute("data-dismissed", "");
    };
    document.addEventListener("pointermove", (event) => {
      if (event.pointerType !== "mouse") return;
      const trigger = event.target.closest(".solution-trigger");
      if (trigger && trigger !== hoveredSolution) {
        solutionList.removeAttribute("data-dismissed");
        selectSolution(trigger);
      } else if (activeSolution && !solutionList.contains(event.target) && !activeSolution.matches(":focus-visible")) {
        selectSolution(null);
      }
      hoveredSolution = trigger;
    });
    solutionList.addEventListener("click", (event) => {
      const trigger = event.target.closest(".solution-trigger");
      if (!trigger) return;
      if (trigger === activeSolution) {
        if (event.pointerType !== "mouse") dismissSolution();
        return;
      }
      solutionList.removeAttribute("data-dismissed");
      selectSolution(trigger);
    });
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && activeSolution) dismissSolution();
    });
    document.addEventListener("pointerdown", (event) => {
      if (activeSolution && !solutionList.contains(event.target)) dismissSolution();
    });
  }

  document.querySelectorAll("[data-chatbot-flow]").forEach((workflow) => {
    const diagram = workflow.querySelector("[data-chatbot-diagram]");
    const svg = workflow.querySelector("[data-flow-connections]");
    const columns = [...diagram.querySelectorAll(".chatbot-column")];
    const service = workflow.querySelector("[data-flow-service]");
    const sources = [...workflow.querySelectorAll("[data-flow-source]")];
    const outputs = [...workflow.querySelectorAll("[data-flow-output]")];
    const toggle = workflow.querySelector("[data-flow-toggle]");
    const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const verticalLayout = window.matchMedia("(max-width: 900px)");
    const svgNamespace = "http://www.w3.org/2000/svg";
    let userPaused = motionPreference.matches;
    let inView = false;
    let redrawFrame;

    const createSvg = (tag, attributes) => {
      const element = document.createElementNS(svgNamespace, tag);
      Object.entries(attributes).forEach(([key, value]) => element.setAttribute(key, value));
      return element;
    };
    const syncPlayback = () => {
      const paused = userPaused || !inView || document.hidden;
      diagram.dataset.motion = paused ? "paused" : "playing";
      if (paused) svg.pauseAnimations();
      else svg.unpauseAnimations();
      toggle.setAttribute("aria-pressed", String(userPaused));
      toggle.querySelector("[data-flow-toggle-label]").textContent = userPaused ? "Play animation" : "Pause animation";
      toggle.querySelector("[data-flow-toggle-icon]").textContent = userPaused ? "▷" : "Ⅱ";
    };
    const drawConnections = () => {
      const bounds = diagram.getBoundingClientRect();
      const tracks = createSvg("g", {});
      const addTrack = (path, index, isInput) => {
        tracks.appendChild(createSvg("path", { d: path, class: "chatbot-wire", fill: "none" }));

        const packet = createSvg("circle", { r: "3.5", class: "chatbot-packet" });
        packet.appendChild(createSvg("animateMotion", {
          path, dur: "6s", begin: `-${index * 0.6}s`, repeatCount: "indefinite", calcMode: "linear",
          keyPoints: isInput ? "0;1;1" : "0;0;1", keyTimes: isInput ? "0;0.45;1" : "0;0.55;1",
        }));
        packet.appendChild(createSvg("animate", {
          attributeName: "opacity", dur: "6s", begin: `-${index * 0.6}s`, repeatCount: "indefinite",
          values: isInput ? "0;1;1;0;0" : "0;0;1;1;0",
          keyTimes: isInput ? "0;0.04;0.4;0.45;1" : "0;0.55;0.6;0.96;1",
        }));
        tracks.appendChild(packet);
      };

      if (verticalLayout.matches) {
        const center = bounds.width / 2;
        const columnBounds = columns.map((column) => column.getBoundingClientRect());
        columnBounds.slice(1).forEach((next, index) => {
          const start = columnBounds[index].bottom - bounds.top + 10;
          const end = next.top - bounds.top - 10;
          addTrack(`M ${center} ${start} V ${end}`, 0, index === 0);
          tracks.appendChild(createSvg("path", {
            d: `M ${center - 5} ${end - 6} L ${center} ${end} L ${center + 5} ${end - 6}`,
            class: "chatbot-wire", fill: "none", "stroke-linecap": "round", "stroke-linejoin": "round",
          }));
        });
      } else {
        const serviceBounds = service.getBoundingClientRect();
        const addConnection = (node, index, isInput) => {
          const nodeBounds = node.getBoundingClientRect();
          const anchor = {
            x: (isInput ? nodeBounds.right : nodeBounds.left) - bounds.left,
            y: nodeBounds.top - bounds.top + nodeBounds.height / 2,
          };
          const core = {
            x: (isInput ? serviceBounds.left : serviceBounds.right) - bounds.left,
            y: serviceBounds.top - bounds.top + serviceBounds.height / 2 + (index - 1) * 27,
          };
          const start = isInput ? anchor : core;
          const end = isInput ? core : anchor;
          const midpoint = (start.x + end.x) / 2;
          addTrack(`M ${start.x} ${start.y} C ${midpoint} ${start.y}, ${midpoint} ${end.y}, ${end.x} ${end.y}`, index, isInput);
        };
        sources.forEach((node, index) => addConnection(node, index, true));
        outputs.forEach((node, index) => addConnection(node, index, false));
      }
      svg.setAttribute("viewBox", `0 0 ${bounds.width} ${bounds.height}`);
      svg.replaceChildren(tracks);
      syncPlayback();
    };
    const scheduleRedraw = () => {
      window.cancelAnimationFrame(redrawFrame);
      redrawFrame = window.requestAnimationFrame(drawConnections);
    };

    toggle.hidden = false;
    toggle.addEventListener("click", () => { userPaused = !userPaused; syncPlayback(); });
    motionPreference.addEventListener("change", () => { userPaused = motionPreference.matches; syncPlayback(); });
    verticalLayout.addEventListener("change", scheduleRedraw);
    document.addEventListener("visibilitychange", syncPlayback);
    if ("ResizeObserver" in window) {
      const resizeObserver = new ResizeObserver(scheduleRedraw);
      [diagram, ...columns, service, ...sources, ...outputs].forEach((node) => resizeObserver.observe(node));
    } else window.addEventListener("resize", scheduleRedraw);
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(([entry]) => { inView = entry.isIntersecting; syncPlayback(); }, { threshold: 0.1 }).observe(diagram);
    } else inView = true;
    drawConnections();
  });

  const filters = document.querySelector("[data-project-filters]");
  if (filters) {
    let controller;
    let timer;
    const staticFilters = filters.hasAttribute("data-static-filters");
    const searchInput = filters.querySelector('input[type="search"]');
    const skillInput = filters.querySelector("select");

    function filterStaticProjects(results, query, skill) {
      const search = query.toLowerCase();
      let count = 0;
      results.querySelectorAll("[data-project-search]").forEach((card) => {
        const technologies = Array.from(card.querySelectorAll(".tags span"), (tag) => tag.textContent.trim());
        const searchValues = [card.dataset.projectSearch, ...technologies];
        const matchesSearch = searchValues.some((value) => value.toLowerCase().includes(search));
        const matchesSkill = !skill || technologies.includes(skill);
        card.hidden = !matchesSearch || !matchesSkill;
        if (!card.hidden) count += 1;
      });
      const matchText = query ? ` matching “${query}”` : "";
      const skillText = skill ? ` using ${skill}` : "";
      results.querySelector(".results-count").textContent = `${count} project${count === 1 ? "" : "s"}${matchText}${skillText}`;
      results.querySelector("[data-project-empty]").hidden = count > 0;
      revealContent(results);
    }

    filters.addEventListener("submit", async (event) => {
      event.preventDefault();
      window.clearTimeout(timer);
      const url = new URL(filters.action);
      new FormData(filters).forEach((value, key) => { if (String(value).trim()) url.searchParams.set(key, String(value).trim()); });
      const results = document.getElementById("project-results");
      if (staticFilters) {
        filterStaticProjects(results, url.searchParams.get("q") || "", url.searchParams.get("skill") || "");
        window.history.replaceState(null, "", url);
        return;
      }
      controller?.abort();
      controller = new AbortController();
      const currentController = controller;
      results.setAttribute("aria-busy", "true");
      try {
        const response = await fetch(url, { signal: currentController.signal });
        if (!response.ok) throw new Error("Search unavailable");
        const html = new DOMParser().parseFromString(await response.text(), "text/html");
        const nextResults = html.getElementById("project-results");
        if (!nextResults) throw new Error("Missing search results");
        results.replaceWith(nextResults);
        window.history.replaceState(null, "", url);
        revealContent(nextResults);
      } catch (error) {
        if (error.name !== "AbortError") window.location.assign(url);
      } finally {
        if (controller === currentController) document.getElementById("project-results")?.removeAttribute("aria-busy");
      }
    });
    skillInput.addEventListener("change", () => filters.requestSubmit());
    searchInput.addEventListener("input", () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => filters.requestSubmit(), 300);
    });
    if (staticFilters && window.location.search) {
      const params = new URLSearchParams(window.location.search);
      searchInput.value = (params.get("q") || "").slice(0, 200);
      skillInput.value = params.get("skill") || "";
      filters.requestSubmit();
    }
  }

  document.addEventListener("submit", async (event) => {
    const form = event.target.closest("[data-contact-form]");
    if (!form) return;
    event.preventDefault();
    if (form.dataset.sending === "true") return;
    form.dataset.sending = "true";
    const data = new FormData(form);
    const emailContact = form.hasAttribute("data-email-contact");
    if (emailContact) data.delete("redirect");
    const button = form.querySelector('button[type="submit"]');
    const label = form.querySelector("[data-submit-label]");
    const networkError = form.querySelector(".form-network-error");
    button.disabled = true;
    label.textContent = "Sending…";
    form.setAttribute("aria-busy", "true");
    networkError.hidden = true;
    try {
      const headers = emailContact ? { Accept: "application/json" } : { "HX-Request": "true" };
      const response = await fetch(form.action, { method: "POST", body: data, headers });
      if (!response.ok) throw new Error("Submission unavailable");
      let focusTarget;
      if (emailContact) {
        const result = await response.json();
        if (!result.success) throw new Error("Submission rejected");
        form.reset();
        focusTarget = form.querySelector(".form-feedback");
        const message = document.createElement("p");
        message.className = "flash-message success";
        message.setAttribute("role", "status");
        message.textContent = "Thanks, your message is in. I'll get back to you by email.";
        focusTarget.replaceChildren(message);
      } else {
        const html = new DOMParser().parseFromString(await response.text(), "text/html");
        const nextForm = html.querySelector("[data-contact-form]");
        if (!nextForm) throw new Error("Missing contact response");
        form.replaceWith(nextForm);
        focusTarget = nextForm.querySelector('[aria-invalid="true"]') || nextForm.querySelector(".form-feedback");
      }
      focusTarget.focus({ preventScroll: true });
      focusTarget.scrollIntoView({ behavior: "instant", block: "nearest" });
    } catch {
      networkError.hidden = false;
    } finally {
      button.disabled = false;
      label.textContent = "Send message";
      form.removeAttribute("aria-busy");
      form.dataset.sending = "false";
    }
  });
})();
