import { useState } from 'react';
import {
  Search,
  Plus,
  Package,
  Sparkles,
  Check,
  TrendingUp,
} from 'lucide-react';
import { useStore } from '../contexts/StoreContext';

export default function Produtos() {
  const { products, addProduct } = useStore();
  const [searchTerm, setSearchTerm] = useState('');
  const [showForm, setShowForm] = useState(true);
  const [saving, setSaving] = useState(false);

  // Margem padrão de 30% sobre o custo
  const [markupPercent, setMarkupPercent] = useState(30);
  const [manualSalePrice, setManualSalePrice] = useState(false);

  const [formData, setFormData] = useState({
    name: '',
    barcode: '',
    category: 'Mercearia',
    cost_price: '',
    sale_price: '',
    stock: '',
  });

  const categories = [
    'Mercearia',
    'Bebidas',
    'Limpeza',
    'Higiene',
    'Frios & Laticínios',
    'Hortifrúti',
    'Padaria',
    'Outros',
  ];

  // Cálculo do preço sugerido com base no custo e na margem (%)
  const numericCost = parseFloat(formData.cost_price) || 0;
  const numericMarkup = parseFloat(markupPercent) || 0;
  const suggestedPrice = numericCost > 0
    ? Number((numericCost * (1 + numericMarkup / 100)).toFixed(2))
    : 0;

  const numericSale = parseFloat(formData.sale_price) || 0;
  const unitProfit = numericSale > 0 && numericCost > 0 ? numericSale - numericCost : 0;
  const realMargin = numericCost > 0 && numericSale > 0
    ? (((numericSale - numericCost) / numericCost) * 100).toFixed(1)
    : null;

  const handleCostChange = (value) => {
    const cost = parseFloat(value) || 0;
    const autoSuggested = cost > 0 ? (cost * (1 + numericMarkup / 100)).toFixed(2) : '';

    setFormData((prev) => ({
      ...prev,
      cost_price: value,
      sale_price: !manualSalePrice ? autoSuggested : prev.sale_price,
    }));
  };

  const handleMarkupChange = (newMarkup) => {
    setMarkupPercent(newMarkup);
    const pct = parseFloat(newMarkup) || 0;
    if (numericCost > 0 && !manualSalePrice) {
      setFormData((prev) => ({
        ...prev,
        sale_price: (numericCost * (1 + pct / 100)).toFixed(2),
      }));
    }
  };

  const applySuggestedPrice = () => {
    if (suggestedPrice <= 0) return;
    setManualSalePrice(false);
    setFormData((prev) => ({
      ...prev,
      sale_price: suggestedPrice.toFixed(2),
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name.trim() || !formData.sale_price || saving) return;

    setSaving(true);
    try {
      const skuAuto =
        formData.barcode.trim() ||
        `SKU-${Date.now().toString().slice(-6)}`;

      await addProduct({
        name: formData.name.trim(),
        barcode: formData.barcode.trim() || null,
        sku: skuAuto,
        category: formData.category,
        cost_price: parseFloat(formData.cost_price) || 0,
        sale_price: parseFloat(formData.sale_price),
        stock: parseInt(formData.stock || '0', 10),
      });

      setFormData({
        name: '',
        barcode: '',
        category: 'Mercearia',
        cost_price: '',
        sale_price: '',
        stock: '',
      });
      setManualSalePrice(false);
    } catch (err) {
      alert('Erro ao cadastrar produto: ' + err.message);
    } finally {
      setSaving(false);
    }
  };

  const filteredProducts = products.filter((p) => {
    const q = searchTerm.toLowerCase().trim();
    if (!q) return true;
    return (
      p.name.toLowerCase().includes(q) ||
      (p.barcode && p.barcode.toLowerCase().includes(q)) ||
      (p.sku && p.sku.toLowerCase().includes(q)) ||
      (p.category && p.category.toLowerCase().includes(q))
    );
  });

  return (
    <div className="space-y-5">
      {/* Barra de Busca + Botão Novo Produto */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Buscar por nome, código de barras ou SKU..."
            className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm outline-none focus:border-indigo-500 shadow-xs"
          />
        </div>

        <button
          type="button"
          onClick={() => setShowForm(!showForm)}
          className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl text-sm flex items-center justify-center gap-2 shadow-md shadow-indigo-600/20 transition cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>{showForm ? 'Ocultar Formulário' : 'Novo Produto'}</span>
        </button>
      </div>

      {/* Formulário de Cadastro com Preço Sugerido */}
      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4"
        >
          {/* Linha 1: Nome, Código de Barras e Categoria */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
            <div className="md:col-span-6">
              <label className="block text-xs font-bold text-slate-500 uppercase mb-1.5">
                Nome do Produto *
              </label>
              <input
                type="text"
                required
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="Ex: Café Torrado 500g"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:border-indigo-500"
              />
            </div>

            <div className="md:col-span-3">
              <label className="block text-xs font-bold text-slate-500 uppercase mb-1.5">
                Código de Barras (EAN)
              </label>
              <input
                type="text"
                value={formData.barcode}
                onChange={(e) => setFormData({ ...formData, barcode: e.target.value })}
                placeholder="789..."
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-mono outline-none focus:border-indigo-500"
              />
            </div>

            <div className="md:col-span-3">
              <label className="block text-xs font-bold text-slate-500 uppercase mb-1.5">
                Categoria
              </label>
              <select
                value={formData.category}
                onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:border-indigo-500 cursor-pointer"
              >
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Linha 2: Custo, Margem %, Preço Sugerido, Preço Venda, Estoque e Salvar */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-4 items-end">
            <div className="lg:col-span-2">
              <label className="block text-xs font-bold text-slate-500 uppercase mb-1.5">
                Preço Custo (R$)
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={formData.cost_price}
                onChange={(e) => handleCostChange(e.target.value)}
                placeholder="0.00"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-mono outline-none focus:border-indigo-500"
              />
            </div>

            <div className="lg:col-span-3">
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-bold text-slate-500 uppercase">
                  Margem (%)
                </label>
                <div className="flex gap-1">
                  {[20, 30, 50, 100].map((pct) => (
                    <button
                      key={pct}
                      type="button"
                      onClick={() => handleMarkupChange(pct)}
                      className={`px-1.5 py-0.5 rounded text-[10px] font-bold transition cursor-pointer ${
                        Number(markupPercent) === pct
                          ? 'bg-indigo-600 text-white'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      +{pct}%
                    </button>
                  ))}
                </div>
              </div>
              <input
                type="number"
                step="1"
                min="0"
                value={markupPercent}
                onChange={(e) => handleMarkupChange(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-mono outline-none focus:border-indigo-500"
              />
            </div>

            <div className="lg:col-span-2">
              <label className="block text-xs font-bold text-slate-500 uppercase mb-1.5">
                Preço Venda (R$) *
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                required
                value={formData.sale_price}
                onChange={(e) => {
                  setManualSalePrice(true);
                  setFormData({ ...formData, sale_price: e.target.value });
                }}
                placeholder="0.00"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-mono font-bold text-slate-900 outline-none focus:border-indigo-500"
              />
            </div>

            <div className="lg:col-span-2">
              <label className="block text-xs font-bold text-slate-500 uppercase mb-1.5">
                Estoque Atual *
              </label>
              <input
                type="number"
                min="0"
                required
                value={formData.stock}
                onChange={(e) => setFormData({ ...formData, stock: e.target.value })}
                placeholder="0"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-mono outline-none focus:border-indigo-500"
              />
            </div>

            <div className="lg:col-span-3">
              <button
                type="submit"
                disabled={saving}
                className="w-full py-2.5 px-4 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold rounded-xl text-sm shadow-md shadow-emerald-600/20 transition cursor-pointer"
              >
                {saving ? 'Salvando...' : 'Salvar no Banco'}
              </button>
            </div>
          </div>

          {/* Faixa Inteligente de Preço Sugerido & Lucro */}
          {numericCost > 0 && (
            <div className="p-3 bg-indigo-50/70 border border-indigo-100 rounded-xl flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex flex-wrap items-center gap-4">
                <span className="flex items-center gap-1.5 font-bold text-indigo-700">
                  <Sparkles className="w-4 h-4 text-indigo-600" />
                  Preço Sugerido ({markupPercent}%):{' '}
                  <strong className="font-mono text-sm text-indigo-900">
                    R$ {suggestedPrice.toFixed(2)}
                  </strong>
                </span>

                {numericSale > 0 && (
                  <span className="flex items-center gap-1.5 text-slate-600">
                    <TrendingUp className="w-3.5 h-3.5 text-emerald-600" />
                    Lucro unitário:{' '}
                    <strong
                      className={`font-mono ${
                        unitProfit >= 0 ? 'text-emerald-700' : 'text-rose-600'
                      }`}
                    >
                      R$ {unitProfit.toFixed(2)} ({realMargin}%)
                    </strong>
                  </span>
                )}
              </div>

              {Number(formData.sale_price) !== suggestedPrice && (
                <button
                  type="button"
                  onClick={applySuggestedPrice}
                  className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-lg flex items-center gap-1.5 transition cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" />
                  Usar R$ {suggestedPrice.toFixed(2)}
                </button>
              )}
            </div>
          )}
        </form>
      )}

      {/* Tabela de Produtos Cadastrados */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
              <tr>
                <th className="py-3.5 px-5">Produto</th>
                <th className="py-3.5 px-4">EAN / SKU</th>
                <th className="py-3.5 px-4">Categoria</th>
                <th className="py-3.5 px-4 text-right">Custo</th>
                <th className="py-3.5 px-4 text-right">Venda</th>
                <th className="py-3.5 px-4 text-right">Margem</th>
                <th className="py-3.5 px-5 text-right">Estoque</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filteredProducts.length === 0 ? (
                <tr>
                  <td colSpan="7" className="py-8 text-center text-slate-400">
                    Nenhum produto encontrado para esta unidade.
                  </td>
                </tr>
              ) : (
                filteredProducts.map((prod) => {
                  const cost = Number(prod.cost_price || 0);
                  const sale = Number(prod.sale_price || 0);
                  const marginPct =
                    cost > 0 ? (((sale - cost) / cost) * 100).toFixed(0) : null;

                  return (
                    <tr key={prod.id} className="hover:bg-slate-50 transition">
                      <td className="py-3.5 px-5 font-semibold text-slate-800 flex items-center gap-2.5">
                        <Package className="w-4 h-4 text-indigo-500 shrink-0" />
                        <span>{prod.name}</span>
                      </td>
                      <td className="py-3.5 px-4 font-mono text-xs text-slate-500">
                        {prod.barcode || prod.sku}
                      </td>
                      <td className="py-3.5 px-4 text-slate-600">{prod.category}</td>
                      <td className="py-3.5 px-4 text-right font-mono text-slate-500">
                        {cost > 0 ? `R$ ${cost.toFixed(2)}` : '—'}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono font-bold text-slate-900">
                        R$ {sale.toFixed(2)}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono text-xs">
                        {marginPct !== null ? (
                          <span
                            className={`px-2 py-0.5 rounded font-bold ${
                              Number(marginPct) >= 0
                                ? 'bg-indigo-50 text-indigo-700'
                                : 'bg-rose-50 text-rose-700'
                            }`}
                          >
                            +{marginPct}%
                          </span>
                        ) : (
                          <span className="text-slate-300">—</span>
                        )}
                      </td>
                      <td className="py-3.5 px-5 text-right">
                        <span
                          className={`px-2.5 py-1 rounded-lg font-mono font-bold text-xs ${
                            Number(prod.stock) <= 5
                              ? 'bg-amber-50 text-amber-700 border border-amber-200'
                              : 'bg-emerald-50 text-emerald-700'
                          }`}
                        >
                          {prod.stock} un
                        </span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}