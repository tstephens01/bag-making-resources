/* Bag Making Resources — directory, quick picks, calculator */
(function () {
  'use strict';

  var data = (typeof SITE_DATA !== 'undefined') ? SITE_DATA : {};
  var shops = data.shops || [];
  var picks = data.quickPicks || [];
  var cheapest = data.cheapestOverall || '';

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  /* ---------- Quick picks ---------- */
  var picksEl = document.getElementById('quick-picks');
  if (picksEl && picks.length) {
    var groups = [];
    var byNeed = {};
    picks.forEach(function (p) {
      if (!byNeed[p.need]) { byNeed[p.need] = []; groups.push(p.need); }
      byNeed[p.need].push(p);
    });
    picksEl.innerHTML = groups.map(function (need) {
      var items = byNeed[need].map(function (p) {
        var name = p.url
          ? '<a href="' + esc(p.url) + '" target="_blank" rel="noopener">' + esc(p.shop) + '</a>'
          : esc(p.shop);
        var label = p.label && p.label.toLowerCase() !== 'open shop'
          ? ' <span class="pick-link-label">— ' + esc(p.label) + '</span>' : '';
        return '<div class="pick"><span class="pick-name">' + name + '</span>' + label +
               '<p class="pick-why">' + esc(p.why) + '</p></div>';
      }).join('');
      return '<div class="pick-group"><h3>' + esc(need) + '</h3>' + items + '</div>';
    }).join('');
  }
  var cheapestEl = document.getElementById('cheapest-overall');
  if (cheapestEl && cheapest) {
    cheapestEl.innerHTML = '<strong>Cheapest basics:</strong> ' + esc(cheapest);
  } else if (cheapestEl) {
    cheapestEl.hidden = true;
  }

  /* ---------- Directory ---------- */
  function searchText(s) {
    var parts = [s.name, s.tags || '', s.category || '', s.notes || '', s.sale || ''];
    (s.links || []).forEach(function (l) { parts.push(l.label, l.kind); });
    (s.prices || []).forEach(function (p) { parts.push(p.label); });
    return parts.join(' ').toLowerCase().replace(/[-_/]/g, ' ');
  }
  shops.forEach(function (s) { s._search = searchText(s); });

  var state = { query: '', need: 'all', quick: null, sort: 'mentions' };

  function matches(s) {
    if (state.need !== 'all' && (s.needs || []).indexOf(state.need) === -1) return false;
    if (state.quick && (s.quick || []).indexOf(state.quick) === -1) return false;
    if (state.query) {
      var terms = state.query.toLowerCase().replace(/[-_/]/g, ' ').split(/\s+/).filter(Boolean);
      for (var i = 0; i < terms.length; i++) {
        if (s._search.indexOf(terms[i]) === -1) return false;
      }
    }
    return true;
  }

  function detail(label, text) {
    return text ? '<p class="shop-detail"><span class="label">' + esc(label) + ':</span> ' + esc(text) + '</p>' : '';
  }

  function card(s) {
    var name = s.url
      ? '<a href="' + esc(s.url) + '" target="_blank" rel="noopener">' + esc(s.name) + '</a>'
      : esc(s.name);
    var mentions = s.mentions > 0
      ? '<span class="mentions" title="How often bag makers recommended this shop">mentioned ' + s.mentions + '×</span>'
      : '';
    var tags = s.tags ? '<p class="shop-tags">' + esc(s.tags.split(';').join(' · ')) + '</p>' : '';
    var links = '';
    if (s.links && s.links.length) {
      links = '<div class="shop-links">' + s.links.map(function (l) {
        return '<a href="' + esc(l.url) + '" target="_blank" rel="noopener">' + esc(l.label) + ' ↗</a>';
      }).join('') + '</div>';
    }
    var prices = '';
    if (s.prices && s.prices.length) {
      prices = '<ul class="shop-prices">' + s.prices.map(function (p) {
        return '<li><span class="label">' + esc(p.label) + ':</span> ' + esc(p.text) + '</li>';
      }).join('') + '</ul>';
    }
    var shipBits = [];
    if (s.shipsFrom) shipBits.push('Ships from ' + s.shipsFrom);
    if (s.freeShip) shipBits.push(s.freeShip);
    if (s.typicalShip) shipBits.push(s.typicalShip);
    var shipping = shipBits.length ? detail('Shipping', shipBits.join(' · ')) : '';
    var sale = detail('Sales', s.sale);
    var notes = s.notes ? '<p class="shop-notes">' + esc(s.notes) + '</p>' : '';
    return '<article class="shop-card">' +
      '<div class="shop-head"><h3 class="shop-name">' + name + '</h3>' + mentions + '</div>' +
      tags + links + prices + shipping + sale + notes +
      '</article>';
  }

  var grid = document.getElementById('shop-grid');
  var countEl = document.getElementById('result-count');
  var noResults = document.getElementById('no-results');

  function render() {
    var list = shops.filter(matches);
    if (state.sort === 'name') {
      list.sort(function (a, b) { return a.name.localeCompare(b.name); });
    } else {
      list.sort(function (a, b) { return (b.mentions || 0) - (a.mentions || 0) || a.name.localeCompare(b.name); });
    }
    grid.innerHTML = list.map(card).join('');
    countEl.textContent = 'Showing ' + list.length + ' of ' + shops.length + ' shops';
    noResults.hidden = list.length > 0;
  }

  var searchInput = document.getElementById('search');
  searchInput.addEventListener('input', function () {
    state.query = searchInput.value.trim();
    render();
  });

  document.getElementById('sort').addEventListener('change', function (e) {
    state.sort = e.target.value;
    render();
  });

  document.querySelectorAll('.filter-chip').forEach(function (btn) {
    btn.addEventListener('click', function () {
      document.querySelectorAll('.filter-chip').forEach(function (b) { b.classList.remove('is-active'); });
      btn.classList.add('is-active');
      state.need = btn.getAttribute('data-need');
      render();
    });
  });

  document.querySelectorAll('.quick-chip').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var q = btn.getAttribute('data-quick');
      if (state.quick === q) {
        state.quick = null;
        btn.classList.remove('is-active');
      } else {
        document.querySelectorAll('.quick-chip').forEach(function (b) { b.classList.remove('is-active'); });
        btn.classList.add('is-active');
        state.quick = q;
      }
      render();
    });
  });

  document.getElementById('home-btn').addEventListener('click', function () {
    state.query = '';
    state.need = 'all';
    state.quick = null;
    state.sort = 'mentions';
    searchInput.value = '';
    document.getElementById('sort').value = 'mentions';
    document.querySelectorAll('.filter-chip').forEach(function (b) {
      b.classList.toggle('is-active', b.getAttribute('data-need') === 'all');
    });
    document.querySelectorAll('.quick-chip').forEach(function (b) { b.classList.remove('is-active'); });
    render();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  render();

  /* ---------- Purse Roll Yield Calculator ---------- */
  var ids = ['roll-width', 'roll-length', 'roll-price', 'panel-width', 'panel-height',
             'panels-per-purse', 'webbing-price', 'webbing-yards'];
  var inputs = {};
  ids.forEach(function (id) { inputs[id] = document.getElementById(id); });

  function num(id) {
    var v = parseFloat(inputs[id].value);
    return isFinite(v) && v > 0 ? v : 0;
  }

  function calc() {
    var rollW = num('roll-width'), rollL = num('roll-length'), rollPrice = num('roll-price');
    var panelW = num('panel-width'), panelH = num('panel-height');
    var perPurse = Math.max(1, Math.floor(num('panels-per-purse')) || 1);
    var webPrice = num('webbing-price'), webYards = num('webbing-yards');

    var outPanels = document.getElementById('out-panels');
    var outPurses = document.getElementById('out-purses');
    var outCost = document.getElementById('out-cost');
    var outLeftover = document.getElementById('out-leftover');
    var note = document.getElementById('calc-note');

    if (!rollW || !rollL || !panelW || !panelH) {
      outPanels.textContent = outPurses.textContent = outCost.textContent = outLeftover.textContent = '–';
      note.textContent = 'Enter roll and panel sizes to see the yield.';
      return;
    }

    var straight = Math.floor(rollW / panelW) * Math.floor(rollL / panelH);
    var rotated = Math.floor(rollW / panelH) * Math.floor(rollL / panelW);
    var panels = Math.max(straight, rotated);
    var purses = Math.floor(panels / perPurse);

    outPanels.textContent = panels;
    outPurses.textContent = purses;

    if (purses > 0) {
      var cost = rollPrice / purses + webPrice * webYards;
      outCost.textContent = '$' + (Math.round((cost + Number.EPSILON) * 100) / 100).toFixed(2);
    } else {
      outCost.textContent = '–';
    }

    var usedArea = purses * perPurse * panelW * panelH;
    var leftover = Math.max(0, (1 - usedArea / (rollW * rollL)) * 100);
    outLeftover.textContent = leftover.toFixed(1) + '%';

    if (panels === 0) {
      note.textContent = 'That panel does not fit on this roll in either direction.';
    } else if (purses === 0) {
      note.textContent = 'Not enough panels on one roll for a whole purse at ' + perPurse + ' panels each.';
    } else {
      var extra = panels - purses * perPurse;
      note.textContent = (rotated > straight
        ? 'Best layout: panels rotated 90°. '
        : 'Best layout: panels straight. ') +
        (extra > 0 ? extra + ' spare panel' + (extra === 1 ? '' : 's') + ' left over for pockets, tabs or a matching pouch.'
                   : 'Every panel gets used.');
    }
  }

  ids.forEach(function (id) {
    inputs[id].addEventListener('input', calc);
  });
  document.getElementById('calc-form').addEventListener('submit', function (e) { e.preventDefault(); });
  calc();
})();
