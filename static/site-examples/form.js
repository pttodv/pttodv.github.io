(() => {
  const toggleMenu = document.querySelector(".nav-toggle");
  const nav = document.querySelector("#form-nav");
  const mobile = matchMedia("(max-width: 760px)");
  function setMenu(open) {
    toggleMenu.setAttribute("aria-expanded", String(open));
    nav.inert = mobile.matches && !open;
  }
  toggleMenu.hidden = false;
  setMenu(false);
  toggleMenu.addEventListener("click", () => setMenu(nav.inert));
  nav.addEventListener("click", event => {
    const link = event.target.closest("a");
    if (!mobile.matches || !link) return;
    const section = document.querySelector(link.hash);
    section.tabIndex = -1;
    section.focus({preventScroll: true});
    setMenu(false);
  });
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && toggleMenu.getAttribute("aria-expanded") === "true") {
      toggleMenu.focus({preventScroll: true});
      setMenu(false);
    }
  });
  document.addEventListener("click", event => {
    if (!event.target.closest("header") && toggleMenu.getAttribute("aria-expanded") === "true") {
      if (nav.contains(document.activeElement)) toggleMenu.focus({preventScroll: true});
      setMenu(false);
    }
  });
  mobile.addEventListener("change", () => {
    if (mobile.matches && nav.contains(document.activeElement)) toggleMenu.focus({preventScroll: true});
    setMenu(false);
  });

  const tape = document.querySelector(".tape");
  const toggle = tape.querySelector("button");
  toggle.hidden = false;
  toggle.addEventListener("click", () => {
    const paused = tape.classList.toggle("paused");
    toggle.textContent = paused ? "?" : "?";
    toggle.setAttribute("aria-label", (paused ? "Resume" : "Pause") + " scrolling text");
  });

  const filters = document.querySelector("[data-class-filters]");
  const days = filters.querySelectorAll("button");
  const rows = document.querySelectorAll("[data-session-day]");
  filters.hidden = false;
  days.forEach(day => day.addEventListener("click", () => {
    days.forEach(button => button.setAttribute("aria-pressed", String(button === day)));
    let count = 0;
    rows.forEach(row => {
      row.hidden = day.dataset.day !== "all" && day.dataset.day !== row.dataset.sessionDay;
      if (!row.hidden) count++;
    });
    document.querySelector("[data-class-status]").textContent = count + (count === 1 ? " class" : " classes");
  }));

  const visits = document.querySelector("#visits");
  const plans = [...document.querySelectorAll("[data-rate]")];
  const rates = plans.map(plan => Number(plan.dataset.rate));
  function compare() {
    const n = Number(visits.value);
    const costs = [n * rates[0], rates[1] + Math.max(n - 8, 0) * rates[0], rates[2]];
    const min = Math.min(...costs);
    const choice = costs.indexOf(min);
    plans.forEach((plan, i) => plan.classList.toggle("selected", choice === i));
    const extra = choice === 1 && n > 8 ? " + " + (n - 8) + (n === 9 ? " drop-in" : " drop-ins") : "";
    document.querySelector("output").value = n;
    document.querySelector(".estimate").textContent =
      plans[choice].querySelector("dt").textContent + extra + " · ₱" + min.toLocaleString("en-PH") +
      " total · ₱" + Math.round(min / n) + " per visit";
  }
  document.querySelector(".picker").hidden = false;
  visits.addEventListener("input", compare);
  compare();
})();
