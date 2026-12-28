import {
  BarChart3,
  Download,
  FileSpreadsheet,
  Plus,
  Trash2,
  Upload,
} from 'lucide-react';
import { useMemo, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  Bar,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { computeABCAnalysis, formatCurrency, formatNumber } from '../lib/abc';
import {
  downloadABCTemplate,
  exportABCToSpreadsheet,
  parseABCSpreadsheet,
} from '../lib/storage';
import type { ABCCriterion, ABCProduct, ABCThresholds } from '../types';
import { ConfirmModal } from './ConfirmModal';

interface ABCParetoModuleProps {
  products: ABCProduct[];
  thresholds: ABCThresholds;
  onChangeProducts: (products: ABCProduct[]) => void;
  onChangeThresholds: (thresholds: ABCThresholds) => void;
}

const CLASS_COLORS: Record<'A' | 'B' | 'C', string> = {
  A: '#b87c82', // rosa palo intenso
  B: '#c5a066', // dorado suave
  C: '#d8c8b8', // beige marrón claro
};

export function ABCParetoModule({
  products,
  thresholds,
  onChangeProducts,
  onChangeThresholds,
}: ABCParetoModuleProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [criterion, setCriterion] = useState<ABCCriterion>('value');
  const [importMessage, setImportMessage] = useState<{ type: 'ok' | 'error'; text: string } | null>(
    null
  );
  const [showAddRow, setShowAddRow] = useState(false);
  const [clearOpen, setClearOpen] = useState(false);

  // Manual row form state
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [category, setCategory] = useState('');
  const [quantitySold, setQuantitySold] = useState('');
  const [unitPrice, setUnitPrice] = useState('');
  const [unitCost, setUnitCost] = useState('');
  const [period, setPeriod] = useState('');

  const analysis = useMemo(
    () => computeABCAnalysis(products, thresholds, criterion),
    [products, thresholds, criterion]
  );

  const handleFileImport = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportMessage(null);
    try {
      const parsed = await parseABCSpreadsheet(file);
      if (parsed.length === 0) {
        setImportMessage({
          type: 'error',
          text: 'No se encontraron filas válidas. Verifica que el archivo incluya columnas de nombre, cantidad vendida y precio unitario.',
        });
      } else {
        onChangeProducts([...products, ...parsed]);
        setImportMessage({
          type: 'ok',
          text: `Se importaron ${parsed.length} referencias desde "${file.name}".`,
        });
      }
    } catch {
      setImportMessage({
        type: 'error',
        text: 'No fue posible leer el archivo. Usa un formato Excel (.xlsx) o CSV válido.',
      });
    } finally {
      e.target.value = '';
    }
  };

  const handleAddProduct = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const qty = Number(quantitySold) || 0;
    const price = Number(unitPrice) || 0;
    const cost = unitCost.trim() !== '' ? Number(unitCost) : undefined;
    const newItem: ABCProduct = {
      id: `abc-${Date.now()}`,
      code: code.trim() || `REF-${products.length + 1}`,
      name: name.trim(),
      category: category.trim() || 'Sin categoría',
      quantitySold: qty,
      unitPrice: price,
      unitCost: Number.isFinite(cost as number) ? cost : undefined,
      period: period.trim() || 'Sin periodo',
    };
    onChangeProducts([...products, newItem]);
    setCode('');
    setName('');
    setCategory('');
    setQuantitySold('');
    setUnitPrice('');
    setUnitCost('');
    setPeriod('');
    setShowAddRow(false);
  };

  const chartData = analysis.rows.slice(0, 25).map((r) => ({
    label: r.code.length > 10 ? `${r.code.slice(0, 10)}…` : r.code,
    fullName: `${r.code} — ${r.name}`,
    metricValue: r.metricValue,
    cumulativePercent: Number(r.cumulativePercent.toFixed(2)),
    classification: r.classification,
    sharePercent: Number(r.sharePercent.toFixed(2)),
  }));

  return (
    <div className="space-y-6">
      <div className="flex flex-col xl:flex-row xl:items-end justify-between gap-4">
        <div>
          <h2 className="text-3xl font-semibold text-[#342923]">Metodología ABC y Pareto</h2>
          <p className="mt-1 text-sm text-[#6b5b51] max-w-2xl">
            Clasificación cuantitativa basada principalmente en el{' '}
            <strong className="font-medium text-[#342923]">valor económico de las ventas</strong>{' '}
            (Cantidad vendida × Precio unitario), ordenada de mayor a menor participación
            acumulada.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <input
            ref={fileInputRef}
            type="file"
            accept=".xlsx,.xls,.csv"
            onChange={handleFileImport}
            className="sr-only"
          />
          <button
            type="button"
            onClick={() => void downloadABCTemplate('xlsx')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#57483f] bg-white border border-[#d8c8b8] rounded-xl hover:bg-[#f8f3ee] whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            Plantilla Excel
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#b87c82] hover:bg-[#9f6369] rounded-xl whitespace-nowrap shrink-0"
          >
            <Upload className="w-3.5 h-3.5" aria-hidden="true" />
            Importar Excel / CSV
          </button>
          <button
            type="button"
            onClick={() => setShowAddRow((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#342923] bg-[#f8f3ee] border border-[#d8c8b8] rounded-xl hover:bg-[#f2ebe3] whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            Agregar referencia
          </button>
        </div>
      </div>

      {importMessage && (
        <div
          className={`px-4 py-3 rounded-xl border text-sm ${
            importMessage.type === 'ok'
              ? 'bg-[#faf5ec] border-[#d5be95] text-[#342923]'
              : 'bg-[#faf3f3] border-[#e5c6c9] text-[#9f6369]'
          }`}
        >
          {importMessage.text}
        </div>
      )}

      {/* Configurable Criteria & Thresholds */}
      <div className="bg-white border border-[#e7ddd2] rounded-2xl p-5 sm:p-6 grid lg:grid-cols-12 gap-6 items-center">
        <div className="lg:col-span-5">
          <p className="text-xs font-medium text-[#6b5b51] mb-2">Criterio de clasificación</p>
          <div className="flex flex-wrap gap-1 p-1 bg-[#f2ebe3] rounded-xl w-fit">
            {(
              [
                ['value', 'Valor económico'],
                ['quantity', 'Unidades'],
                ['profit', 'Rentabilidad'],
              ] as const
            ).map(([key, label]) => {
              const disabled = key === 'profit' && !analysis.hasProfitData;
              return (
                <button
                  key={key}
                  type="button"
                  disabled={disabled}
                  title={
                    disabled
                      ? 'Incluye el costo unitario en tus referencias para habilitar rentabilidad'
                      : undefined
                  }
                  onClick={() => setCriterion(key)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 disabled:opacity-45 disabled:cursor-not-allowed ${
                    criterion === key
                      ? 'bg-white text-[#342923] shadow-sm'
                      : 'text-[#6b5b51] hover:text-[#342923]'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-7 flex flex-wrap items-center gap-x-6 gap-y-3 text-xs text-[#57483f]">
          <label className="inline-flex items-center gap-2">
            <span className="inline-block w-2.5 h-2.5 rounded-sm bg-[#b87c82]" aria-hidden="true" />
            <span>Categoría A hasta</span>
            <input
              type="number"
              min={10}
              max={95}
              value={thresholds.aMaxPercent}
              onChange={(e) => {
                const val = Math.min(95, Math.max(10, Number(e.target.value) || 80));
                onChangeThresholds({
                  aMaxPercent: val,
                  bMaxPercent: Math.max(val + 1, thresholds.bMaxPercent),
                });
              }}
              className="w-16 px-2 py-1 bg-[#fcf9f6] border border-[#d8c8b8] rounded-lg tabular-nums text-[#342923]"
            />
            <span>%</span>
          </label>
          <label className="inline-flex items-center gap-2">
            <span className="inline-block w-2.5 h-2.5 rounded-sm bg-[#c5a066]" aria-hidden="true" />
            <span>Categoría B hasta</span>
            <input
              type="number"
              min={thresholds.aMaxPercent + 1}
              max={99}
              value={thresholds.bMaxPercent}
              onChange={(e) => {
                const val = Math.min(
                  99,
                  Math.max(thresholds.aMaxPercent + 1, Number(e.target.value) || 95)
                );
                onChangeThresholds({ ...thresholds, bMaxPercent: val });
              }}
              className="w-16 px-2 py-1 bg-[#fcf9f6] border border-[#d8c8b8] rounded-lg tabular-nums text-[#342923]"
            />
            <span>%</span>
          </label>
          <span className="inline-flex items-center gap-2">
            <span className="inline-block w-2.5 h-2.5 rounded-sm bg-[#d8c8b8]" aria-hidden="true" />
            Categoría C: resto hasta 100%
          </span>
        </div>
      </div>

      {/* Add row inline form */}
      {showAddRow && (
        <form
          onSubmit={handleAddProduct}
          className="bg-[#f8f3ee] border border-[#d8c8b8] rounded-2xl p-5 sm:p-6 space-y-4 animate-soft-in"
        >
          <h3 className="text-xl font-semibold text-[#342923]">Agregar referencia de venta</h3>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            <input
              type="text"
              placeholder="Código / referencia"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              className="px-3.5 py-2 text-sm bg-white border border-[#d8c8b8] rounded-xl"
            />
            <input
              type="text"
              required
              placeholder="Nombre del producto *"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="px-3.5 py-2 text-sm bg-white border border-[#d8c8b8] rounded-xl"
            />
            <input
              type="text"
              placeholder="Categoría"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="px-3.5 py-2 text-sm bg-white border border-[#d8c8b8] rounded-xl"
            />
            <input
              type="text"
              placeholder="Periodo (ej. Marzo 2026)"
              value={period}
              onChange={(e) => setPeriod(e.target.value)}
              className="px-3.5 py-2 text-sm bg-white border border-[#d8c8b8] rounded-xl"
            />
            <input
              type="number"
              min={0}
              required
              placeholder="Cantidad vendida *"
              value={quantitySold}
              onChange={(e) => setQuantitySold(e.target.value)}
              className="px-3.5 py-2 text-sm bg-white border border-[#d8c8b8] rounded-xl tabular-nums"
            />
            <input
              type="number"
              min={0}
              step="any"
              required
              placeholder="Precio unitario *"
              value={unitPrice}
              onChange={(e) => setUnitPrice(e.target.value)}
              className="px-3.5 py-2 text-sm bg-white border border-[#d8c8b8] rounded-xl tabular-nums"
            />
            <input
              type="number"
              min={0}
              step="any"
              placeholder="Costo unitario (opcional)"
              value={unitCost}
              onChange={(e) => setUnitCost(e.target.value)}
              className="px-3.5 py-2 text-sm bg-white border border-[#d8c8b8] rounded-xl tabular-nums"
            />
            <div className="flex items-center gap-2">
              <button
                type="submit"
                className="flex-1 px-4 py-2 text-sm font-medium text-white bg-[#b87c82] hover:bg-[#9f6369] rounded-xl"
              >
                Guardar
              </button>
              <button
                type="button"
                onClick={() => setShowAddRow(false)}
                className="px-3 py-2 text-sm text-[#57483f] bg-white border border-[#d8c8b8] rounded-xl"
              >
                Cancelar
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Honest Empty State */}
      {products.length === 0 ? (
        <div className="bg-white border border-[#e7ddd2] rounded-2xl p-12 text-center">
          <BarChart3 className="w-9 h-9 mx-auto text-[#c99297] stroke-[1.5]" aria-hidden="true" />
          <h3 className="mt-4 text-2xl font-semibold text-[#342923]">
            Sin registros de ventas cargados
          </h3>
          <p className="mt-2 text-sm text-[#6b5b51] max-w-lg mx-auto leading-relaxed">
            Para evitar confundir opiniones o datos ficticios con un estudio ABC real, este espacio
            inicia vacío. Importa un archivo Excel o CSV con las columnas requeridas (Código,
            Nombre, Categoría, Cantidad vendida, Precio unitario, Costo unitario opcional y
            Periodo) o agrega referencias manualmente.
          </p>
        </div>
      ) : (
        <>
          {/* Summary Strip */}
          <div className="grid sm:grid-cols-3 gap-4">
            {(['A', 'B', 'C'] as const).map((cls) => {
              const bucket = analysis.summary[cls];
              const label =
                cls === 'A'
                  ? 'Mayor impacto económico'
                  : cls === 'B'
                  ? 'Importancia intermedia'
                  : 'Menor participación';
              return (
                <div
                  key={cls}
                  className="bg-white border border-[#e7ddd2] rounded-2xl p-5 flex items-baseline justify-between gap-4"
                >
                  <div>
                    <p className="text-xs font-medium text-[#6b5b51]">
                      Categoría {cls} · {label}
                    </p>
                    <p className="mt-2 font-mono text-2xl font-medium text-[#342923] tabular-nums">
                      {bucket.valueShare.toFixed(1)}%
                    </p>
                    <p className="mt-1 text-xs text-[#6b5b51] tabular-nums">
                      {bucket.count} referencias ({bucket.itemShare.toFixed(1)}%)
                    </p>
                  </div>
                  <span
                    className="w-3 h-10 rounded-full shrink-0"
                    style={{ backgroundColor: CLASS_COLORS[cls] }}
                    aria-hidden="true"
                  />
                </div>
              );
            })}
          </div>

          {/* Pareto Chart */}
          <div className="bg-white border border-[#e7ddd2] rounded-2xl p-6">
            <div className="flex flex-wrap items-baseline justify-between gap-2 mb-5">
              <div>
                <h3 className="text-2xl font-semibold text-[#342923]">Diagrama de Pareto</h3>
                <p className="text-xs text-[#6b5b51] tabular-nums">
                  {criterion === 'value'
                    ? `Valor total de ventas: ${formatCurrency(analysis.totalSalesValue)}`
                    : criterion === 'quantity'
                    ? `Unidades totales vendidas: ${formatNumber(analysis.totalQuantity)}`
                    : `Utilidad bruta total: ${formatCurrency(analysis.totalProfit ?? 0)}`}
                  {analysis.rows.length > 25 ? ' · Mostrando las 25 referencias principales' : ''}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => void exportABCToSpreadsheet(analysis.rows, 'xlsx')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#342923] bg-[#f8f3ee] border border-[#e7ddd2] rounded-lg hover:bg-[#f2ebe3]"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5 text-[#96723e]" aria-hidden="true" />
                  Excel
                </button>
                <button
                  type="button"
                  onClick={() => void exportABCToSpreadsheet(analysis.rows, 'csv')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#342923] bg-[#f8f3ee] border border-[#e7ddd2] rounded-lg hover:bg-[#f2ebe3]"
                >
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  CSV
                </button>
                <button
                  type="button"
                  onClick={() => setClearOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#9f6369] bg-[#faf3f3] border border-[#e5c6c9] rounded-lg hover:bg-[#f3e4e5]"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  Limpiar
                </button>
              </div>
            </div>

            <div className="h-[340px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={chartData} margin={{ top: 10, right: 16, left: 6, bottom: 24 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f2ebe3" vertical={false} />
                  <XAxis
                    dataKey="label"
                    tick={{ fontSize: 11, fill: '#6b5b51' }}
                    angle={-25}
                    textAnchor="end"
                    height={52}
                  />
                  <YAxis
                    yAxisId="left"
                    tick={{ fontSize: 11, fill: '#6b5b51' }}
                    tickFormatter={(v) =>
                      criterion === 'quantity'
                        ? String(v)
                        : v >= 1000000
                        ? `${(v / 1000000).toFixed(1)}M`
                        : v >= 1000
                        ? `${Math.round(v / 1000)}k`
                        : String(v)
                    }
                  />
                  <YAxis
                    yAxisId="right"
                    orientation="right"
                    domain={[0, 100]}
                    tick={{ fontSize: 11, fill: '#6b5b51' }}
                    tickFormatter={(v) => `${v}%`}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#ffffff',
                      borderColor: '#e7ddd2',
                      borderRadius: '12px',
                      fontSize: '12px',
                    }}
                    formatter={(value: unknown, name: unknown) => {
                      if (name === 'cumulativePercent') {
                        return [`${Number(value).toFixed(2)}%`, 'Acumulado'];
                      }
                      return [
                        criterion === 'quantity'
                          ? `${formatNumber(Number(value))} und`
                          : formatCurrency(Number(value)),
                        criterion === 'profit' ? 'Utilidad bruta' : 'Valor de ventas',
                      ];
                    }}
                    labelFormatter={(_, payload) =>
                      payload?.[0]?.payload?.fullName || ''
                    }
                  />
                  <ReferenceLine
                    yAxisId="right"
                    y={thresholds.aMaxPercent}
                    stroke="#b87c82"
                    strokeDasharray="4 4"
                  />
                  <ReferenceLine
                    yAxisId="right"
                    y={thresholds.bMaxPercent}
                    stroke="#c5a066"
                    strokeDasharray="4 4"
                  />
                  <Bar yAxisId="left" dataKey="metricValue" radius={[6, 6, 0, 0]} maxBarSize={44}>
                    {chartData.map((entry) => (
                      <Cell
                        key={entry.fullName}
                        fill={CLASS_COLORS[entry.classification]}
                      />
                    ))}
                  </Bar>
                  <Line
                    yAxisId="right"
                    type="monotone"
                    dataKey="cumulativePercent"
                    stroke="#342923"
                    strokeWidth={2}
                    dot={{ r: 3, fill: '#342923' }}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Table */}
          <div className="bg-white border border-[#e7ddd2] rounded-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-[#f8f3ee] border-b border-[#e7ddd2] text-xs font-medium text-[#57483f]">
                  <tr>
                    <th className="px-4 py-3">#</th>
                    <th className="px-4 py-3">Código</th>
                    <th className="px-4 py-3">Producto</th>
                    <th className="px-4 py-3">Categoría</th>
                    <th className="px-4 py-3 text-right">Cant.</th>
                    <th className="px-4 py-3 text-right">Precio</th>
                    <th className="px-4 py-3 text-right">Valor ventas</th>
                    <th className="px-4 py-3 text-right">% Part.</th>
                    <th className="px-4 py-3 text-right">% Acum.</th>
                    <th className="px-4 py-3 text-center">Clase</th>
                    <th className="px-4 py-3 text-right"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#f2ebe3]">
                  {analysis.rows.map((row) => (
                    <tr key={row.id} className="hover:bg-[#fcf9f6]">
                      <td className="px-4 py-3 font-mono text-xs text-[#6b5b51] tabular-nums">
                        {row.rank}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-[#342923] whitespace-nowrap">
                        {row.code}
                      </td>
                      <td className="px-4 py-3 font-medium text-[#342923]">{row.name}</td>
                      <td className="px-4 py-3 text-xs text-[#6b5b51]">{row.category}</td>
                      <td className="px-4 py-3 text-right font-mono text-xs tabular-nums">
                        {formatNumber(row.quantitySold)}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-xs tabular-nums whitespace-nowrap">
                        {formatCurrency(row.unitPrice)}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-xs font-medium text-[#342923] tabular-nums whitespace-nowrap">
                        {formatCurrency(row.salesValue)}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-xs tabular-nums">
                        {row.sharePercent.toFixed(2)}%
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-xs tabular-nums">
                        {row.cumulativePercent.toFixed(2)}%
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span
                          className="font-mono text-xs font-semibold"
                          style={{ color: row.classification === 'C' ? '#6b5b51' : row.classification === 'B' ? '#96723e' : '#9f6369' }}
                        >
                          {row.classification}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => onChangeProducts(products.filter((p) => p.id !== row.id))}
                          aria-label={`Eliminar ${row.name}`}
                          className="p-1.5 text-[#6b5b51] hover:text-[#9f6369] rounded-lg"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      <ConfirmModal
        open={clearOpen}
        title="Limpiar datos ABC"
        message="¿Deseas eliminar todas las referencias cargadas actualmente en el módulo ABC?"
        confirmLabel="Confirmar limpieza"
        cancelLabel="Cancelar"
        destructive
        onCancel={() => setClearOpen(false)}
        onConfirm={() => {
          onChangeProducts([]);
          setClearOpen(false);
        }}
      />
    </div>
  );
}
