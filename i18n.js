(function () {
  'use strict';

  const DEFAULT_LANG = 'zh-HK';

  const MESSAGES = {
    'zh-HK': {
      htmlLang: 'zh-HK',
      pageTitle: 'IBKR GBP.HKD 買入數量及佣金計算機 — Interactive Brokers 換匯估算',
      metaDescription: '專為 Interactive Brokers (IBKR) 設計嘅 GBP.HKD 換匯計算機，按可用港幣、Limit Price 限價及 IBKR 0.20 bps（最低 US$2）佣金計算可買入英鎊 Quantity。',
      resetBtn: '重設',
      resetTitle: '重設為 IBKR 預設數值',
      langGroupAria: '選擇語言',
      themeGroupAria: '切換外觀主題',
      themeLight: '淺色',
      themeDark: '深色',
      appTitle: 'IBKR 買入英鎊計算機',
      appSubtitle: '對應 Interactive Brokers (IBKR) GBP.HKD 落單規則，輸入可用 HKD 現金、Limit Price 限價及佣金方案，即時計出可買入 Quantity、預計佣金同 IDEALPRO 路由狀態。',

      chartSectionAria: 'GBP.HKD 即時走勢圖',
      chartTitle: 'GBP.HKD 即時走勢',
      chartSubtitle: '即時參考匯率 · HKT (UTC+8)',
      chartModeAria: '切換圖表模式',
      chartModeOverview: '走勢圖',
      chartModeAdvanced: '專業 K 線',
      chartCollapse: '收起',
      chartExpand: '展開圖表',
      chartFallbackLink: '於 TradingView 開啟 GBP.HKD 即時圖表',

      inputPanelAria: 'IBKR 落單參數設定',
      hkdLabel: '可用港幣資金 (Settled HKD Cash)',
      hkdHint: '帳戶 HKD 現金餘額',
      hkdPlaceholder: '例如 200,000',
      clearHkdAria: '清除港幣資金',
      clearHkdTitle: '清除',
      hkdPresetsAria: '快速選擇港幣資金',
      preset50k: '5 萬',
      preset100k: '10 萬',
      preset200k: '20 萬',
      preset500k: '50 萬',
      preset1m: '100 萬',

      rateLabel: '限價 Limit Price (GBP.HKD)',
      rateHint: 'BUY LMT 目標買入價',
      ratePlaceholder: '例如 9.8500',
      rateNudgeAria: '微調限價 Limit Price',

      feeTypeLabel: 'IBKR 佣金模式 (Commission)',
      feeTypeHint: 'Spot FX 階梯式收費 / 自動換匯',
      feeModeIbkr: 'IBKR 手動 (Tiered)',
      feeModeAuto: 'IBKR 自動換匯',
      feeModeCustom: '自訂佣金',
      feeModeNone: '免佣 (0)',

      ibkrTierLabel: 'IBKR Spot FX 階梯 (bps)',
      ibkrBpsLabel: '佣金費率 (bps)',
      ibkrMinUsdLabel: '最低佣金 (USD / 單)',
      usdHkdLabel: 'USD.HKD 換算參考價',
      autoFxLabel: '自動換匯點差 (Auto FX Markup %)',
      autoFxHint: 'Cash 帳戶買股自動換匯約 0.03%（3 bps），免收 US$2 最低佣金',

      customPercentLabel: '自訂費率 (%)',
      customMinHkdLabel: '最低收費 (HKD)',
      customFixedLabel: '固定手續費 (選填)',
      fixedCurrencyAria: '固定手續費幣種',

      deductionLabel: '佣金扣除方式 (Cash Handling)',
      deductionIncludedTitle: '由可用 HKD 內扣',
      deductionIncludedDesc: '適合 Cash 帳戶，避免負餘額',
      deductionExtraTitle: '佣金另計（外加）',
      deductionExtraDesc: '全數 HKD 成交，佣金另外扣取',

      precisionLabel: '落單數量單位 (Order Quantity)',
      precisionHint: 'IBKR 外匯預設整數 GBP',
      precision0: '整數 GBP (£1)',
      precision2: '小數 2 位 (£0.01)',
      precision4: '小數 4 位 (£0.0001)',

      resultSectionAria: 'IBKR 落單試算結果',
      ticketAction: 'BUY',
      ticketOrderType: 'LMT',
      ticketSettlement: 'T+2 結算',
      resultEyebrow: '可落單英鎊數量 (Order Quantity)',
      copyTitle: '複製落單數量到 IBKR',
      copyBtn: '複製 Quantity',
      copiedBtn: '已複製',
      invalidCaption: '請調整上方參數以計算落單數量',

      venueIdealPro: 'IDEALPRO 標準單 (≥ £20,000)',
      venueOddLot: 'Odd Lot 碎股單 (< £20,000)',
      venueAutoFx: 'Auto FX 自動換匯',
      oddLotNotice: '提示：IBKR 的 GBP.HKD IDEALPRO 標準門檻為 20,000 GBP，低於此數量會以 Odd Lot 碎股執行（點差通常闊約 1–2 bps，限價單不會顯示於銀行間掛盤）。',

      metricEffectiveRate: '含佣實際匯率 (All-in)',
      metricFee: '預計 IBKR 佣金',
      metricPrincipal: '成交金額 (Trade Value)',
      metricOutlayIncluded: '總港幣扣數 (Total Outlay)',
      metricOutlayExtra: '總港幣支出（含外加佣金）',

      breakdownTitle: '資金分配 (Trade Value vs Commission)',
      breakdownBarAria: '成交金額與佣金比例',
      scenarioPlaceholder: '方案備註（例：IBKR 限價 9.85、Auto FX、銀行）',
      scenarioInputAria: '方案備註',
      pinScenarioBtn: '加入對比',
      formulaLabel: 'IBKR 計算規則：',

      sensitivityAria: '相鄰 Limit Price 速覽',
      sensitivityTitle: '相鄰限價 (Limit Price) 速覽',
      sensitivityDesc: '比較限價上下每 0.05 / 0.10 嘅可買入 GBP Quantity、佣金及含佣匯率。撳任何一行可直接套用該 Limit Price。',
      colTargetRate: 'Limit Price (GBP.HKD)',
      colRateDiff: '價差',
      colGbpQty: '落單 Quantity (GBP)',
      colQtyDiff: '與現價差距',
      colFeeHkd: '預計佣金 (HKD)',
      colEffectiveRate: '含佣實際匯率',
      sensitivityEmpty: '請先輸入有效港幣資金及限價',
      currentTargetBadge: '目前限價',

      scenariosAria: '方案對比清單',
      scenariosTitle: '方案對比清單',
      scenariosDesc: '可並排比較唔同 Limit Price、IBKR 手動換匯（US$2 最低佣金）與自動換匯（0.03%）或其他銀行報價。',
      clearAllBtn: '清空全部',
      scenariosEmpty: '未有對比方案。喺上面撳「加入對比」，即可比較唔同限價同佣金模式嘅實際到手英鎊。',
      colScenario: '方案',
      colGbpDiff: 'GBP 差價',
      colOutlay: '總支出 (HKD)',
      colRateShort: 'Limit Price',
      colFeeSetting: '佣金模式',
      colAction: '操作',
      bestRateBadge: '最抵匯率',
      baselineBadge: '基準',
      removeBtn: '移除',
      scenarioRowTitle: (label) => `撳此行將「${label}」設為 GBP 差價對比基準`,
      scenarioSpreadSummary: (bestName, worstName, gbpDiffStr, hkdEqStr) =>
        `最高（${bestName}）比最低（${worstName}）多拎 +£${gbpDiffStr}（約 HK$ ${hkdEqStr}）· 撳任何一行可切換差價基準`,
      scenarioSpreadZero: '各方案可買入 GBP 數量相同（差價 £0）',

      defaultScenarioName: (n) => `方案 ${n}`,
      heroCaption: (rateStr, feeMode, deductionMode) => {
        const modePhrase =
          feeMode === 'none'
            ? '免佣估算'
            : deductionMode === 'included'
              ? '佣金已由可用 HKD 內扣'
              : '佣金另外扣取';
        return `BUY GBP.HKD @ LMT ${rateStr} · ${modePhrase}`;
      },
      rateImpactHigher: (diffStr, bpsStr) => `比限價高 +${diffStr}（+${bpsStr} bps）`,
      rateImpactZero: '與限價一致（0 bps 額外成本）',
      feeSub: (usdStr, gbpStr, minApplied, minUsdStr) =>
        `約 US$${usdStr} / £${gbpStr}${minApplied ? ` · 已觸發最低 US$${minUsdStr}` : ''}`,
      feeSubNoUsd: (gbpStr, shareStr, minApplied) =>
        `約 £${gbpStr}（佔總額 ${shareStr}%${minApplied ? ' · 已觸發最低收費' : ''}）`,
      principalSub: (shareStr) => `佔總支出 ${shareStr}%`,
      remainderWithChange: (remStr) => `預計剩餘 HKD 現金：HK$ ${remStr}`,
      remainderExact: '已全數用盡可用 HKD',
      outlayBreakdown: (principalStr, feeStr) => `成交 HK$ ${principalStr} + 佣金 HK$ ${feeStr}`,
      breakdownRatio: (principalShareStr, feeShareStr) =>
        `成交金額 ${principalShareStr}% · 佣金 ${feeShareStr}%`,
      sensitivityRowTitle: (rateStr) => `撳此行套用 ${rateStr} 為 Limit Price`,
      removeScenarioAria: (label) => `移除 ${label}`,

      feeSummaryNone: '免佣 (0)',
      feeSummaryIbkr: (bpsStr, minUsdStr) => `IBKR ${bpsStr} bps (最低 US$${minUsdStr})`,
      feeSummaryAuto: (pctStr) => `IBKR Auto FX (${pctStr}%)`,
      feeSummaryCustom: (pctStr, minStr, fixedStr) => {
        const parts = [];
        if (fixedStr) parts.push(fixedStr);
        if (pctStr) parts.push(`${pctStr}%`);
        let text = parts.join(' + ') || '0';
        if (minStr) text += ` (最低 HK$${minStr})`;
        return text;
      },
      deductionTagIncluded: ' · 內扣',
      deductionTagExtra: ' · 另計',

      formulaNone: '免佣模式：Quantity = 可用 HKD ÷ Limit Price，按所選單位向下取整。',
      formulaIbkrMin: (minUsdStr, minHkdStr) =>
        `IBKR 手動換匯（已觸發單筆最低佣金 US$${minUsdStr} ≈ HK$${minHkdStr}）：淨成交 HKD = 可用 HKD − 最低佣金，再除以 Limit Price 向下取整。`,
      formulaIbkrBps: (bpsStr) =>
        `IBKR 手動換匯（${bpsStr} bps × Trade Value）：淨成交 HKD = 可用 HKD ÷ (1 + ${bpsStr} bps)，再除以 Limit Price 向下取整。`,
      formulaAuto: (pctStr) =>
        `IBKR 自動換匯（約 ${pctStr}% 匯率點差，免 US$2 最低佣金）：按有效匯率 Limit Price × (1 + ${pctStr}%) 折算可換入 GBP。`,
      formulaCustomIncluded:
        '自訂內扣模式：扣除固定費用及按 (1 + 費率%) 或最低收費折算淨買匯港幣，再除以 Limit Price 向下取整確保唔超預算。',
      formulaExtra:
        '佣金另計模式：全數可用 HKD 以 Limit Price 買入 GBP，IBKR 佣金另外計入「總港幣支出」及「含佣實際匯率」。',

      errInvalidBudget: () => '請輸入大於 0 的可用港幣資金。',
      errInvalidRate: () => '請輸入大於 0 的 GBP.HKD 限價（Limit Price）。',
      errFeeExceedsBudget: (amtStr) => `最低／固定佣金（HK$ ${amtStr}）已超過或等於可用港幣資金。`,
      errZeroQuantity: () => '扣除佣金及取整後可買入 GBP Quantity 為 0，請調高港幣資金或更改取整單位。',
    },

    en: {
      htmlLang: 'en',
      pageTitle: 'IBKR GBP.HKD Buy Calculator — Quantity, Limit Price & Commission',
      metaDescription: 'Interactive Brokers (IBKR) GBP.HKD spot FX calculator. Compute order quantity, 0.20 bps (USD 2 min) commission, all-in rate, and IDEALPRO vs Odd Lot routing.',
      resetBtn: 'Reset',
      resetTitle: 'Reset to IBKR defaults',
      langGroupAria: 'Select language',
      themeGroupAria: 'Toggle color theme',
      themeLight: 'Light',
      themeDark: 'Dark',
      appTitle: 'IBKR GBP.HKD Buy Calculator',
      appSubtitle: 'Built for Interactive Brokers (IBKR) GBP.HKD spot conversions. Enter Settled HKD Cash, Limit Price, and commission tier to calculate exact Order Quantity and all-in rate.',

      chartSectionAria: 'Real-time GBP.HKD chart',
      chartTitle: 'GBP.HKD Live Chart',
      chartSubtitle: 'Real-time reference feed · HKT (UTC+8)',
      chartModeAria: 'Switch chart view mode',
      chartModeOverview: 'Trend',
      chartModeAdvanced: 'Candles',
      chartCollapse: 'Hide',
      chartExpand: 'Show Chart',
      chartFallbackLink: 'Open live GBP.HKD chart on TradingView',

      inputPanelAria: 'IBKR order parameters',
      hkdLabel: 'Available HKD Cash (Settled)',
      hkdHint: 'HKD cash balance',
      hkdPlaceholder: 'e.g. 200,000',
      clearHkdAria: 'Clear HKD cash',
      clearHkdTitle: 'Clear',
      hkdPresetsAria: 'Quick HKD cash presets',
      preset50k: '50k',
      preset100k: '100k',
      preset200k: '200k',
      preset500k: '500k',
      preset1m: '1M',

      rateLabel: 'Limit Price (GBP.HKD)',
      rateHint: 'BUY LMT target price',
      ratePlaceholder: 'e.g. 9.8500',
      rateNudgeAria: 'Fine-tune Limit Price',

      feeTypeLabel: 'IBKR Commission Schedule',
      feeTypeHint: 'Spot FX Tiered / Auto FX',
      feeModeIbkr: 'IBKR Manual (Tiered)',
      feeModeAuto: 'IBKR Auto FX',
      feeModeCustom: 'Custom',
      feeModeNone: 'No Fee (0)',

      ibkrTierLabel: 'IBKR Spot FX Tier (bps)',
      ibkrBpsLabel: 'Commission Rate (bps)',
      ibkrMinUsdLabel: 'Min Commission (USD / Order)',
      usdHkdLabel: 'USD.HKD Ref. Rate',
      autoFxLabel: 'Auto FX Markup (%)',
      autoFxHint: 'Cash account auto-conversion adds ~0.03% (3 bps) with no separate USD 2 minimum.',

      customPercentLabel: 'Custom Rate (%)',
      customMinHkdLabel: 'Minimum Fee (HKD)',
      customFixedLabel: 'Fixed Fee (Optional)',
      fixedCurrencyAria: 'Fixed fee currency',

      deductionLabel: 'Commission Handling',
      deductionIncludedTitle: 'Deduct from HKD Cash',
      deductionIncludedDesc: 'Ideal for Cash accounts (avoids debit)',
      deductionExtraTitle: 'Charge Separately',
      deductionExtraDesc: 'Full HKD converts; commission billed extra',

      precisionLabel: 'Order Quantity Precision',
      precisionHint: 'IBKR FX orders default to whole GBP',
      precision0: 'Whole GBP (£1)',
      precision2: '2 Decimals (£0.01)',
      precision4: '4 Decimals (£0.0001)',

      resultSectionAria: 'IBKR order calculation result',
      ticketAction: 'BUY',
      ticketOrderType: 'LMT',
      ticketSettlement: 'T+2 Settle',
      resultEyebrow: 'Order Quantity (GBP)',
      copyTitle: 'Copy order quantity for IBKR',
      copyBtn: 'Copy Quantity',
      copiedBtn: 'Copied',
      invalidCaption: 'Adjust the inputs above to calculate order quantity',

      venueIdealPro: 'IDEALPRO Standard (≥ £20,000)',
      venueOddLot: 'Odd Lot (< £20,000)',
      venueAutoFx: 'Auto FX Conversion',
      oddLotNotice: 'Note: IBKR IDEALPRO minimum size for GBP.HKD is 20,000 GBP. Smaller orders route as Odd Lots (non-displayed limit orders, typically ~1–2 bps wider spread).',

      metricEffectiveRate: 'All-in Effective Rate',
      metricFee: 'Est. IBKR Commission',
      metricPrincipal: 'Trade Value (HKD)',
      metricOutlayIncluded: 'Total HKD Outlay',
      metricOutlayExtra: 'Total HKD Outlay (incl. Comm.)',

      breakdownTitle: 'Cost Breakdown (Trade Value vs Commission)',
      breakdownBarAria: 'Trade value and commission proportion',
      scenarioPlaceholder: 'Note (e.g. IBKR LMT 9.85, Auto FX, Bank)',
      scenarioInputAria: 'Scenario note',
      pinScenarioBtn: 'Add to Compare',
      formulaLabel: 'IBKR Calculation Rule: ',

      sensitivityAria: 'Nearby Limit Price ladder',
      sensitivityTitle: 'Nearby Limit Price Ladder',
      sensitivityDesc: 'See how ±0.05 / ±0.10 Limit Price shifts affect your GBP Order Quantity, commission, and all-in rate. Click any row to apply.',
      colTargetRate: 'Limit Price (GBP.HKD)',
      colRateDiff: 'Spread',
      colGbpQty: 'Order Quantity (GBP)',
      colQtyDiff: 'vs. Current',
      colFeeHkd: 'Est. Comm. (HKD)',
      colEffectiveRate: 'All-in Rate',
      sensitivityEmpty: 'Enter a valid HKD cash amount and Limit Price first',
      currentTargetBadge: 'Current LMT',

      scenariosAria: 'Scenario comparison list',
      scenariosTitle: 'Scenario Comparison',
      scenariosDesc: 'Compare different Limit Prices, IBKR Manual Spot FX (USD 2 min), Auto FX (0.03%), or bank quotes side by side.',
      clearAllBtn: 'Clear All',
      scenariosEmpty: 'No scenarios pinned yet. Click "Add to Compare" above to compare different Limit Prices and commission modes.',
      colScenario: 'Scenario',
      colGbpDiff: 'GBP Diff',
      colOutlay: 'Total Outlay (HKD)',
      colRateShort: 'Limit Price',
      colFeeSetting: 'Commission Mode',
      colAction: 'Action',
      bestRateBadge: 'Best Rate',
      baselineBadge: 'Baseline',
      removeBtn: 'Remove',
      scenarioRowTitle: (label) => `Click to set "${label}" as GBP diff baseline`,
      scenarioSpreadSummary: (bestName, worstName, gbpDiffStr, hkdEqStr) =>
        `Highest (${bestName}) beats lowest (${worstName}) by +£${gbpDiffStr} (≈ HK$ ${hkdEqStr}) · Click any row to switch baseline`,
      scenarioSpreadZero: 'All scenarios yield the same GBP quantity (£0 difference)',

      defaultScenarioName: (n) => `Scenario ${n}`,
      heroCaption: (rateStr, feeMode, deductionMode) => {
        const modePhrase =
          feeMode === 'none'
            ? 'zero-commission estimate'
            : deductionMode === 'included'
              ? 'commission deducted from HKD cash'
              : 'commission charged separately';
        return `BUY GBP.HKD @ LMT ${rateStr} · ${modePhrase}`;
      },
      rateImpactHigher: (diffStr, bpsStr) => `+${diffStr} above LMT (+${bpsStr} bps)`,
      rateImpactZero: 'Matches Limit Price (0 bps impact)',
      feeSub: (usdStr, gbpStr, minApplied, minUsdStr) =>
        `≈ US$${usdStr} / £${gbpStr}${minApplied ? ` · US$${minUsdStr} min applied` : ''}`,
      feeSubNoUsd: (gbpStr, shareStr, minApplied) =>
        `≈ £${gbpStr} (${shareStr}% of total${minApplied ? ' · min fee applied' : ''})`,
      principalSub: (shareStr) => `${shareStr}% of total outlay`,
      remainderWithChange: (remStr) => `Est. Remaining HKD Cash: HK$ ${remStr}`,
      remainderExact: 'Full HKD cash utilised',
      outlayBreakdown: (principalStr, feeStr) => `Trade HK$ ${principalStr} + Comm. HK$ ${feeStr}`,
      breakdownRatio: (principalShareStr, feeShareStr) =>
        `Trade Value ${principalShareStr}% · Commission ${feeShareStr}%`,
      sensitivityRowTitle: (rateStr) => `Click to apply ${rateStr} as Limit Price`,
      removeScenarioAria: (label) => `Remove ${label}`,

      feeSummaryNone: 'No Fee (0)',
      feeSummaryIbkr: (bpsStr, minUsdStr) => `IBKR ${bpsStr} bps (min US$${minUsdStr})`,
      feeSummaryAuto: (pctStr) => `IBKR Auto FX (${pctStr}%)`,
      feeSummaryCustom: (pctStr, minStr, fixedStr) => {
        const parts = [];
        if (fixedStr) parts.push(fixedStr);
        if (pctStr) parts.push(`${pctStr}%`);
        let text = parts.join(' + ') || '0';
        if (minStr) text += ` (min HK$${minStr})`;
        return text;
      },
      deductionTagIncluded: ' · Deducted',
      deductionTagExtra: ' · Extra',

      formulaNone: 'Zero-commission mode: Quantity = Available HKD ÷ Limit Price, floored to selected unit.',
      formulaIbkrMin: (minUsdStr, minHkdStr) =>
        `IBKR Manual FX (min commission US$${minUsdStr} ≈ HK$${minHkdStr} applied): Net HKD = Available HKD − Min Commission, divided by Limit Price and floored.`,
      formulaIbkrBps: (bpsStr) =>
        `IBKR Manual FX (${bpsStr} bps × Trade Value): Net HKD = Available HKD ÷ (1 + ${bpsStr} bps), divided by Limit Price and floored.`,
      formulaAuto: (pctStr) =>
        `IBKR Auto FX (~${pctStr}% rate markup, no USD 2 minimum): Calculated at effective rate Limit Price × (1 + ${pctStr}%).`,
      formulaCustomIncluded:
        'Custom cash-inclusive mode: Deducts fixed fee and percentage/minimum fee from HKD cash, then divides by Limit Price and floors.',
      formulaExtra:
        'Separate commission mode: Full HKD cash converts to GBP at Limit Price; IBKR commission is added to Total HKD Outlay and All-in Rate.',

      errInvalidBudget: () => 'Please enter Available HKD Cash greater than 0.',
      errInvalidRate: () => 'Please enter a GBP.HKD Limit Price greater than 0.',
      errFeeExceedsBudget: (amtStr) => `Minimum or fixed commission (HK$ ${amtStr}) equals or exceeds your HKD cash.`,
      errZeroQuantity: () => 'Order Quantity rounds down to 0 GBP after commission. Increase HKD cash or change quantity precision.',
    },
  };

  function getPack(lang) {
    return MESSAGES[lang] || MESSAGES[DEFAULT_LANG];
  }

  const I18N = {
    DEFAULT_LANG,
    SUPPORTED_LANGS: Object.keys(MESSAGES),
    MESSAGES,
    getPack,
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = I18N;
  } else {
    window.I18N = I18N;
  }
})();
