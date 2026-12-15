(() => {
  "use strict";

  const schedule = document.querySelector("[data-class-schedule]");
  if (schedule) {
    const filters = schedule.querySelector("[data-class-filters]");
    const buttons = filters.querySelectorAll("[data-day]");
    const rows = schedule.querySelectorAll("[data-session-day]");
    const status = schedule.querySelector("[data-class-status]");
    filters.hidden = false;
    buttons.forEach((button) => {
      button.addEventListener("click", () => {
        buttons.forEach((option) => option.setAttribute("aria-pressed", String(option === button)));
        let count = 0;
        rows.forEach((row) => {
          row.hidden = button.dataset.day !== "all" && row.dataset.sessionDay !== button.dataset.day;
          if (!row.hidden) count += 1;
        });
        status.textContent = `${count} ${count === 1 ? "class" : "classes"} shown.`;
      });
    });
  }

  const dialog = document.querySelector("[data-bag-dialog]");
  if (dialog && typeof dialog.showModal === "function") {
    const open = document.querySelector("[data-open-bag]");
    const count = document.querySelector("[data-bag-count]");
    const list = dialog.querySelector("[data-bag-items]");
    const total = dialog.querySelector("[data-bag-total]");
    const empty = dialog.querySelector("[data-bag-empty]");
    const status = document.querySelector("[data-shop-status]");
    const bag = new Map();
    const currency = new Intl.NumberFormat("en-PH", {style: "currency", currency: "PHP", maximumFractionDigits: 0});

    const render = () => {
      let subtotal = 0;
      let quantity = 0;
      const rows = [];
      for (const [name, item] of bag) {
        subtotal += item.price * item.quantity;
        quantity += item.quantity;
        const row = document.createElement("li");
        const label = document.createElement("span");
        label.textContent = `${name} × ${item.quantity} · ${currency.format(item.price * item.quantity)}`;
        const remove = document.createElement("button");
        remove.type = "button";
        remove.dataset.removeItem = name;
        remove.setAttribute("aria-label", `Remove ${name} from bag`);
        remove.textContent = "Remove";
        row.append(label, remove);
        rows.push(row);
      }
      list.replaceChildren(...rows);
      count.textContent = quantity;
      total.textContent = currency.format(subtotal);
      empty.hidden = bag.size > 0;
    };

    open.hidden = false;
    open.addEventListener("click", () => dialog.showModal());
    document.querySelectorAll("[data-add-item]").forEach((button) => {
      button.hidden = false;
      button.addEventListener("click", () => {
        const {addItem: name, price} = button.dataset;
        const item = bag.get(name) ?? {price: Number(price), quantity: 0};
        item.quantity += 1;
        bag.set(name, item);
        render();
        status.textContent = `${name} added to your bag.`;
        dialog.showModal();
      });
    });
    list.addEventListener("click", (event) => {
      const button = event.target.closest("[data-remove-item]");
      if (!button) return;
      bag.delete(button.dataset.removeItem);
      render();
      (list.querySelector("button") ?? dialog.querySelector("form button")).focus();
    });
  }
})();
