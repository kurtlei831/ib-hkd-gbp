(function () {
  'use strict';

  const IDEALPRO_GBP_MIN = 20000;
  const THEME_STORAGE_KEY = 'ib-hkd-gbp-theme';

  const i18nApi =
    typeof module !== 'undefined' && module.exports
      ? require('./i18n.js')
      : window.I18N;

  function formatNumber(value, decimals) {
    if (!Number.isFinite(value)) return '—';
    return value.toLocaleString('en-US', {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    });
  }

  function formatSigned(value, decimals, prefix) {
    if (!Number.isFinite(value)) return '—';
    const sign = value > 0 ? '+' : value < 0 ? '−' : '';
    return `${sign}${prefix || ''}${formatNumber(Math.abs(value), decimals)}`;
  }

  /**
   * Core IBKR GBP.HKD purchase & commission calculation engine.
   * Supports:
   * - 'ibkr': IBKR Tiered Spot FX (bps * tradeValue, subject to min USD commission converted via usdHkdRate)
   * - 'auto': IBKR Auto FX conversion (~0.03% spread markup, no separate USD minimum)
   * - 'custom': custom % + optional HKD min fee + optional fixed fee (HKD/GBP)
   * - 'none': zero commission
   */
  function calculatePurchase(params) {
    const hkdBudget = Number(params.hkdBudget);
    const targetRate = Number(params.targetRate);
    const feeMode = params.feeMode || 'ibkr';
    const ibkrBps = Math.max(0, Number(params.ibkrBps) || 0);
    const ibkrMinUsd = Math.max(0, Number(params.ibkrMinUsd) || 0);
    const usdHkdRate = Math.max(0.01, Number(params.usdHkdRate) || 7.78);
    const autoFxPercent = Math.max(0, Number(params.autoFxPercent) || 0);
    const feePercent = Math.max(0, Number(params.feePercent) || 0);
    const feeMinHkd = Math.max(0, Number(params.feeMinHkd) || 0);
    const feeFixed = Math.max(0, Number(params.feeFixed) || 0);
    const fixedCurrency = params.fixedCurrency === 'GBP' ? 'GBP' : 'HKD';
    const deductionMode = params.deductionMode === 'extra' ? 'extra' : 'included';
    const precision = [0, 2, 4].includes(Number(params.precision)) ? Number(params.precision) : 0;
    const lang = params.lang || (i18nApi ? i18nApi.DEFAULT_LANG : 'zh-HK');
    const pack = i18nApi.getPack(lang);

    if (!Number.isFinite(hkdBudget) || hkdBudget <= 0) {
      return { valid: false, errorCode: 'errInvalidBudget', error: pack.errInvalidBudget() };
    }
    if (!Number.isFinite(targetRate) || targetRate <= 0) {
      return { valid: false, errorCode: 'errInvalidRate', error: pack.errInvalidRate() };
    }

    // Normalize fee parameters into (rateDecimal, minHkd, fixedHkd)
    let p = 0;
    let minHkd = 0;
    let fixedHkd = 0;

    if (feeMode === 'ibkr') {
      p = ibkrBps / 10000; // 1 bps = 0.01% = 0.0001
      minHkd = ibkrMinUsd * usdHkdRate;
      fixedHkd = 0;
    } else if (feeMode === 'auto') {
      p = autoFxPercent / 100;
      minHkd = 0;
      fixedHkd = 0;
    } else if (feeMode === 'custom') {
      p = feePercent / 100;
      minHkd = feeMinHkd;
      fixedHkd = fixedCurrency === 'GBP' ? feeFixed * targetRate : feeFixed;
    }

    let rawPrincipalHkd = 0;
    let minFeeApplied = false;

    if (feeMode === 'none') {
      rawPrincipalHkd = hkdBudget;
    } else if (deductionMode === 'included') {
      if (fixedHkd >= hkdBudget) {
        const amtStr = formatNumber(fixedHkd, 2);
        return {
          valid: false,
          errorCode: 'errFeeExceedsBudget',
          errorParam: amtStr,
          error: pack.errFeeExceedsBudget(amtStr),
        };
      }
      const afterFixed = hkdBudget - fixedHkd;
      const candidatePrincipal = afterFixed / (1 + p);
      const candidateVarFee = candidatePrincipal * p;

      if (minHkd > 0 && candidateVarFee < minHkd) {
        const totalMinFee = fixedHkd + minHkd;
        if (totalMinFee >= hkdBudget) {
          const amtStr = formatNumber(totalMinFee, 2);
          return {
            valid: false,
            errorCode: 'errFeeExceedsBudget',
            errorParam: amtStr,
            error: pack.errFeeExceedsBudget(amtStr),
          };
        }
        minFeeApplied = true;
        rawPrincipalHkd = hkdBudget - totalMinFee;
      } else {
        rawPrincipalHkd = candidatePrincipal;
      }
    } else {
      rawPrincipalHkd = hkdBudget;
    }

    const rawGbp = rawPrincipalHkd / targetRate;
    const factor = Math.pow(10, precision);
    const gbpQuantity = Math.floor(rawGbp * factor + 1e-9) / factor;

    if (gbpQuantity <= 0) {
      return { valid: false, errorCode: 'errZeroQuantity', error: pack.errZeroQuantity() };
    }

    const actualPrincipalHkd = gbpQuantity * targetRate;
    let actualFeeHkd = 0;

    if (feeMode === 'none') {
      actualFeeHkd = 0;
      minFeeApplied = false;
    } else {
      const varFee = actualPrincipalHkd * p;
      if (minHkd > 0 && varFee < minHkd) {
        minFeeApplied = true;
        actualFeeHkd = fixedHkd + minHkd;
      } else {
        minFeeApplied = false;
        actualFeeHkd = fixedHkd + varFee;
      }
    }

    const totalOutlayHkd = actualPrincipalHkd + actualFeeHkd;
    const remainingHkd = deductionMode === 'included' ? Math.max(0, hkdBudget - totalOutlayHkd) : 0;
    const effectiveRate = totalOutlayHkd / gbpQuantity;
    const rateImpact = effectiveRate - targetRate;
    const rateImpactBps = (rateImpact / targetRate) * 10000;
    const feeInGbp = actualFeeHkd / targetRate;
    const feeInUsd = actualFeeHkd / usdHkdRate;
    const feeSharePercent = totalOutlayHkd > 0 ? (actualFeeHkd / totalOutlayHkd) * 100 : 0;
    const principalSharePercent = 100 - feeSharePercent;
    const isIdealPro = gbpQuantity >= IDEALPRO_GBP_MIN;

    return {
      valid: true,
      gbpQuantity,
      precision,
      actualPrincipalHkd,
      actualFeeHkd,
      feeInGbp,
      feeInUsd,
      minHkd,
      totalOutlayHkd,
      remainingHkd,
      effectiveRate,
      rateImpact,
      rateImpactBps,
      feeSharePercent,
      principalSharePercent,
      minFeeApplied,
      isIdealPro,
      deductionMode,
      feeMode,
      targetRate,
      hkdBudget,
    };
  }

  function parseNumericInput(str) {
    if (typeof str !== 'string') return Number(str);
    const cleaned = str.replace(/,/g, '').replace(/\s+/g, '');
    if (cleaned === '' || cleaned === '.') return NaN;
    return Number(cleaned);
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { calculatePurchase, parseNumericInput, formatNumber, IDEALPRO_GBP_MIN };
    return;
  }

  function loadInitialTheme() {
    try {
      const saved = localStorage.getItem(THEME_STORAGE_KEY);
      if (saved === 'dark' || saved === 'light') return saved;
    } catch {
      // Ignore storage restrictions
    }
    return 'light';
  }

  const state = {
    lang: i18nApi.DEFAULT_LANG,
    theme: loadInitialTheme(),
    chartMode: 'overview', // 'overview' | 'advanced'
    chartCollapsed: false,
    hkdBudget: 200000,
    targetRate: 9.85,
    feeMode: 'ibkr',
    ibkrBps: 0.2,
    ibkrMinUsd: 2.0,
    usdHkdRate: 7.78,
    autoFxPercent: 0.03,
    feePercent: 0.1,
    feeMinHkd: 0,
    feeFixed: 0,
    fixedCurrency: 'HKD',
    deductionMode: 'included',
    precision: 0,
    scenarios: [],
    scenarioSeq: 1,
    baselineScenarioId: null,
  };

  const el = {
    metaDescription: document.getElementById('meta-description'),
    themeSwitcher: document.getElementById('theme-switcher'),
    langSwitcher: document.getElementById('lang-switcher'),
    chartModeSwitcher: document.getElementById('chart-mode-switcher'),
    toggleChartBtn: document.getElementById('toggle-chart-btn'),
    chartBody: document.getElementById('chart-body'),
    tvChartHost: document.getElementById('tv-chart-host'),
    hkdInput: document.getElementById('hkd-amount'),
    clearHkdBtn: document.getElementById('clear-hkd-btn'),
    rateInput: document.getElementById('target-rate'),
    feeModeGroup: document.getElementById('fee-mode-group'),
    ibkrFeePanel: document.getElementById('ibkr-fee-panel'),
    autoFeePanel: document.getElementById('auto-fee-panel'),
    customFeePanel: document.getElementById('custom-fee-panel'),
    ibkrTierRow: document.getElementById('ibkr-tier-row'),
    ibkrBpsInput: document.getElementById('ibkr-bps'),
    ibkrMinUsdInput: document.getElementById('ibkr-min-usd'),
    usdHkdInput: document.getElementById('usd-hkd-rate'),
    autoFxInput: document.getElementById('auto-fx-percent'),
    feePercentInput: document.getElementById('fee-percent'),
    feeMinInput: document.getElementById('fee-min'),
    feeFixedInput: document.getElementById('fee-fixed'),
    fixedCurrencyToggle: document.getElementById('fixed-currency-toggle'),
    deductionWrap: document.getElementById('deduction-wrap'),
    deductionGroup: document.getElementById('deduction-group'),
    precisionGroup: document.getElementById('precision-group'),
    resetBtn: document.getElementById('reset-btn'),

    validationBanner: document.getElementById('validation-banner'),
    venueBadge: document.getElementById('venue-badge'),
    oddLotNote: document.getElementById('odd-lot-note'),
    gbpQuantity: document.getElementById('gbp-quantity'),
    heroCaption: document.getElementById('hero-caption'),
    copyGbpBtn: document.getElementById('copy-gbp-btn'),
    copyBtnText: document.getElementById('copy-btn-text'),
    effectiveRate: document.getElementById('effective-rate'),
    rateImpact: document.getElementById('rate-impact'),
    totalFeeHkd: document.getElementById('total-fee-hkd'),
    totalFeeSub: document.getElementById('total-fee-sub'),
    principalHkd: document.getElementById('principal-hkd'),
    principalSub: document.getElementById('principal-sub'),
    totalOutlayLabel: document.getElementById('total-outlay-label'),
    totalOutlayHkd: document.getElementById('total-outlay-hkd'),
    remainderSub: document.getElementById('remainder-sub'),
    breakdownRatioText: document.getElementById('breakdown-ratio-text'),
    barPrincipal: document.getElementById('bar-principal'),
    barFee: document.getElementById('bar-fee'),
    formulaText: document.getElementById('formula-text'),

    scenarioLabelInput: document.getElementById('scenario-label'),
    pinScenarioBtn: document.getElementById('pin-scenario-btn'),
    sensitivityTbody: document.getElementById('sensitivity-tbody'),
    scenariosEmpty: document.getElementById('scenarios-empty'),
    scenariosSummary: document.getElementById('scenarios-summary'),
    scenariosTableWrap: document.getElementById('scenarios-table-wrap'),
    scenariosTbody: document.getElementById('scenarios-tbody'),
    clearScenariosBtn: document.getElementById('clear-scenarios-btn'),
  };

  let latestResult = null;
  let copyTimer = null;
  let renderedChartSignature = '';

  function pack() {
    return i18nApi.getPack(state.lang);
  }

  function syncChartControls() {
    const p = pack();
    el.chartBody.classList.toggle('is-hidden', state.chartCollapsed);
    el.toggleChartBtn.textContent = state.chartCollapsed ? p.chartExpand : p.chartCollapse;
    el.toggleChartBtn.setAttribute('aria-expanded', String(!state.chartCollapsed));
    el.chartModeSwitcher.querySelectorAll('[data-chart-mode]').forEach((btn) => {
      const active = btn.dataset.chartMode === state.chartMode;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
    });
    el.tvChartHost.classList.toggle('is-advanced', state.chartMode === 'advanced');
  }

  function renderChartWidget() {
    syncChartControls();
    if (state.chartCollapsed || !el.tvChartHost) return;

    const tvLocale = state.lang === 'zh-HK' ? 'zh_TW' : 'en';
    const tvTheme = state.theme === 'dark' ? 'dark' : 'light';
    const signature = `${state.chartMode}|${tvTheme}|${tvLocale}`;
    if (renderedChartSignature === signature) return;
    renderedChartSignature = signature;

    el.tvChartHost.innerHTML = '';

    const container = document.createElement('div');
    container.className = 'tradingview-widget-container';
    container.style.width = '100%';
    container.style.height = '100%';

    const widgetNode = document.createElement('div');
    widgetNode.className = 'tradingview-widget-container__widget';
    widgetNode.style.width = '100%';
    widgetNode.style.height = '100%';
    container.appendChild(widgetNode);

    const script = document.createElement('script');
    script.type = 'text/javascript';
    script.async = true;

    if (state.chartMode === 'advanced') {
      script.src = 'https://s3.tradingview.com/external-embedding/embed-widget-advanced-chart.js';
      script.textContent = JSON.stringify({
        autosize: true,
        symbol: 'FX_IDC:GBPHKD',
        interval: '15',
        timezone: 'Asia/Hong_Kong',
        theme: tvTheme,
        style: '1',
        locale: tvLocale,
        allow_symbol_change: false,
        calendar: false,
        hide_volume: true,
        support_host: 'https://www.tradingview.com',
      });
    } else {
      script.src = 'https://s3.tradingview.com/external-embedding/embed-widget-symbol-overview.js';
      script.textContent = JSON.stringify({
        symbols: [['GBP.HKD', 'FX_IDC:GBPHKD|1D']],
        chartOnly: false,
        width: '100%',
        height: '100%',
        locale: tvLocale,
        colorTheme: tvTheme,
        autosize: true,
        showVolume: false,
        showMA: false,
        hideDateRanges: false,
        hideMarketStatus: false,
        hideSymbolLogo: false,
        scalePosition: 'right',
        scaleMode: 'Normal',
        fontFamily: '-apple-system, BlinkMacSystemFont, PingFang HK, Noto Sans TC, sans-serif',
        fontSize: '11',
        noTimeScale: false,
        valuesTracking: '1',
        changeMode: 'price-and-percent',
        chartType: 'area',
        lineWidth: 2,
        lineType: 0,
        dateRanges: ['1d|5', '1w|30', '1m|60', '3m|240', '12m|1D', '60m|1W'],
        lineColor: tvTheme === 'dark' ? '#18a57d' : '#0f5c4a',
        topColor: tvTheme === 'dark' ? 'rgba(24, 165, 125, 0.28)' : 'rgba(15, 92, 74, 0.22)',
        bottomColor: tvTheme === 'dark' ? 'rgba(24, 165, 125, 0.02)' : 'rgba(15, 92, 74, 0.02)',
      });
    }

    container.appendChild(script);
    el.tvChartHost.appendChild(container);
  }

  function applyTheme(theme) {
    state.theme = theme === 'dark' ? 'dark' : 'light';
    document.documentElement.dataset.theme = state.theme;
    const themeColorMeta = document.getElementById('theme-color-meta');
    if (themeColorMeta) {
      themeColorMeta.setAttribute('content', state.theme === 'dark' ? '#0b1016' : '#f4f3ee');
    }
    el.themeSwitcher.querySelectorAll('[data-theme-value]').forEach((btn) => {
      const active = btn.dataset.themeValue === state.theme;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
    });
    try {
      localStorage.setItem(THEME_STORAGE_KEY, state.theme);
    } catch {
      // Ignore storage errors
    }
    renderChartWidget();
  }

  function applyStaticTranslations() {
    const p = pack();
    document.documentElement.lang = p.htmlLang;
    document.title = p.pageTitle;
    if (el.metaDescription) {
      el.metaDescription.setAttribute('content', p.metaDescription);
    }

    document.querySelectorAll('[data-i18n]').forEach((node) => {
      const key = node.dataset.i18n;
      if (typeof p[key] === 'string') {
        node.textContent = p[key];
      }
    });

    document.querySelectorAll('[data-i18n-placeholder]').forEach((node) => {
      const key = node.dataset.i18nPlaceholder;
      if (typeof p[key] === 'string') {
        node.setAttribute('placeholder', p[key]);
      }
    });

    document.querySelectorAll('[data-i18n-title]').forEach((node) => {
      const key = node.dataset.i18nTitle;
      if (typeof p[key] === 'string') {
        node.setAttribute('title', p[key]);
      }
    });

    document.querySelectorAll('[data-i18n-aria]').forEach((node) => {
      const key = node.dataset.i18nAria;
      if (typeof p[key] === 'string') {
        node.setAttribute('aria-label', p[key]);
      }
    });

    el.langSwitcher.querySelectorAll('[data-lang]').forEach((btn) => {
      const active = btn.dataset.lang === state.lang;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
    });
  }

  function describeFeeSetting(s) {
    const p = pack();
    if (s.feeMode === 'none') return p.feeSummaryNone;
    if (s.feeMode === 'ibkr') {
      return p.feeSummaryIbkr(formatNumber(s.ibkrBps, 2), formatNumber(s.ibkrMinUsd, 2));
    }
    if (s.feeMode === 'auto') {
      return p.feeSummaryAuto(formatNumber(s.autoFxPercent, 3).replace(/\.?0+$/, ''));
    }
    const pctStr = s.feePercent > 0 ? formatNumber(s.feePercent, 3).replace(/\.?0+$/, '') : '';
    const minStr = s.feeMinHkd > 0 ? formatNumber(s.feeMinHkd, 0) : '';
    const sym = s.fixedCurrency === 'GBP' ? '£' : 'HK$';
    const fixedStr = s.feeFixed > 0 ? `${sym}${formatNumber(s.feeFixed, 2)}` : '';
    return p.feeSummaryCustom(pctStr, minStr, fixedStr);
  }

  function updateFeeVisibility() {
    const mode = state.feeMode;
    el.ibkrFeePanel.classList.toggle('is-hidden', mode !== 'ibkr');
    el.autoFeePanel.classList.toggle('is-hidden', mode !== 'auto');
    el.customFeePanel.classList.toggle('is-hidden', mode !== 'custom');
    el.deductionWrap.classList.toggle('is-hidden', mode === 'none');
  }

  function updateFormulaText(res) {
    const p = pack();
    if (state.feeMode === 'none') {
      el.formulaText.textContent = p.formulaNone;
      return;
    }
    if (state.deductionMode === 'extra') {
      el.formulaText.textContent = p.formulaExtra;
      return;
    }
    if (state.feeMode === 'ibkr') {
      if (res && res.minFeeApplied) {
        el.formulaText.textContent = p.formulaIbkrMin(
          formatNumber(state.ibkrMinUsd, 2),
          formatNumber(res.minHkd, 2)
        );
      } else {
        el.formulaText.textContent = p.formulaIbkrBps(formatNumber(state.ibkrBps, 2));
      }
    } else if (state.feeMode === 'auto') {
      el.formulaText.textContent = p.formulaAuto(
        formatNumber(state.autoFxPercent, 3).replace(/\.?0+$/, '')
      );
    } else {
      el.formulaText.textContent = p.formulaCustomIncluded;
    }
  }

  function syncActiveChips() {
    document.querySelectorAll('#hkd-presets .chip-btn').forEach((btn) => {
      const val = Number(btn.dataset.hkd);
      btn.classList.toggle('is-active', val === state.hkdBudget);
    });
    el.ibkrTierRow.querySelectorAll('[data-ibkr-bps]').forEach((btn) => {
      const bps = Number(btn.dataset.ibkrBps);
      const min = Number(btn.dataset.ibkrMin);
      const active = Math.abs(bps - state.ibkrBps) < 1e-9 && Math.abs(min - state.ibkrMinUsd) < 1e-9;
      btn.classList.toggle('is-active', active);
    });
  }

  function renderSensitivityTable(currentRes) {
    const p = pack();
    if (!currentRes || !currentRes.valid) {
      el.sensitivityTbody.innerHTML =
        `<tr><td colspan="6" style="text-align:center;color:var(--ink-muted);padding:18px;">${escapeHtml(p.sensitivityEmpty)}</td></tr>`;
      return;
    }

    const deltas = [-0.1, -0.05, 0, 0.05, 0.1];
    const rowsHtml = deltas
      .map((delta) => {
        const candidateRate = Number((state.targetRate + delta).toFixed(4));
        if (candidateRate <= 0) return '';

        const sim = calculatePurchase({
          ...state,
          targetRate: candidateRate,
        });
        if (!sim.valid) return '';

        const isCurrent = delta === 0;
        const gbpDiff = sim.gbpQuantity - currentRes.gbpQuantity;
        const diffClass = gbpDiff > 0 ? 'delta-pos' : gbpDiff < 0 ? 'delta-neg' : 'delta-zero';
        const diffText = isCurrent
          ? p.currentTargetBadge
          : formatSigned(gbpDiff, state.precision, '£');
        const deltaLabel = isCurrent
          ? '0.00'
          : formatSigned(delta, 2, '');
        const rateStr = candidateRate.toFixed(4);

        return `
          <tr class="sens-row ${isCurrent ? 'is-current' : ''}" data-rate="${rateStr}" tabindex="0" title="${escapeHtml(p.sensitivityRowTitle(rateStr))}">
            <td>${formatNumber(candidateRate, 4)}</td>
            <td class="hide-sm">${deltaLabel}</td>
            <td class="num-col"><strong>£${formatNumber(sim.gbpQuantity, state.precision)}</strong></td>
            <td class="num-col ${diffClass}">${escapeHtml(diffText)}</td>
            <td class="num-col hide-sm">HK$ ${formatNumber(sim.actualFeeHkd, 2)}</td>
            <td class="num-col">${formatNumber(sim.effectiveRate, 4)}</td>
          </tr>
        `;
      })
      .join('');

    el.sensitivityTbody.innerHTML = rowsHtml;
  }

  function renderScenarios() {
    const p = pack();
    const list = state.scenarios;
    const hasItems = list.length > 0;
    el.scenariosEmpty.classList.toggle('is-hidden', hasItems);
    el.scenariosTableWrap.classList.toggle('is-hidden', !hasItems);
    el.clearScenariosBtn.classList.toggle('is-hidden', !hasItems);

    if (!hasItems) {
      el.scenariosSummary.classList.add('is-hidden');
      el.scenariosSummary.textContent = '';
      el.scenariosTbody.innerHTML = '';
      return;
    }

    let bestEffective = Infinity;
    let maxGbpItem = list[0];
    let minGbpItem = list[0];
    list.forEach((item) => {
      if (item.effectiveRate < bestEffective) {
        bestEffective = item.effectiveRate;
      }
      if (item.gbpQuantity > maxGbpItem.gbpQuantity) {
        maxGbpItem = item;
      }
      if (item.gbpQuantity < minGbpItem.gbpQuantity) {
        minGbpItem = item;
      }
    });

    // Resolve active baseline scenario (defaults to highest GBP scenario)
    let baselineItem = list.find((item) => item.id === state.baselineScenarioId);
    if (!baselineItem) {
      baselineItem = maxGbpItem;
      state.baselineScenarioId = null;
    }

    // Best-vs-worst GBP spread banner when 2+ scenarios exist
    if (list.length >= 2) {
      const spreadGbp = maxGbpItem.gbpQuantity - minGbpItem.gbpQuantity;
      const summaryPrecision = Math.max(maxGbpItem.precision, minGbpItem.precision);
      if (spreadGbp > 1e-9) {
        const bestName = maxGbpItem.customLabel || p.defaultScenarioName(maxGbpItem.seq);
        const worstName = minGbpItem.customLabel || p.defaultScenarioName(minGbpItem.seq);
        const hkdEq = spreadGbp * maxGbpItem.targetRate;
        el.scenariosSummary.textContent = p.scenarioSpreadSummary(
          bestName,
          worstName,
          formatNumber(spreadGbp, summaryPrecision),
          formatNumber(hkdEq, 2)
        );
      } else {
        el.scenariosSummary.textContent = p.scenarioSpreadZero;
      }
      el.scenariosSummary.classList.remove('is-hidden');
    } else {
      el.scenariosSummary.classList.add('is-hidden');
      el.scenariosSummary.textContent = '';
    }

    el.scenariosTbody.innerHTML = list
      .map((item) => {
        const isBest = list.length > 1 && Math.abs(item.effectiveRate - bestEffective) < 1e-6;
        const isBaseline = list.length > 1 && item.id === baselineItem.id;
        const displayLabel = item.customLabel || p.defaultScenarioName(item.seq);
        const deductionTag = item.feeMode === 'none'
          ? ''
          : item.deductionMode === 'included'
            ? p.deductionTagIncluded
            : p.deductionTagExtra;
        const feeSummary = describeFeeSetting(item);

        let diffCellHtml = '<span class="delta-zero">—</span>';
        if (list.length > 1) {
          if (isBaseline) {
            diffCellHtml = `<span class="baseline-badge">${escapeHtml(p.baselineBadge)}</span>`;
          } else {
            const gbpDiff = item.gbpQuantity - baselineItem.gbpQuantity;
            const diffPrecision = Math.max(item.precision, baselineItem.precision);
            const diffClass = gbpDiff > 1e-9 ? 'delta-pos' : gbpDiff < -1e-9 ? 'delta-neg' : 'delta-zero';
            const diffStr = Math.abs(gbpDiff) < 1e-9
              ? '£0'
              : formatSigned(gbpDiff, diffPrecision, '£');
            diffCellHtml = `<span class="${diffClass}">${escapeHtml(diffStr)}</span>`;
          }
        }

        return `
          <tr class="scenario-row ${isBaseline ? 'is-baseline' : ''}" data-scenario-id="${item.id}" title="${escapeHtml(p.scenarioRowTitle(displayLabel))}">
            <td>
              <strong>${escapeHtml(displayLabel)}</strong>
              ${isBest ? `<span class="best-badge">${escapeHtml(p.bestRateBadge)}</span>` : ''}
            </td>
            <td class="num-col"><strong>£${formatNumber(item.gbpQuantity, item.precision)}</strong></td>
            <td class="num-col">${diffCellHtml}</td>
            <td class="num-col">${formatNumber(item.effectiveRate, 4)}</td>
            <td class="num-col">${formatNumber(item.targetRate, 4)}</td>
            <td>${escapeHtml(feeSummary)}${escapeHtml(deductionTag)}</td>
            <td class="num-col">HK$ ${formatNumber(item.actualFeeHkd, 2)}</td>
            <td class="num-col">HK$ ${formatNumber(item.totalOutlayHkd, 2)}</td>
            <td class="action-col">
              <button type="button" class="row-remove-btn" data-remove-id="${item.id}" aria-label="${escapeHtml(p.removeScenarioAria(displayLabel))}">${escapeHtml(p.removeBtn)}</button>
            </td>
          </tr>
        `;
      })
      .join('');
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function render() {
    const p = pack();
    updateFeeVisibility();
    syncActiveChips();

    const res = calculatePurchase(state);
    latestResult = res;
    updateFormulaText(res);

    if (!res.valid) {
      el.validationBanner.textContent = res.error;
      el.validationBanner.classList.remove('is-hidden');
      el.oddLotNote.classList.add('is-hidden');
      el.gbpQuantity.textContent = '0';
      el.heroCaption.textContent = p.invalidCaption;
      el.effectiveRate.textContent = '—';
      el.rateImpact.textContent = '—';
      el.totalFeeHkd.textContent = '—';
      el.totalFeeSub.textContent = '—';
      el.principalHkd.textContent = '—';
      el.principalSub.textContent = '—';
      el.totalOutlayLabel.textContent =
        state.deductionMode === 'extra' ? p.metricOutlayExtra : p.metricOutlayIncluded;
      el.totalOutlayHkd.textContent = '—';
      el.remainderSub.textContent = '—';
      el.breakdownRatioText.textContent = '—';
      el.barPrincipal.style.width = '0%';
      el.barFee.style.width = '0%';
      el.pinScenarioBtn.disabled = true;
      renderSensitivityTable(null);
      return;
    }

    el.validationBanner.classList.add('is-hidden');
    el.pinScenarioBtn.disabled = false;

    // Venue routing badge (IDEALPRO vs Odd Lot vs Auto FX)
    if (state.feeMode === 'auto') {
      el.venueBadge.textContent = p.venueAutoFx;
      el.venueBadge.className = 'venue-badge venue-badge--idealpro';
      el.oddLotNote.classList.add('is-hidden');
    } else if (res.isIdealPro) {
      el.venueBadge.textContent = p.venueIdealPro;
      el.venueBadge.className = 'venue-badge venue-badge--idealpro';
      el.oddLotNote.classList.add('is-hidden');
    } else {
      el.venueBadge.textContent = p.venueOddLot;
      el.venueBadge.className = 'venue-badge venue-badge--oddlot';
      el.oddLotNote.classList.remove('is-hidden');
    }

    el.gbpQuantity.textContent = formatNumber(res.gbpQuantity, res.precision);
    el.heroCaption.textContent = p.heroCaption(
      formatNumber(res.targetRate, 4),
      state.feeMode,
      state.deductionMode
    );

    el.effectiveRate.textContent = formatNumber(res.effectiveRate, 4);
    el.rateImpact.textContent =
      res.rateImpact > 0.00001
        ? p.rateImpactHigher(formatNumber(res.rateImpact, 4), formatNumber(res.rateImpactBps, 2))
        : p.rateImpactZero;

    el.totalFeeHkd.textContent = `HK$ ${formatNumber(res.actualFeeHkd, 2)}`;
    if (state.feeMode === 'ibkr') {
      el.totalFeeSub.textContent = p.feeSub(
        formatNumber(res.feeInUsd, 2),
        formatNumber(res.feeInGbp, 2),
        res.minFeeApplied,
        formatNumber(state.ibkrMinUsd, 2)
      );
    } else {
      el.totalFeeSub.textContent = p.feeSubNoUsd(
        formatNumber(res.feeInGbp, 2),
        formatNumber(res.feeSharePercent, 3),
        res.minFeeApplied
      );
    }

    el.principalHkd.textContent = `HK$ ${formatNumber(res.actualPrincipalHkd, 2)}`;
    el.principalSub.textContent = p.principalSub(formatNumber(res.principalSharePercent, 3));

    el.totalOutlayLabel.textContent =
      state.deductionMode === 'extra' ? p.metricOutlayExtra : p.metricOutlayIncluded;
    el.totalOutlayHkd.textContent = `HK$ ${formatNumber(res.totalOutlayHkd, 2)}`;

    if (state.deductionMode === 'included') {
      el.remainderSub.textContent =
        res.remainingHkd >= 0.005
          ? p.remainderWithChange(formatNumber(res.remainingHkd, 2))
          : p.remainderExact;
    } else {
      el.remainderSub.textContent = p.outlayBreakdown(
        formatNumber(res.actualPrincipalHkd, 2),
        formatNumber(res.actualFeeHkd, 2)
      );
    }

    el.breakdownRatioText.textContent = p.breakdownRatio(
      formatNumber(res.principalSharePercent, 2),
      formatNumber(res.feeSharePercent, 2)
    );
    el.barPrincipal.style.width = `${Math.max(0, Math.min(100, res.principalSharePercent)).toFixed(2)}%`;
    el.barFee.style.width = `${Math.max(0, Math.min(100, res.feeSharePercent)).toFixed(2)}%`;

    renderSensitivityTable(res);
  }

  function setLanguage(lang) {
    if (!i18nApi.SUPPORTED_LANGS.includes(lang)) return;
    state.lang = lang;
    clearTimeout(copyTimer);
    applyStaticTranslations();
    renderChartWidget();
    render();
    renderScenarios();
  }

  // Event Bindings
  el.themeSwitcher.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-theme-value]');
    if (!btn) return;
    applyTheme(btn.dataset.themeValue);
  });

  el.langSwitcher.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-lang]');
    if (!btn) return;
    setLanguage(btn.dataset.lang);
  });

  el.chartModeSwitcher.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-chart-mode]');
    if (!btn) return;
    const mode = btn.dataset.chartMode;
    if (mode !== 'overview' && mode !== 'advanced') return;
    state.chartMode = mode;
    if (state.chartCollapsed) {
      state.chartCollapsed = false;
    }
    renderChartWidget();
  });

  el.toggleChartBtn.addEventListener('click', () => {
    state.chartCollapsed = !state.chartCollapsed;
    renderChartWidget();
  });

  el.hkdInput.addEventListener('input', () => {
    state.hkdBudget = parseNumericInput(el.hkdInput.value);
    render();
  });

  el.hkdInput.addEventListener('blur', () => {
    if (Number.isFinite(state.hkdBudget) && state.hkdBudget > 0) {
      el.hkdInput.value = formatNumber(state.hkdBudget, Number.isInteger(state.hkdBudget) ? 0 : 2);
    }
  });

  el.clearHkdBtn.addEventListener('click', () => {
    el.hkdInput.value = '';
    state.hkdBudget = NaN;
    el.hkdInput.focus();
    render();
  });

  document.getElementById('hkd-presets').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-hkd]');
    if (!btn) return;
    const val = Number(btn.dataset.hkd);
    state.hkdBudget = val;
    el.hkdInput.value = formatNumber(val, 0);
    render();
  });

  el.rateInput.addEventListener('input', () => {
    state.targetRate = parseNumericInput(el.rateInput.value);
    render();
  });

  el.rateInput.addEventListener('blur', () => {
    if (Number.isFinite(state.targetRate) && state.targetRate > 0) {
      el.rateInput.value = state.targetRate.toFixed(4);
    }
  });

  document.querySelector('.nudge-row').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-delta]');
    if (!btn) return;
    const delta = Number(btn.dataset.delta);
    const base = Number.isFinite(state.targetRate) && state.targetRate > 0 ? state.targetRate : 9.85;
    const next = Math.max(0.01, Number((base + delta).toFixed(4)));
    state.targetRate = next;
    el.rateInput.value = next.toFixed(4);
    render();
  });

  el.feeModeGroup.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-fee-mode]');
    if (!btn) return;
    state.feeMode = btn.dataset.feeMode;
    el.feeModeGroup.querySelectorAll('.seg-btn').forEach((b) => {
      const active = b === btn;
      b.classList.toggle('is-active', active);
      b.setAttribute('aria-checked', String(active));
    });
    render();
  });

  el.ibkrTierRow.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-ibkr-bps]');
    if (!btn) return;
    state.ibkrBps = Number(btn.dataset.ibkrBps);
    state.ibkrMinUsd = Number(btn.dataset.ibkrMin);
    el.ibkrBpsInput.value = state.ibkrBps.toFixed(2);
    el.ibkrMinUsdInput.value = state.ibkrMinUsd.toFixed(2);
    render();
  });

  el.ibkrBpsInput.addEventListener('input', () => {
    const val = parseNumericInput(el.ibkrBpsInput.value);
    state.ibkrBps = Number.isFinite(val) ? Math.max(0, val) : 0;
    render();
  });

  el.ibkrMinUsdInput.addEventListener('input', () => {
    const val = parseNumericInput(el.ibkrMinUsdInput.value);
    state.ibkrMinUsd = Number.isFinite(val) ? Math.max(0, val) : 0;
    render();
  });

  el.usdHkdInput.addEventListener('input', () => {
    const val = parseNumericInput(el.usdHkdInput.value);
    if (Number.isFinite(val) && val > 0) {
      state.usdHkdRate = val;
      render();
    }
  });

  el.autoFxInput.addEventListener('input', () => {
    const val = parseNumericInput(el.autoFxInput.value);
    state.autoFxPercent = Number.isFinite(val) ? Math.max(0, val) : 0;
    render();
  });

  el.feePercentInput.addEventListener('input', () => {
    const val = parseNumericInput(el.feePercentInput.value);
    state.feePercent = Number.isFinite(val) ? Math.max(0, val) : 0;
    render();
  });

  el.feeMinInput.addEventListener('input', () => {
    const val = parseNumericInput(el.feeMinInput.value);
    state.feeMinHkd = Number.isFinite(val) ? Math.max(0, val) : 0;
    render();
  });

  el.feeFixedInput.addEventListener('input', () => {
    const val = parseNumericInput(el.feeFixedInput.value);
    state.feeFixed = Number.isFinite(val) ? Math.max(0, val) : 0;
    render();
  });

  el.fixedCurrencyToggle.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-fixed-currency]');
    if (!btn) return;
    state.fixedCurrency = btn.dataset.fixedCurrency;
    el.fixedCurrencyToggle.querySelectorAll('.curr-btn').forEach((b) => {
      b.classList.toggle('is-active', b === btn);
    });
    render();
  });

  el.deductionGroup.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-deduction]');
    if (!btn) return;
    state.deductionMode = btn.dataset.deduction;
    el.deductionGroup.querySelectorAll('.pill-btn').forEach((b) => {
      const active = b === btn;
      b.classList.toggle('is-active', active);
      b.setAttribute('aria-checked', String(active));
    });
    render();
  });

  el.precisionGroup.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-precision]');
    if (!btn) return;
    state.precision = Number(btn.dataset.precision);
    el.precisionGroup.querySelectorAll('.seg-btn').forEach((b) => {
      const active = b === btn;
      b.classList.toggle('is-active', active);
      b.setAttribute('aria-checked', String(active));
    });
    render();
  });

  el.copyGbpBtn.addEventListener('click', async () => {
    if (!latestResult || !latestResult.valid) return;
    const rawValue = latestResult.gbpQuantity.toFixed(latestResult.precision);
    try {
      await navigator.clipboard.writeText(rawValue);
      el.copyBtnText.textContent = pack().copiedBtn;
    } catch {
      el.copyBtnText.textContent = rawValue;
    }
    clearTimeout(copyTimer);
    copyTimer = setTimeout(() => {
      el.copyBtnText.textContent = pack().copyBtn;
    }, 1600);
  });

  el.sensitivityTbody.addEventListener('click', (e) => {
    const row = e.target.closest('tr[data-rate]');
    if (!row) return;
    const rate = Number(row.dataset.rate);
    if (!Number.isFinite(rate)) return;
    state.targetRate = rate;
    el.rateInput.value = rate.toFixed(4);
    render();
  });

  el.sensitivityTbody.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    const row = e.target.closest('tr[data-rate]');
    if (!row) return;
    e.preventDefault();
    row.click();
  });

  el.pinScenarioBtn.addEventListener('click', () => {
    if (!latestResult || !latestResult.valid) return;
    const seq = state.scenarioSeq++;
    state.scenarios.push({
      id: seq,
      seq,
      customLabel: el.scenarioLabelInput.value.trim(),
      totalOutlayHkd: latestResult.totalOutlayHkd,
      targetRate: latestResult.targetRate,
      feeMode: state.feeMode,
      ibkrBps: state.ibkrBps,
      ibkrMinUsd: state.ibkrMinUsd,
      autoFxPercent: state.autoFxPercent,
      feePercent: state.feePercent,
      feeMinHkd: state.feeMinHkd,
      feeFixed: state.feeFixed,
      fixedCurrency: state.fixedCurrency,
      deductionMode: state.deductionMode,
      actualFeeHkd: latestResult.actualFeeHkd,
      gbpQuantity: latestResult.gbpQuantity,
      precision: latestResult.precision,
      effectiveRate: latestResult.effectiveRate,
    });
    el.scenarioLabelInput.value = '';
    renderScenarios();
  });

  el.scenariosTbody.addEventListener('click', (e) => {
    const removeBtn = e.target.closest('[data-remove-id]');
    if (removeBtn) {
      const id = Number(removeBtn.dataset.removeId);
      state.scenarios = state.scenarios.filter((s) => s.id !== id);
      if (state.baselineScenarioId === id) {
        state.baselineScenarioId = null;
      }
      renderScenarios();
      return;
    }
    const row = e.target.closest('tr[data-scenario-id]');
    if (!row || state.scenarios.length < 2) return;
    const id = Number(row.dataset.scenarioId);
    if (!Number.isFinite(id)) return;
    state.baselineScenarioId = id;
    renderScenarios();
  });

  el.clearScenariosBtn.addEventListener('click', () => {
    state.scenarios = [];
    state.baselineScenarioId = null;
    renderScenarios();
  });

  el.resetBtn.addEventListener('click', () => {
    state.hkdBudget = 200000;
    state.targetRate = 9.85;
    state.feeMode = 'ibkr';
    state.ibkrBps = 0.2;
    state.ibkrMinUsd = 2.0;
    state.usdHkdRate = 7.78;
    state.autoFxPercent = 0.03;
    state.feePercent = 0.1;
    state.feeMinHkd = 0;
    state.feeFixed = 0;
    state.fixedCurrency = 'HKD';
    state.deductionMode = 'included';
    state.precision = 0;

    el.hkdInput.value = '200,000';
    el.rateInput.value = '9.8500';
    el.ibkrBpsInput.value = '0.20';
    el.ibkrMinUsdInput.value = '2.00';
    el.usdHkdInput.value = '7.78';
    el.autoFxInput.value = '0.03';
    el.feePercentInput.value = '0.10';
    el.feeMinInput.value = '0';
    el.feeFixedInput.value = '0';

    el.feeModeGroup.querySelectorAll('.seg-btn').forEach((b) => {
      const active = b.dataset.feeMode === 'ibkr';
      b.classList.toggle('is-active', active);
      b.setAttribute('aria-checked', String(active));
    });
    el.fixedCurrencyToggle.querySelectorAll('.curr-btn').forEach((b) => {
      b.classList.toggle('is-active', b.dataset.fixedCurrency === 'HKD');
    });
    el.deductionGroup.querySelectorAll('.pill-btn').forEach((b) => {
      const active = b.dataset.deduction === 'included';
      b.classList.toggle('is-active', active);
      b.setAttribute('aria-checked', String(active));
    });
    el.precisionGroup.querySelectorAll('.seg-btn').forEach((b) => {
      const active = b.dataset.precision === '0';
      b.classList.toggle('is-active', active);
      b.setAttribute('aria-checked', String(active));
    });

    render();
  });

  // Initial render
  applyTheme(state.theme);
  applyStaticTranslations();
  render();
  renderScenarios();
})();
