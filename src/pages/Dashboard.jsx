import { useState, useMemo } from 'react';
import {
  DollarSign,
  ShoppingBag,
  TrendingUp,
  AlertTriangle,
  Calendar,
  Filter,
  RotateCcw,
} from 'lucide-react';
import { useStore } from '../contexts/StoreContext';

export default function Dashboard() {
  const { sales, products } = useStore();

  const getLocalISODate = (dateObj = new Date()) => {
    const offset = dateObj.getTimezoneOffset();
    const localDate = new Date(dateObj.getTime() - offset * 60 * 1000);
    return localDate.toISOString().split('T')[0];
  };

  const [preset, setPreset] = useState('all'); // 'today' | '7d' | 'month' | 'all' | 'custom'
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const applyPreset = (type) => {
    setPreset(type);
    const now = new Date();

    if (type === 'today') {
      const todayStr = getLocalISODate(now);
      setStartDate(todayStr);
      setEndDate(todayStr);
    } else if (type === '7d') {
      const sevenDaysAgo = new Date();
      sevenDaysAgo.setDate(now.getDate() - 6);
      setStartDate(getLocalISODate(sevenDaysAgo));
      setEndDate(getLocalISODate(now));
    } else if (type === 'month') {
      const firstDay = new Date(now.getFullYear(), now.getMonth(), 1);
      setStartDate(getLocalISODate(firstDay));
      setEndDate(getLocalISODate(now));
    } else if (type === 'all') {
      setStartDate('');
      setEndDate('');
    }
  };

  const handleCustomDateChange = (field, value) => {
    setPreset('custom');
    if (field === 'start') setStartDate(value);
    if (field === 'end') setEndDate(value);
  };

  const filteredSales = useMemo(() => {
    return sales.filter((sale) => {
      if (sale.status && sale.status !== 'completed') return false;
      if (!startDate && !endDate) return true;

      const saleDate = new Date(sale.created_at);
      if (Number.isNaN(saleDate.getTime())) return true;

      if (startDate) {
        const [y, m, d] = startDate.split('-').map(Number);
        const startLimit = new Date(y, m - 1, d, 0, 0, 0, 0);
        if (saleDate < startLimit) return false;
      }

      if (endDate) {
        const [y, m, d] = endDate.split('-').map(Number);
        const endLimit = new Date(y, m - 1, d, 23, 59, 59, 999);
        if (saleDate > endLimit) return false;
      }

      return true;
    });
  }, [sales, startDate, endDate]);

  const totalRevenue = filteredSales.reduce((acc, s) => acc + Number(s.total || 0), 0);
  const totalSalesCount = filteredSales.length;
  const averageTicket = totalSalesCount > 0 ? totalRevenue / totalSalesCount : 0;

  const lowStockProducts = products.filter(
    (p) => Number(p.stock || 0) <= Number(p.min_stock ?? 5)
  );

  const paymentMethods = ['PIX', 'Crédito', 'Débito', 'Dinheiro'];
  const paymentBreakdown = paymentMethods.map((method) => {
    const methodTotal = filteredSales
      .filter((s) => s.payment_method === method)
      .reduce((acc, s) => acc + Number(s.total || 0), 0);
    const percentage = totalRevenue > 0 ? Math.round((methodTotal / totalRevenue) * 100) : 0;
    return { method, total: methodTotal, percentage };
  });

  const formatPeriodLabel = () => {
    if (!startDate && !endDate) return 'Todo o histórico registrado';
    const fmt = (iso) => {
      if (!iso) return '...';
      const [y, m, d] = iso.split('-');
      return `${d}/${m}/${y}`;
    };
    if (startDate === endDate) return `Dia ${fmt(startDate)}`;
    return `De ${fmt(startDate)} até ${fmt(endDate)}`;
  };

  return (
    <div className="space-y-5">
      {/* Barra Única de Filtro por Período */}
      <div className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5 text-xs font-bold text-slate-600 pr-1">
            <Filter className="w-4 h-4 text-indigo-600" />
            <span>Período:</span>
          </div>

          <div className="flex flex-wrap gap-1">
            {[
              { id: 'today', label: 'Hoje' },
              { id: '7d', label: '7 Dias' },
              { id: 'month', label: 'Mês Atual' },
              { id: 'all', label: 'Tudo' },
            ].map((btn) => (
              <button
                key={btn.id}
                type="button"
                onClick={() => applyPreset(btn.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                  preset === btn.id
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {btn.label}
              </button>
            ))}
          </div>

          <div className="h-5 w-px bg-slate-200 hidden md:block mx-1" />

          <div className="flex items-center gap-1.5">
            <div className="relative flex items-center">
              <Calendar className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 pointer-events-none" />
              <input
                type="date"
                value={startDate}
                onChange={(e) => handleCustomDateChange('start', e.target.value)}
                title="Data Inicial"
                className="pl-8 pr-2 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium text-slate-700 outline-none focus:border-indigo-500"
              />
            </div>

            <span className="text-xs text-slate-400">até</span>

            <div className="relative flex items-center">
              <Calendar className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 pointer-events-none" />
              <input
                type="date"
                value={endDate}
                onChange={(e) => handleCustomDateChange('end', e.target.value)}
                title="Data Final"
                className="pl-8 pr-2 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium text-slate-700 outline-none focus:border-indigo-500"
              />
            </div>

            {(startDate || endDate) && (
              <button
                type="button"
                onClick={() => applyPreset('all')}
                title="Limpar filtro"
                className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        <span className="text-xs font-semibold text-indigo-600 bg-indigo-50 px-3 py-1.5 rounded-lg">
          {formatPeriodLabel()}
        </span>
      </div>

      {/* Cards de Indicadores (KPIs) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-xs font-bold text-slate-400 uppercase tracking-wider">
            <span>Faturamento Total</span>
            <DollarSign className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="text-2xl font-mono font-extrabold text-slate-900 mt-2">
            R$ {totalRevenue.toFixed(2)}
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-xs font-bold text-slate-400 uppercase tracking-wider">
            <span>Vendas Realizadas</span>
            <ShoppingBag className="w-4 h-4 text-indigo-500" />
          </div>
          <div className="text-2xl font-mono font-extrabold text-slate-900 mt-2">
            {totalSalesCount}
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-xs font-bold text-slate-400 uppercase tracking-wider">
            <span>Ticket Médio</span>
            <TrendingUp className="w-4 h-4 text-blue-500" />
          </div>
          <div className="text-2xl font-mono font-extrabold text-slate-900 mt-2">
            R$ {averageTicket.toFixed(2)}
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-xs font-bold text-slate-400 uppercase tracking-wider">
            <span>Estoque Crítico</span>
            <AlertTriangle className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-2xl font-mono font-extrabold text-amber-600 mt-2">
            {lowStockProducts.length} {lowStockProducts.length === 1 ? 'item' : 'itens'}
          </div>
        </div>
      </div>

      {/* Gráficos / Listas Inferiores */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
          <h2 className="text-base font-bold text-slate-900 mb-5">Faturamento por Meio de Pagamento</h2>
          <div className="space-y-4">
            {paymentBreakdown.map((item) => (
              <div key={item.method} className="space-y-1.5">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-semibold text-slate-700">{item.method}</span>
                  <span className="font-mono text-slate-600">
                    R$ {item.total.toFixed(2)} ({item.percentage}%)
                  </span>
                </div>
                <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-indigo-600 rounded-full transition-all duration-300"
                    style={{ width: `${item.percentage}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
          <h2 className="text-base font-bold text-slate-900 mb-4">Produtos com Estoque Baixo</h2>
          {lowStockProducts.length === 0 ? (
            <p className="text-sm text-slate-400">Nenhum produto abaixo do estoque mínimo.</p>
          ) : (
            <div className="divide-y divide-slate-100 max-h-60 overflow-y-auto">
              {lowStockProducts.map((prod) => (
                <div key={prod.id} className="py-2.5 flex items-center justify-between text-sm">
                  <div>
                    <p className="font-semibold text-slate-800">{prod.name}</p>
                    <p className="text-xs font-mono text-slate-400">Cód: {prod.barcode || prod.sku}</p>
                  </div>
                  <span className="px-2.5 py-1 bg-amber-50 text-amber-700 border border-amber-200 rounded-lg font-mono font-bold text-xs">
                    {prod.stock} un
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}