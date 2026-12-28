import type { ABCCriterion, ABCProduct, ABCRow, ABCThresholds } from '../types';

export function computeABCAnalysis(
  products: ABCProduct[],
  thresholds: ABCThresholds,
  criterion: ABCCriterion = 'value'
): {
  rows: ABCRow[];
  totalSalesValue: number;
  totalQuantity: number;
  totalProfit: number | null;
  hasProfitData: boolean;
  summary: {
    A: { count: number; valueShare: number; itemShare: number; totalValue: number };
    B: { count: number; valueShare: number; itemShare: number; totalValue: number };
    C: { count: number; valueShare: number; itemShare: number; totalValue: number };
  };
} {
  const hasProfitData =
    products.length > 0 &&
    products.some((p) => typeof p.unitCost === 'number' && !Number.isNaN(p.unitCost));

  const effectiveCriterion: ABCCriterion =
    criterion === 'profit' && !hasProfitData ? 'value' : criterion;

  const enriched = products.map((p) => {
    const qty = Math.max(0, Number(p.quantitySold) || 0);
    const price = Math.max(0, Number(p.unitPrice) || 0);
    const salesValue = qty * price;
    const profitValue =
      typeof p.unitCost === 'number' && !Number.isNaN(p.unitCost)
        ? qty * (price - p.unitCost)
        : null;

    let metricValue = salesValue;
    if (effectiveCriterion === 'quantity') {
      metricValue = qty;
    } else if (effectiveCriterion === 'profit') {
      metricValue = Math.max(0, profitValue ?? 0);
    }

    return {
      ...p,
      quantitySold: qty,
      unitPrice: price,
      salesValue,
      profitValue,
      metricValue,
    };
  });

  enriched.sort((a, b) => b.metricValue - a.metricValue);

  const totalMetric = enriched.reduce((sum, item) => sum + item.metricValue, 0);
  const totalSalesValue = enriched.reduce((sum, item) => sum + item.salesValue, 0);
  const totalQuantity = enriched.reduce((sum, item) => sum + item.quantitySold, 0);
  const totalProfit = hasProfitData
    ? enriched.reduce((sum, item) => sum + (item.profitValue ?? 0), 0)
    : null;

  let running = 0;
  const rows: ABCRow[] = enriched.map((item, idx) => {
    const sharePercent = totalMetric > 0 ? (item.metricValue / totalMetric) * 100 : 0;
    const prevCumulative = running;
    running = Math.min(100, running + sharePercent);

    let classification: 'A' | 'B' | 'C' = 'C';
    if (totalMetric <= 0) {
      classification = 'C';
    } else if (idx === 0 || prevCumulative < thresholds.aMaxPercent) {
      // If first item exceeds A threshold, it still defines Category A
      classification = 'A';
    } else if (prevCumulative < thresholds.bMaxPercent) {
      classification = 'B';
    } else {
      classification = 'C';
    }

    return {
      ...item,
      sharePercent,
      cumulativePercent: running,
      classification,
      rank: idx + 1,
    };
  });

  const makeBucket = (cls: 'A' | 'B' | 'C') => {
    const bucket = rows.filter((r) => r.classification === cls);
    const totalValue = bucket.reduce((sum, r) => sum + r.metricValue, 0);
    return {
      count: bucket.length,
      totalValue,
      valueShare: totalMetric > 0 ? (totalValue / totalMetric) * 100 : 0,
      itemShare: rows.length > 0 ? (bucket.length / rows.length) * 100 : 0,
    };
  };

  return {
    rows,
    totalSalesValue,
    totalQuantity,
    totalProfit,
    hasProfitData,
    summary: {
      A: makeBucket('A'),
      B: makeBucket('B'),
      C: makeBucket('C'),
    },
  };
}

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatNumber(value: number, decimals = 0): string {
  return new Intl.NumberFormat('es-CO', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value);
}
