(function () {
  "use strict";

  var wasteData = window.WASTE_DATA || [];
  var categories = window.WASTE_CATEGORIES || {};
  var searchInput = document.getElementById("waste-search");
  var searchForm = document.getElementById("search-form");
  var clearButton = document.getElementById("clear-search");
  var filterList = document.getElementById("filter-list");
  var wasteGrid = document.getElementById("waste-grid");
  var resultCount = document.getElementById("result-count");
  var selectedResult = document.getElementById("selected-result");
  var emptyState = document.getElementById("empty-state");
  var resetEmpty = document.getElementById("reset-empty");
  var activeFilter = "all";
  var lastTrigger = null;

  function escapeHtml(value) {
    return String(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }

  function normalize(value) {
    return String(value || "")
      .toLocaleLowerCase("th")
      .replace(/[\s\-_]+/g, "")
      .trim();
  }

  function matchesQuery(item, query) {
    if (!query) return true;
    var terms = [item.name].concat(item.aliases || []);
    return terms.some(function (term) {
      var normalizedTerm = normalize(term);
      return normalizedTerm.indexOf(query) !== -1 || query.indexOf(normalizedTerm) !== -1;
    });
  }

  function getVisibleItems() {
    var query = normalize(searchInput.value);
    return wasteData.filter(function (item) {
      var inCategory = activeFilter === "all" || item.category === activeFilter;
      return inCategory && matchesQuery(item, query);
    });
  }

  function cardTemplate(item) {
    var category = categories[item.category];
    return [
      '<button class="waste-card category-' + escapeHtml(item.category) + '" type="button" data-item-id="' + escapeHtml(item.id) + '" aria-label="ดูวิธีทิ้ง' + escapeHtml(item.name) + '">',
      '  <span class="card-top">',
      '    <span class="item-icon" aria-hidden="true">' + escapeHtml(category.symbol) + '</span>',
      '    <svg class="card-arrow" aria-hidden="true" viewBox="0 0 24 24"><path d="m9 6 6 6-6 6"/></svg>',
      '  </span>',
      '  <h3>' + escapeHtml(item.name) + '</h3>',
      '  <p>' + escapeHtml(category.name) + '</p>',
      '  <span class="bin-badge">' + escapeHtml(category.bin) + '</span>',
      '</button>'
    ].join("");
  }

  function renderItems() {
    var visibleItems = getVisibleItems();
    var query = searchInput.value.trim();

    wasteGrid.setAttribute("aria-busy", "true");
    wasteGrid.innerHTML = visibleItems.map(cardTemplate).join("");
    wasteGrid.setAttribute("aria-busy", "false");

    emptyState.hidden = visibleItems.length !== 0;
    wasteGrid.hidden = visibleItems.length === 0;
    clearButton.hidden = query.length === 0;

    if (query) {
      resultCount.textContent = "พบ " + visibleItems.length + " รายการ สำหรับ “" + query + "”";
    } else if (activeFilter === "all") {
      resultCount.textContent = "ทั้งหมด " + visibleItems.length + " รายการ";
    } else {
      resultCount.textContent = categories[activeFilter].name + " " + visibleItems.length + " รายการ";
    }
  }

  function detailTemplate(item) {
    var category = categories[item.category];
    var steps = item.steps.map(function (step) { return "<li>" + escapeHtml(step) + "</li>"; }).join("");
    return [
      '<button class="detail-close" type="button" aria-label="ปิดรายละเอียด">',
      '  <svg aria-hidden="true" viewBox="0 0 24 24"><path d="m7 7 10 10M17 7 7 17"/></svg>',
      '</button>',
      '<div class="detail-layout category-' + escapeHtml(item.category) + '">',
      '  <div class="detail-summary">',
      '    <span class="item-icon" aria-hidden="true">' + escapeHtml(category.symbol) + '</span>',
      '    <h3>' + escapeHtml(item.name) + '</h3>',
      '    <p>' + escapeHtml(category.name) + '</p>',
      '    <div class="detail-bin"><span class="detail-bin-dot" aria-hidden="true"></span><div><span>ควรทิ้งที่</span><strong>' + escapeHtml(category.bin) + '</strong></div></div>',
      '  </div>',
      '  <div class="detail-content">',
      '    <h4>ก่อนทิ้งควรทำอย่างไร</h4>',
      '    <ol>' + steps + '</ol>',
      '    <p class="caution"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M12 3 2.8 20h18.4L12 3Z"/><path d="M12 9v4M12 16h.01"/></svg><span><strong>ข้อควรระวัง:</strong> ' + escapeHtml(item.caution) + '</span></p>',
      '  </div>',
      '</div>'
    ].join("");
  }

  function openDetail(itemId, trigger) {
    var item = wasteData.find(function (entry) { return entry.id === itemId; });
    if (!item) return;

    lastTrigger = trigger || null;
    selectedResult.innerHTML = detailTemplate(item);
    selectedResult.hidden = false;
    selectedResult.focus({ preventScroll: true });

    var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    selectedResult.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "center" });
  }

  function closeDetail(restoreFocus) {
    selectedResult.hidden = true;
    selectedResult.innerHTML = "";
    if (restoreFocus && lastTrigger && document.body.contains(lastTrigger)) lastTrigger.focus();
    lastTrigger = null;
  }

  function clearAll() {
    searchInput.value = "";
    activeFilter = "all";
    updateFilterButtons();
    closeDetail(false);
    renderItems();
  }

  function updateFilterButtons() {
    filterList.querySelectorAll("[data-filter]").forEach(function (button) {
      var isActive = button.dataset.filter === activeFilter;
      button.classList.toggle("is-active", isActive);
      button.setAttribute("aria-pressed", String(isActive));
    });
  }

  searchInput.addEventListener("input", function () {
    closeDetail(false);
    renderItems();
  });

  searchForm.addEventListener("submit", function (event) {
    event.preventDefault();
    var firstCard = wasteGrid.querySelector("[data-item-id]");
    if (firstCard) openDetail(firstCard.dataset.itemId, firstCard);
  });

  clearButton.addEventListener("click", function () {
    searchInput.value = "";
    closeDetail(false);
    renderItems();
    searchInput.focus();
  });

  filterList.addEventListener("click", function (event) {
    var button = event.target.closest("[data-filter]");
    if (!button) return;
    activeFilter = button.dataset.filter;
    updateFilterButtons();
    closeDetail(false);
    renderItems();
  });

  wasteGrid.addEventListener("click", function (event) {
    var card = event.target.closest("[data-item-id]");
    if (card) openDetail(card.dataset.itemId, card);
  });

  selectedResult.addEventListener("click", function (event) {
    if (event.target.closest(".detail-close")) closeDetail(true);
  });

  selectedResult.addEventListener("keydown", function (event) {
    if (event.key === "Escape") closeDetail(true);
  });

  document.querySelectorAll("[data-query]").forEach(function (button) {
    button.addEventListener("click", function () {
      searchInput.value = button.dataset.query;
      closeDetail(false);
      renderItems();
      searchInput.focus();
    });
  });

  resetEmpty.addEventListener("click", function () {
    clearAll();
    searchInput.focus();
  });

  renderItems();
}());
