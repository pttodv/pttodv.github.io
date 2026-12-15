(() => {
  const cards = [...document.querySelectorAll(".products article")];
  const products = new Map(cards.map(card => [card.dataset.name, card]));
  const filters = document.querySelector(".filters");
  const categories = [...filters.querySelectorAll("button")];
  const search = filters.querySelector("input");
  const empty = document.querySelector("#empty");
  let selected = categories[0];

  function filter() {
    const query = search.value.trim().toLowerCase();
    let found = 0;
    categories.forEach(button => button.setAttribute("aria-pressed", String(button === selected)));
    cards.forEach(card => {
      const {name, category} = card.dataset;
      const text = [name, category, card.querySelector("p").textContent].join(" ").toLowerCase();
      card.hidden = (selected !== categories[0] && selected.textContent !== category) || !text.includes(query);
      if (!card.hidden) found++;
    });
    document.querySelector(".products").classList.toggle("full", found === cards.length);
    document.querySelector("#result").textContent = found + (found === 1 ? " piece" : " pieces");
    empty.hidden = found !== 0;
  }
  filters.hidden = false;
  categories.forEach(button => button.addEventListener("click", () => {
    selected = button;
    filter();
  }));
  search.addEventListener("input", filter);
  document.querySelector("#search").hidden = false;
  document.querySelector("#search").addEventListener("click", () => {
    document.querySelector("#collection").scrollIntoView();
    search.focus({preventScroll: true});
  });
  empty.querySelector("button").addEventListener("click", () => {
    selected = categories[0];
    search.value = "";
    filter();
    search.focus();
  });
  filter();

  const bag = document.querySelector("#bag");
  const quick = document.querySelector("#quick");
  if (!bag.showModal) return;
  const currency = new Intl.NumberFormat("en-PH", {style: "currency", currency: "PHP", maximumFractionDigits: 0});
  const contents = new Map();
  const list = bag.querySelector("ul");
  const lineTemplate = document.querySelector("#line");
  const count = document.querySelector("[data-bag-count]");
  const launch = document.querySelector("[data-open-bag]");
  const quickAdd = quick.querySelector(".solid");
  const price = name => Number(products.get(name).dataset.price);
  let bagOpener;
  let quickOpener;

  function update(name, qty) {
    if (qty > 0) contents.set(name, qty);
    else contents.delete(name);
    let subtotal = 0;
    let units = 0;
    list.replaceChildren();
    contents.forEach((amount, key) => {
      const item = lineTemplate.content.firstElementChild.cloneNode(true);
      const sum = price(key) * amount;
      subtotal += sum;
      units += amount;
      item.querySelector("img").src = products.get(key).querySelector("img").src;
      item.querySelector("h3").textContent = key;
      item.querySelector(".info span").textContent = currency.format(sum);
      item.querySelector(".quantity span").textContent = amount;
      const labels = ["Decrease " + key, "Increase " + key, "Remove " + key + " from bag"];
      item.querySelectorAll("button").forEach((button, index) => {
        button.setAttribute("aria-label", labels[index]);
        button.addEventListener("click", () => {
          const next = [amount - 1, amount + 1, 0][index];
          const position = [...list.children].indexOf(item);
          update(key, next);
          const row = list.children[position] || list.lastElementChild;
          (row?.querySelectorAll("button")[index] || bag.querySelector("button")).focus();
        });
      });
      list.append(item);
    });
    count.textContent = units;
    bag.querySelector("[data-bag-total]").textContent = currency.format(subtotal);
    bag.querySelector("[data-bag-empty]").hidden = units > 0;
  }

  function openBag(opener) {
    bagOpener = opener;
    bag.showModal();
  }
  function add(name, opener) {
    update(name, (contents.get(name) || 0) + 1);
    if (quick.open) {
      quick.dataset.switching = "";
      bag.dataset.switching = "";
      quick.close();
    }
    openBag(opener);
  }
  bag.addEventListener("close", () => {
    if (bag.open) return;
    delete bag.dataset.switching;
    bagOpener?.focus({preventScroll: true});
  });
  quick.addEventListener("close", () => {
    if (!quick.open && !bag.open) quickOpener?.focus({preventScroll: true});
  });
  launch.hidden = false;
  launch.addEventListener("click", () => openBag(launch));
  document.querySelectorAll("[data-add-item]").forEach(button => {
    button.hidden = false;
    button.addEventListener("click", () => add(button.dataset.addItem, button));
  });
  document.querySelector(".pins").hidden = false;
  document.querySelectorAll("[data-view]").forEach(button => {
    button.hidden = false;
    button.addEventListener("click", () => {
      const name = button.dataset.view;
      delete quick.dataset.switching;
      const product = products.get(name);
      const image = product.querySelector("img");
      quick.querySelector("img").src = image.src;
      quick.querySelector("img").alt = image.alt;
      quick.querySelector("h2").textContent = name;
      quick.querySelector(".finish").textContent = product.querySelector("p").textContent;
      quick.querySelector(".description").textContent = product.dataset.description;
      quickAdd.textContent = "Add to bag · " + currency.format(price(name));
      quickOpener = button;
      quickAdd.onclick = () => add(name, button);
      quick.showModal();
      quick.scrollTop = 0;
    });
  });
  [quick, bag].forEach(dialog => dialog.addEventListener("click", event => {
    const r = dialog.getBoundingClientRect();
    if (event.target === dialog && (event.clientX < r.left || event.clientX > r.right ||
        event.clientY < r.top || event.clientY > r.bottom)) dialog.close();
  }));
})();
