(() => {
  const TRADER_TYPES_COUNT = 7;

  const state = {
    step: 1,
    tradersPerType: 20,
    startingCash: 5000,
    days: 30,
    delayMs: 60,
    initialPrice: 150,
    fairPrice: 125,
    totalTraders: 140,
    points: [], // [{ day, price, buyers, sellers }]
    results: [], // [{ traderType, netWorth }]
    sortKey: 'netWorth',
    sortDir: 'desc',
    eventSource: null,
    hoverIndex: -1,
  };

  const el = {
    stepIndicator: document.getElementById('stepIndicator'),
    step1Card: document.getElementById('step1Card'),
    step2Card: document.getElementById('step2Card'),
    step3Card: document.getElementById('step3Card'),
    step1Form: document.getElementById('step1Form'),
    step2Form: document.getElementById('step2Form'),
    tradersPerType: document.getElementById('tradersPerType'),
    startingCash: document.getElementById('startingCash'),
    totalTradersHint: document.getElementById('totalTradersHint'),
    noOfDays: document.getElementById('noOfDays'),
    delayMs: document.getElementById('delayMs'),
    speedSegment: document.getElementById('speedSegment'),
    backToStep1: document.getElementById('backToStep1'),
    rerunBtn: document.getElementById('rerunBtn'),
    resetBtn: document.getElementById('resetBtn'),
    chipTraders: document.getElementById('chipTraders'),
    chipCash: document.getElementById('chipCash'),
    runChipTraders: document.getElementById('runChipTraders'),
    runChipCash: document.getElementById('runChipCash'),
    runChipDays: document.getElementById('runChipDays'),
    simStatusLabel: document.getElementById('simStatusLabel'),
    simStatusTitle: document.getElementById('simStatusTitle'),
    simBadge: document.getElementById('simBadge'),
    progressLabel: document.getElementById('progressLabel'),
    progressPct: document.getElementById('progressPct'),
    progressBar: document.getElementById('progressBar'),
    dailyLog: document.getElementById('dailyLog'),
    logCount: document.getElementById('logCount'),
    kpiPrice: document.getElementById('kpiPrice'),
    kpiDelta: document.getElementById('kpiDelta'),
    kpiFair: document.getElementById('kpiFair'),
    kpiBuyers: document.getElementById('kpiBuyers'),
    kpiBuyShare: document.getElementById('kpiBuyShare'),
    kpiSellers: document.getElementById('kpiSellers'),
    kpiSellShare: document.getElementById('kpiSellShare'),
    priceChart: document.getElementById('priceChart'),
    priceTooltip: document.getElementById('priceTooltip'),
    volumeChart: document.getElementById('volumeChart'),
    resultsBody: document.getElementById('resultsBody'),
    resultsStatus: document.getElementById('resultsStatus'),
    resultsTable: document.getElementById('resultsTable'),
  };

  function setStep(step) {
    state.step = step;
    el.step1Card.classList.toggle('hidden', step !== 1);
    el.step2Card.classList.toggle('hidden', step !== 2);
    el.step3Card.classList.toggle('hidden', step !== 3);

    const pills = el.stepIndicator.querySelectorAll('.step-pill');
    pills.forEach((pill) => {
      const s = Number(pill.dataset.step);
      pill.classList.toggle('active', s === step);
      pill.classList.toggle('done', s < step);
    });
  }

  function syncPresetChips(inputEl) {
    const val = String(inputEl.value).trim();
    const row = document.querySelector(`.preset-row[data-target="${inputEl.id}"]`);
    if (!row) return;
    row.querySelectorAll('.preset-chip').forEach((chip) => {
      chip.classList.toggle('active', chip.dataset.value === val);
    });
  }

  function updateTotalHint() {
    const t = Math.max(1, parseInt(el.tradersPerType.value || '0', 10) || 1);
    el.totalTradersHint.textContent = `${(t * TRADER_TYPES_COUNT).toLocaleString()} total traders in the market`;
    syncPresetChips(el.tradersPerType);
  }

  function stopStream() {
    if (state.eventSource) {
      state.eventSource.close();
      state.eventSource = null;
    }
  }

  function resetSimulationView() {
    state.points = [];
    state.results = [];
    state.hoverIndex = -1;
    el.dailyLog.innerHTML = '<p class="log-empty">Starting simulation...</p>';
    el.logCount.textContent = '0';
    el.progressLabel.textContent = `Day 0 of ${state.days}`;
    el.progressPct.textContent = '0%';
    el.progressBar.style.width = '0%';
    el.kpiPrice.textContent = state.initialPrice.toFixed(2);
    el.kpiDelta.textContent = 'Start';
    el.kpiDelta.className = 'delta-pill neutral';
    el.kpiFair.textContent = state.fairPrice.toFixed(2);
    el.kpiBuyers.textContent = '0';
    el.kpiBuyShare.textContent = 'Running...';
    el.kpiSellers.textContent = '0';
    el.kpiSellShare.textContent = 'Running...';
    el.resultsStatus.textContent = 'Running';
    el.resultsStatus.className = 'status-pill is-live';
    el.resultsBody.innerHTML = '<tr><td colspan="5" class="empty-cell">Simulation in progress...</td></tr>';
    drawPriceChart();
    drawVolumeChart();
  }

  function startSimulation() {
    stopStream();
    resetSimulationView();

    el.runChipTraders.textContent = state.tradersPerType;
    el.runChipCash.textContent = state.startingCash.toLocaleString();
    el.runChipDays.textContent = state.days;
    el.simStatusLabel.textContent = 'In progress';
    el.simStatusTitle.textContent = 'Running simulation';
    el.simBadge.textContent = 'LIVE';
    el.simBadge.className = 'status-pill is-live';

    setStep(3);

    const url = `/api/simulate?tradersPerType=${encodeURIComponent(state.tradersPerType)}`
      + `&startingCash=${encodeURIComponent(state.startingCash)}`
      + `&days=${encodeURIComponent(state.days)}`
      + `&delayMs=${encodeURIComponent(state.delayMs)}`;

    const es = new EventSource(url);
    state.eventSource = es;

    es.addEventListener('init', (ev) => {
      const data = JSON.parse(ev.data);
      state.initialPrice = data.initialPrice;
      state.fairPrice = data.fairPrice;
      state.totalTraders = data.totalTraders;
      state.days = data.days;
      el.dailyLog.innerHTML = '';
      el.kpiPrice.textContent = state.initialPrice.toFixed(2);
      el.kpiFair.textContent = state.fairPrice.toFixed(2);
      drawPriceChart();
      drawVolumeChart();
    });

    es.addEventListener('day', (ev) => {
      const data = JSON.parse(ev.data);
      if (typeof data.price === 'number') {
        state.points.push({
          day: data.day,
          price: data.price,
          buyers: data.buyers ?? 0,
          sellers: data.sellers ?? 0,
        });
      }

      const pct = Math.min(100, Math.round((data.day / state.days) * 100));
      el.progressLabel.textContent = `Day ${data.day} of ${state.days}`;
      el.progressPct.textContent = `${pct}%`;
      el.progressBar.style.width = `${pct}%`;

      if (typeof data.price === 'number') {
        const diff = data.price - state.initialPrice;
        const diffPct = state.initialPrice ? (diff / state.initialPrice) * 100 : 0;
        el.kpiPrice.textContent = data.price.toFixed(2);
        el.kpiDelta.textContent = `${diff >= 0 ? '+' : ''}${diffPct.toFixed(2)}%`;
        el.kpiDelta.className = `delta-pill ${diff > 0 ? 'up' : diff < 0 ? 'down' : 'neutral'}`;

        el.kpiBuyers.textContent = data.buyers;
        el.kpiSellers.textContent = data.sellers;
        const bPct = state.totalTraders ? ((data.buyers / state.totalTraders) * 100).toFixed(0) : '0';
        const sPct = state.totalTraders ? ((data.sellers / state.totalTraders) * 100).toFixed(0) : '0';
        el.kpiBuyShare.textContent = `${bPct}% of traders`;
        el.kpiSellShare.textContent = `${sPct}% of traders`;
      }

      appendLogLine(data.day, data.raw || `Day ${data.day}`);
      drawPriceChart();
      drawVolumeChart();
    });

    es.addEventListener('result', (ev) => {
      const data = JSON.parse(ev.data);
      state.results = Array.isArray(data.results) ? data.results : [];
      el.resultsStatus.textContent = 'Completed';
      el.resultsStatus.className = 'status-pill is-done';
      renderResultsTable();
    });

    es.addEventListener('done', () => {
      stopStream();
      el.simStatusLabel.textContent = 'Finished';
      el.simStatusTitle.textContent = 'Simulation complete';
      el.simBadge.textContent = 'DONE';
      el.simBadge.className = 'status-pill is-done';
      el.progressBar.style.width = '100%';
      el.progressPct.textContent = '100%';
    });

    es.onerror = () => {
      if (state.eventSource) {
        stopStream();
        el.simStatusLabel.textContent = 'Disconnected';
        el.simStatusTitle.textContent = 'Connection error';
        el.simBadge.textContent = 'ERROR';
        el.simBadge.className = 'status-pill is-error';
        el.resultsStatus.textContent = 'Error';
        el.resultsStatus.className = 'status-pill is-error';
      }
    };
  }

  function appendLogLine(day, text) {
    const empty = el.dailyLog.querySelector('.log-empty');
    if (empty) empty.remove();

    const row = document.createElement('div');
    row.className = 'log-line';

    const daySpan = document.createElement('span');
    daySpan.className = 'log-day';
    daySpan.textContent = `D${String(day).padStart(2, '0')}`;

    const textSpan = document.createElement('span');
    textSpan.textContent = text;

    row.appendChild(daySpan);
    row.appendChild(textSpan);
    el.dailyLog.appendChild(row);
    el.dailyLog.scrollTop = el.dailyLog.scrollHeight;
    el.logCount.textContent = String(el.dailyLog.children.length);
  }

  function renderResultsTable() {
    if (!state.results.length) {
      el.resultsBody.innerHTML = '<tr><td colspan="5" class="empty-cell">No results returned.</td></tr>';
      return;
    }

    const sorted = [...state.results].sort((a, b) => {
      const dir = state.sortDir === 'asc' ? 1 : -1;
      if (state.sortKey === 'traderType') {
        return a.traderType.localeCompare(b.traderType) * dir;
      }
      return (a.netWorth - b.netWorth) * dir;
    });

    const values = state.results.map((r) => r.netWorth);
    const minVal = Math.min(...values);
    const maxVal = Math.max(...values);
    const spread = Math.max(0.001, maxVal - minVal);

    document.querySelectorAll('.sort-arrow').forEach((span) => {
      span.textContent = span.dataset.arrow === state.sortKey
        ? (state.sortDir === 'asc' ? '↑' : '↓')
        : '';
    });

    el.resultsBody.innerHTML = sorted.map((row, idx) => {
      const rank = idx + 1;
      const badgeClass = rank === 1 ? 'top-1' : rank === 2 ? 'top-2' : rank === 3 ? 'top-3' : '';
      const barPct = maxVal === minVal ? 100 : Math.max(8, Math.round(((row.netWorth - minVal) / spread) * 100));
      return `
        <tr>
          <td class="col-rank"><span class="rank-badge ${badgeClass}">${rank}</span></td>
          <td class="trader-name">${escapeHtml(row.traderType)}</td>
          <td class="num">${state.tradersPerType}</td>
          <td class="col-bar">
            <div class="rel-track">
              <div class="rel-fill" style="width:${barPct}%"></div>
            </div>
          </td>
          <td class="num networth-cell">${row.netWorth.toLocaleString(undefined, { minimumFractionDigits: 3, maximumFractionDigits: 3 })}</td>
        </tr>
      `;
    }).join('');
  }

  function escapeHtml(str) {
    return String(str)
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;');
  }

  // ---- Canvas Chart Helpers (Material Warm Theme) ----
  function setupCanvas(canvas) {
    const rect = canvas.parentElement.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    const width = Math.max(240, Math.floor(rect.width));
    const height = Math.max(120, Math.floor(rect.height));
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx, width, height };
  }

  function drawPriceChart() {
    const { ctx, width, height } = setupCanvas(el.priceChart);
    ctx.clearRect(0, 0, width, height);

    const pad = { top: 18, right: 20, bottom: 30, left: 56 };
    const plotW = width - pad.left - pad.right;
    const plotH = height - pad.top - pad.bottom;

    const allPrices = [state.initialPrice, state.fairPrice, ...state.points.map((p) => p.price)];
    let minP = Math.min(...allPrices);
    let maxP = Math.max(...allPrices);
    const span = Math.max(10, maxP - minP);
    minP -= span * 0.14;
    maxP += span * 0.14;

    const xMax = Math.max(1, state.days);
    const xOf = (day) => pad.left + (day / xMax) * plotW;
    const yOf = (price) => pad.top + ((maxP - price) / (maxP - minP)) * plotH;

    // Subtle warm gridlines
    ctx.strokeStyle = '#E8E1D4';
    ctx.lineWidth = 1;
    ctx.font = '600 11px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = '#6E665A';

    const yTicks = 5;
    for (let i = 0; i <= yTicks; i++) {
      const val = minP + ((maxP - minP) * i) / yTicks;
      const y = yOf(val);
      ctx.beginPath();
      ctx.moveTo(pad.left, y);
      ctx.lineTo(pad.left + plotW, y);
      ctx.stroke();
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillText(val.toFixed(1), pad.left - 10, y);
    }

    const xTicks = Math.min(6, xMax);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    for (let i = 0; i <= xTicks; i++) {
      const day = Math.round((xMax * i) / xTicks);
      ctx.fillText(`Day ${day}`, xOf(day), pad.top + plotH + 9);
    }

    // Fair price dashed reference
    const fairY = yOf(state.fairPrice);
    ctx.save();
    ctx.strokeStyle = '#A46200';
    ctx.lineWidth = 1.8;
    ctx.setLineDash([7, 5]);
    ctx.beginPath();
    ctx.moveTo(pad.left, fairY);
    ctx.lineTo(pad.left + plotW, fairY);
    ctx.stroke();
    ctx.restore();

    // Price series
    const series = [{ day: 0, price: state.initialPrice }, ...state.points];
    if (series.length >= 2) {
      const grad = ctx.createLinearGradient(0, pad.top, 0, pad.top + plotH);
      grad.addColorStop(0, 'rgba(14, 107, 93, 0.22)');
      grad.addColorStop(1, 'rgba(14, 107, 93, 0.01)');

      ctx.beginPath();
      series.forEach((pt, idx) => {
        const x = xOf(pt.day);
        const y = yOf(pt.price);
        if (idx === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.lineTo(xOf(series[series.length - 1].day), pad.top + plotH);
      ctx.lineTo(xOf(0), pad.top + plotH);
      ctx.closePath();
      ctx.fillStyle = grad;
      ctx.fill();

      ctx.beginPath();
      series.forEach((pt, idx) => {
        const x = xOf(pt.day);
        const y = yOf(pt.price);
        if (idx === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.strokeStyle = '#0E6B5D';
      ctx.lineWidth = 2.8;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.stroke();
    }

    // Active endpoint
    const last = series[series.length - 1];
    ctx.beginPath();
    ctx.arc(xOf(last.day), yOf(last.price), 5, 0, Math.PI * 2);
    ctx.fillStyle = '#0E6B5D';
    ctx.fill();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Hover state
    if (state.hoverIndex >= 0 && state.hoverIndex < state.points.length) {
      const pt = state.points[state.hoverIndex];
      const hx = xOf(pt.day);
      const hy = yOf(pt.price);
      ctx.save();
      ctx.strokeStyle = 'rgba(30, 28, 24, 0.25)';
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(hx, pad.top);
      ctx.lineTo(hx, pad.top + plotH);
      ctx.stroke();
      ctx.restore();

      ctx.beginPath();
      ctx.arc(hx, hy, 6.5, 0, Math.PI * 2);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      ctx.strokeStyle = '#0E6B5D';
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }
  }

  function roundedBar(ctx, x, y, w, h, r) {
    if (h <= 0) return;
    const radius = Math.min(r, w / 2, h);
    ctx.beginPath();
    ctx.moveTo(x, y + h);
    ctx.lineTo(x, y + radius);
    ctx.quadraticCurveTo(x, y, x + radius, y);
    ctx.lineTo(x + w - radius, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
    ctx.lineTo(x + w, y + h);
    ctx.closePath();
    ctx.fill();
  }

  function drawVolumeChart() {
    const { ctx, width, height } = setupCanvas(el.volumeChart);
    ctx.clearRect(0, 0, width, height);

    const pad = { top: 14, right: 20, bottom: 26, left: 46 };
    const plotW = width - pad.left - pad.right;
    const plotH = height - pad.top - pad.bottom;

    const maxVol = Math.max(10, ...state.points.map((p) => Math.max(p.buyers, p.sellers)));

    ctx.strokeStyle = '#E8E1D4';
    ctx.lineWidth = 1;
    ctx.font = '600 11px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = '#6E665A';

    for (let i = 0; i <= 3; i++) {
      const val = Math.round((maxVol * i) / 3);
      const y = pad.top + plotH - (val / maxVol) * plotH;
      ctx.beginPath();
      ctx.moveTo(pad.left, y);
      ctx.lineTo(pad.left + plotW, y);
      ctx.stroke();
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(val), pad.left - 8, y);
    }

    const totalSlots = Math.max(1, state.days);
    const slotW = plotW / totalSlots;
    const barW = Math.max(2, Math.min(18, slotW * 0.36));

    state.points.forEach((pt) => {
      const centerX = pad.left + (pt.day - 0.5) * slotW;
      const buyH = (pt.buyers / maxVol) * plotH;
      const sellH = (pt.sellers / maxVol) * plotH;

      ctx.fillStyle = '#16794B';
      roundedBar(ctx, centerX - barW - 1, pad.top + plotH - buyH, barW, buyH, 4);

      ctx.fillStyle = '#B94430';
      roundedBar(ctx, centerX + 1, pad.top + plotH - sellH, barW, sellH, 4);
    });

    const xTicks = Math.min(6, totalSlots);
    ctx.fillStyle = '#6E665A';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    for (let i = 1; i <= xTicks; i++) {
      const day = Math.round((totalSlots * i) / xTicks);
      ctx.fillText(`Day ${day}`, pad.left + (day - 0.5) * slotW, pad.top + plotH + 7);
    }
  }

  // Hover Tooltip
  el.priceChart.addEventListener('mousemove', (e) => {
    if (!state.points.length) {
      el.priceTooltip.classList.add('hidden');
      return;
    }
    const rect = el.priceChart.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const padLeft = 56;
    const padRight = 20;
    const plotW = rect.width - padLeft - padRight;
    const approxDay = Math.round(((mx - padLeft) / plotW) * Math.max(1, state.days));

    let bestIdx = -1;
    let bestDist = Infinity;
    state.points.forEach((pt, idx) => {
      const d = Math.abs(pt.day - approxDay);
      if (d < bestDist) {
        bestDist = d;
        bestIdx = idx;
      }
    });

    if (bestIdx >= 0 && mx >= padLeft - 8 && mx <= rect.width - padRight + 8) {
      state.hoverIndex = bestIdx;
      const pt = state.points[bestIdx];
      el.priceTooltip.innerHTML =
        `<strong>Day ${pt.day}</strong><br>` +
        `Price: <strong>${pt.price.toFixed(4)}</strong><br>` +
        `<span class="buy-text">Buyers ${pt.buyers}</span> &middot; ` +
        `<span class="sell-text">Sellers ${pt.sellers}</span>`;
      el.priceTooltip.classList.remove('hidden');

      const tipX = Math.min(rect.width - 175, Math.max(10, mx + 12));
      el.priceTooltip.style.left = `${tipX}px`;
      el.priceTooltip.style.top = '14px';
      drawPriceChart();
    } else {
      state.hoverIndex = -1;
      el.priceTooltip.classList.add('hidden');
      drawPriceChart();
    }
  });

  el.priceChart.addEventListener('mouseleave', () => {
    state.hoverIndex = -1;
    el.priceTooltip.classList.add('hidden');
    drawPriceChart();
  });

  // Preset Chips
  document.querySelectorAll('.preset-row').forEach((row) => {
    const targetInput = document.getElementById(row.dataset.target);
    row.querySelectorAll('.preset-chip').forEach((chip) => {
      chip.addEventListener('click', () => {
        targetInput.value = chip.dataset.value;
        targetInput.dispatchEvent(new Event('input', { bubbles: true }));
      });
    });
  });

  // Speed Segmented Control
  el.speedSegment.querySelectorAll('.seg-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      el.speedSegment.querySelectorAll('.seg-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      el.delayMs.value = btn.dataset.delay;
    });
  });

  // Input listeners
  el.tradersPerType.addEventListener('input', updateTotalHint);
  el.startingCash.addEventListener('input', () => syncPresetChips(el.startingCash));
  el.noOfDays.addEventListener('input', () => syncPresetChips(el.noOfDays));

  // Form & Button Events
  el.step1Form.addEventListener('submit', (e) => {
    e.preventDefault();
    const traders = parseInt(el.tradersPerType.value, 10);
    const cash = parseFloat(el.startingCash.value);
    if (!Number.isFinite(traders) || traders < 1) return;
    if (!Number.isFinite(cash) || cash < 0) return;

    state.tradersPerType = traders;
    state.startingCash = cash;
    el.chipTraders.textContent = traders;
    el.chipCash.textContent = cash.toLocaleString();
    setStep(2);
    el.noOfDays.focus();
  });

  el.backToStep1.addEventListener('click', () => setStep(1));

  el.step2Form.addEventListener('submit', (e) => {
    e.preventDefault();
    const days = parseInt(el.noOfDays.value, 10);
    const delayMs = parseInt(el.delayMs.value, 10);
    if (!Number.isFinite(days) || days < 1) return;

    state.days = Math.min(365, days);
    state.delayMs = Number.isFinite(delayMs) ? delayMs : 60;
    startSimulation();
  });

  el.rerunBtn.addEventListener('click', () => {
    stopStream();
    setStep(2);
  });

  el.resetBtn.addEventListener('click', () => {
    stopStream();
    setStep(1);
  });

  // Table Sorting
  el.resultsTable.querySelectorAll('th.sortable').forEach((th) => {
    th.addEventListener('click', () => {
      const key = th.dataset.sort;
      if (state.sortKey === key) {
        state.sortDir = state.sortDir === 'asc' ? 'desc' : 'asc';
      } else {
        state.sortKey = key;
        state.sortDir = key === 'traderType' ? 'asc' : 'desc';
      }
      renderResultsTable();
    });
  });

  window.addEventListener('resize', () => {
    drawPriceChart();
    drawVolumeChart();
  });

  updateTotalHint();
  setStep(1);
  drawPriceChart();
  drawVolumeChart();
})();
