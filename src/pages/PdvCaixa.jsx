import { useState, useEffect, useRef } from 'react';
import {
  ScanBarcode,
  Plus,
  Minus,
  Trash2,
  CheckCircle2,
  Printer,
  X,
  CreditCard,
  Banknote,
  QrCode,
  ShoppingCart,
  PackageCheck,
} from 'lucide-react';
import { useStore } from '../contexts/StoreContext';

export default function PdvCaixa() {
  const { currentStore, products, registerSale } = useStore();
  const [searchTerm, setSearchTerm] = useState('');
  const [cart, setCart] = useState([]);
  const [discount, setDiscount] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState('PIX');
  const [amountReceived, setAmountReceived] = useState('');
  const [processing, setProcessing] = useState(false);
  const [receiptData, setReceiptData] = useState(null);

  const searchInputRef = useRef(null);

  useEffect(() => {
    searchInputRef.current?.focus();
  }, []);

  // Atalhos de teclado no modal do comprovante (Enter = Imprimir | Esc = Nova Venda)
  useEffect(() => {
    if (!receiptData) return;

    const handleKeyDown = (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        handlePrintReceipt();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        setReceiptData(null);
        setTimeout(() => searchInputRef.current?.focus(), 100);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [receiptData]);

  const formatCurrency = (val) =>
    Number(val || 0).toLocaleString('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    });

  // Sugestões rápidas apenas quando o operador digita na busca
  const searchResults = searchTerm.trim()
    ? products.filter((p) => {
        const term = searchTerm.toLowerCase().trim();
        return (
          p.name?.toLowerCase().includes(term) ||
          p.barcode?.toLowerCase().includes(term)
        );
      })
    : [];

  const addToCart = (product) => {
    if (Number(product.stock) <= 0) {
      alert(`Produto "${product.name}" sem estoque disponível.`);
      return;
    }

    setCart((prev) => {
      const existing = prev.find((item) => item.id === product.id);
      if (existing) {
        if (existing.qty + 1 > Number(product.stock)) {
          alert(`Estoque máximo atingido para "${product.name}" (${product.stock} un).`);
          return prev;
        }
        return prev.map((item) =>
          item.id === product.id ? { ...item, qty: item.qty + 1 } : item
        );
      }
      return [...prev, { ...product, qty: 1 }];
    });

    setSearchTerm('');
    searchInputRef.current?.focus();
  };

  const handleSearchKeyDown = (e) => {
    if (e.key === 'Enter' && searchTerm.trim()) {
      e.preventDefault();
      const exactBarcode = products.find(
        (p) => p.barcode && p.barcode.trim() === searchTerm.trim()
      );
      if (exactBarcode) {
        addToCart(exactBarcode);
        return;
      }
      if (searchResults.length === 1) {
        addToCart(searchResults[0]);
      }
    }
  };

  const updateQty = (id, delta) => {
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.id !== id) return item;
          const nextQty = item.qty + delta;
          if (nextQty <= 0) return null;
          if (nextQty > Number(item.stock)) {
            alert(`Estoque disponível: ${item.stock} un.`);
            return item;
          }
          return { ...item, qty: nextQty };
        })
        .filter(Boolean)
    );
  };

  const removeFromCart = (id) => {
    setCart((prev) => prev.filter((item) => item.id !== id));
    searchInputRef.current?.focus();
  };

  const subtotal = cart.reduce(
    (acc, item) => acc + Number(item.sale_price) * item.qty,
    0
  );
  const numericDiscount = Math.min(subtotal, Math.max(0, Number(discount) || 0));
  const total = Math.max(0, subtotal - numericDiscount);

  const receivedNum =
    paymentMethod === 'DINHEIRO' ? Number(amountReceived) || 0 : total;
  const changeAmount =
    paymentMethod === 'DINHEIRO' ? Math.max(0, receivedNum - total) : 0;

  const totalUnits = cart.reduce((acc, item) => acc + item.qty, 0);

  const handleFinalizeSale = async () => {
    if (cart.length === 0 || processing) return;

    if (paymentMethod === 'DINHEIRO' && receivedNum < total) {
      alert('O valor recebido em dinheiro é menor que o total da venda.');
      return;
    }

    setProcessing(true);
    try {
      const sale = await registerSale({
        items: cart,
        subtotal,
        discount: numericDiscount,
        total,
        paymentMethod,
        amountReceived: receivedNum,
        changeAmount,
      });

      setReceiptData({
        code: sale.code,
        createdAt: new Date(sale.created_at || Date.now()).toLocaleString('pt-BR'),
        items: [...cart],
        subtotal,
        discount: numericDiscount,
        total,
        paymentMethod,
        amountReceived: receivedNum,
        changeAmount,
      });

      setCart([]);
      setDiscount(0);
      setAmountReceived('');
    } catch (err) {
      alert('Erro ao finalizar venda: ' + err.message);
    } finally {
      setProcessing(false);
    }
  };

  const handlePrintReceipt = () => {
    if (!receiptData) return;

    const printWindow = window.open('', '_blank', 'width=380,height=650');
    if (!printWindow) {
      window.print();
      return;
    }

    const logoHtml = currentStore?.logo_url
      ? `<div style="text-align:center; margin-bottom:6px;">
           <img src="${currentStore.logo_url}" alt="Logo" style="max-height:54px; max-width:150px; object-fit:contain; filter:grayscale(100%) contrast(140%);" />
         </div>`
      : '';

    const itemsHtml = receiptData.items
      .map(
        (item, idx) => `
        <div style="margin-bottom:6px;">
          <div style="font-weight:bold;">${String(idx + 1).padStart(2, '0')} ${item.name}</div>
          <div style="display:flex; justify-content:space-between; font-size:11px;">
            <span>&nbsp;&nbsp;${item.qty} un &times; ${formatCurrency(item.sale_price)}</span>
            <span>${formatCurrency(Number(item.sale_price) * item.qty)}</span>
          </div>
        </div>`
      )
      .join('');

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8" />
          <title>Cupom ${receiptData.code}</title>
          <style>
            @page { margin: 4mm; }
            body {
              font-family: 'Courier New', Courier, monospace;
              font-size: 12px;
              color: #000;
              width: 72mm;
              margin: 0 auto;
              padding: 4px;
            }
            .center { text-align: center; }
            .divider { border-top: 1px dashed #000; margin: 8px 0; }
            .row { display: flex; justify-content: space-between; margin: 3px 0; }
            .bold { font-weight: bold; }
          </style>
        </head>
        <body>
          ${logoHtml}
          <div class="center">
            <div class="bold" style="font-size:14px; text-transform:uppercase;">
              ${currentStore?.trade_name || currentStore?.name || 'LOJA'}
            </div>
            ${currentStore?.corporate_name ? `<div style="font-size:11px;">${currentStore.corporate_name}</div>` : ''}
            ${currentStore?.cnpj ? `<div style="font-size:11px;">CNPJ: ${currentStore.cnpj}</div>` : ''}
            ${currentStore?.address ? `<div style="font-size:11px;">${currentStore.address}</div>` : ''}
            ${currentStore?.phone ? `<div style="font-size:11px;">Tel: ${currentStore.phone}</div>` : ''}
          </div>

          <div class="divider"></div>

          <div class="center">
            <div class="bold">COMPROVANTE DE VENDA</div>
            <div style="font-size:11px;">CUPOM NÃO FISCAL &bull; ${receiptData.code}</div>
            <div style="font-size:11px;">${receiptData.createdAt}</div>
          </div>

          <div class="divider"></div>

          <div class="row bold" style="font-size:11px; border-bottom:1px dashed #000; padding-bottom:4px; margin-bottom:6px;">
            <span>ITEM / DESCRIÇÃO</span>
            <span>TOTAL</span>
          </div>

          ${itemsHtml}

          <div class="divider"></div>

          <div class="row">
            <span>SUBTOTAL:</span>
            <span>${formatCurrency(receiptData.subtotal)}</span>
          </div>
          ${
            receiptData.discount > 0
              ? `<div class="row">
                   <span>DESCONTO:</span>
                   <span>- ${formatCurrency(receiptData.discount)}</span>
                 </div>`
              : ''
          }
          <div class="row bold" style="font-size:14px; margin-top:4px;">
            <span>TOTAL PAGO:</span>
            <span>${formatCurrency(receiptData.total)}</span>
          </div>
          <div class="row" style="margin-top:4px;">
            <span>FORMA PGTO:</span>
            <span class="bold">${receiptData.paymentMethod}</span>
          </div>
          ${
            receiptData.paymentMethod === 'DINHEIRO'
              ? `<div class="row" style="font-size:11px;">
                   <span>VALOR RECEBIDO:</span>
                   <span>${formatCurrency(receiptData.amountReceived)}</span>
                 </div>
                 <div class="row" style="font-size:11px;">
                   <span>TROCO:</span>
                   <span>${formatCurrency(receiptData.changeAmount)}</span>
                 </div>`
              : ''
          }

          <div class="divider"></div>

          <div class="center" style="font-size:11px; margin-top:8px;">
            <div>Obrigado pela preferência!</div>
            <div style="color:#555; margin-top:2px;">Sistema VelocePDV</div>
          </div>

          <script>
            window.onload = function() {
              window.print();
              setTimeout(function() { window.close(); }, 300);
            };
          </script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 h-full">
      {/* Coluna Esquerda (8 cols): Leitor de Código + Lista dos Produtos Sendo Comprados */}
      <div className="lg:col-span-8 flex flex-col gap-4 min-h-0">
        {/* Barra de Bipagem / Busca Instantânea */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs relative">
          <div className="relative">
            <ScanBarcode className="w-5 h-5 text-indigo-600 absolute left-3.5 top-3.5" />
            <input
              ref={searchInputRef}
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              onKeyDown={handleSearchKeyDown}
              placeholder="Bipe o código de barras ou digite o nome do produto para lançar..."
              className="w-full pl-11 pr-10 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold outline-none focus:border-indigo-500 focus:bg-white transition"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm('')}
                className="absolute right-3 top-3.5 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Dropdown de resultados apenas quando digitar na busca */}
          {searchTerm.trim() !== '' && (
            <div className="absolute left-4 right-4 top-full mt-1.5 bg-white border border-slate-200 rounded-2xl shadow-xl z-30 max-h-64 overflow-y-auto divide-y divide-slate-100">
              {searchResults.length === 0 ? (
                <div className="p-4 text-center text-xs text-slate-400">
                  Nenhum produto encontrado com "{searchTerm}".
                </div>
              ) : (
                searchResults.map((product) => {
                  const outOfStock = Number(product.stock) <= 0;
                  return (
                    <button
                      key={product.id}
                      type="button"
                      disabled={outOfStock}
                      onClick={() => addToCart(product)}
                      className="w-full px-4 py-3 text-left hover:bg-indigo-50/70 disabled:opacity-50 flex items-center justify-between gap-3 transition cursor-pointer"
                    >
                      <div>
                        <p className="font-bold text-sm text-slate-900">
                          {product.name}
                        </p>
                        <p className="text-xs font-mono text-slate-400">
                          {product.barcode ? `Cód: ${product.barcode} • ` : ''}
                          Estoque: {product.stock} un
                        </p>
                      </div>
                      <span className="font-black text-sm text-indigo-600 shrink-0">
                        {formatCurrency(product.sale_price)}
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          )}
        </div>

        {/* Área Principal: Produtos Sendo Comprados no Cupom */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs flex-1 flex flex-col overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-100 bg-slate-50/80 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ShoppingCart className="w-4 h-4 text-indigo-600" />
              <h3 className="text-sm font-extrabold text-slate-900">
                Produtos na Compra ({totalUnits} {totalUnits === 1 ? 'item' : 'itens'})
              </h3>
            </div>

            {cart.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setCart([]);
                  searchInputRef.current?.focus();
                }}
                className="text-xs font-bold text-rose-600 hover:underline cursor-pointer"
              >
                Cancelar / Limpar Compra
              </button>
            )}
          </div>

          {cart.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-slate-400 p-8 text-center">
              <div className="w-16 h-16 rounded-2xl bg-slate-100 flex items-center justify-center mb-3">
                <PackageCheck className="w-8 h-8 text-slate-400" />
              </div>
              <p className="text-base font-extrabold text-slate-600">
                Caixa Livre — Aguardando Produtos
              </p>
              <p className="text-xs text-slate-400 mt-1 max-w-sm">
                Passe o leitor de código de barras ou digite o nome do produto acima para iniciar a venda.
              </p>
            </div>
          ) : (
            <div className="flex-1 overflow-y-auto">
              <table className="w-full text-left border-collapse">
                <thead className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase text-slate-500 sticky top-0">
                  <tr>
                    <th className="py-2.5 px-4 w-12">#</th>
                    <th className="py-2.5 px-3">Produto</th>
                    <th className="py-2.5 px-3 text-right">Valor Unit.</th>
                    <th className="py-2.5 px-3 text-center">Quantidade</th>
                    <th className="py-2.5 px-4 text-right">Subtotal</th>
                    <th className="py-2.5 px-3 w-10"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {cart.map((item, index) => (
                    <tr key={item.id} className="hover:bg-slate-50/90 transition">
                      <td className="py-3.5 px-4 font-mono text-xs font-bold text-slate-400">
                        {String(index + 1).padStart(2, '0')}
                      </td>

                      <td className="py-3.5 px-3">
                        <p className="font-bold text-slate-900">{item.name}</p>
                        {item.barcode && (
                          <p className="text-[11px] font-mono text-slate-400">
                            {item.barcode}
                          </p>
                        )}
                      </td>

                      <td className="py-3.5 px-3 text-right font-mono text-xs text-slate-600">
                        {formatCurrency(item.sale_price)}
                      </td>

                      <td className="py-3.5 px-3">
                        <div className="flex items-center justify-center gap-2">
                          <button
                            type="button"
                            onClick={() => updateQty(item.id, -1)}
                            className="w-7 h-7 rounded-lg bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-700 cursor-pointer"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="w-7 text-center font-extrabold text-sm text-slate-900">
                            {item.qty}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateQty(item.id, 1)}
                            className="w-7 h-7 rounded-lg bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-700 cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>

                      <td className="py-3.5 px-4 text-right font-black text-slate-900">
                        {formatCurrency(Number(item.sale_price) * item.qty)}
                      </td>

                      <td className="py-3.5 px-3 text-right">
                        <button
                          type="button"
                          onClick={() => removeFromCart(item.id)}
                          title="Remover item"
                          className="text-slate-400 hover:text-rose-600 transition cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Coluna Direita (4 cols): Resumo Financeiro e Pagamento */}
      <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200 shadow-xs flex flex-col justify-between p-5">
        <div className="space-y-4">
          <div className="border-b border-slate-100 pb-3">
            <h3 className="text-sm font-extrabold text-slate-900">
              Fechamento do Caixa
            </h3>
            <p className="text-xs text-slate-500">
              Selecione a forma de pagamento para concluir
            </p>
          </div>

          {/* Formas de Pagamento */}
          <div>
            <label className="block text-[11px] font-bold uppercase text-slate-500 mb-2">
              Forma de Pagamento
            </label>
            <div className="grid grid-cols-3 gap-2">
              {[
                { id: 'PIX', label: 'PIX', icon: QrCode },
                { id: 'CARTÃO', label: 'Cartão', icon: CreditCard },
                { id: 'DINHEIRO', label: 'Dinheiro', icon: Banknote },
              ].map((method) => {
                const Icon = method.icon;
                const selected = paymentMethod === method.id;
                return (
                  <button
                    key={method.id}
                    type="button"
                    onClick={() => setPaymentMethod(method.id)}
                    className={`py-2.5 px-2 rounded-xl border text-xs font-bold flex flex-col items-center justify-center gap-1 transition cursor-pointer ${
                      selected
                        ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                        : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-indigo-400'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{method.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Desconto e Dinheiro Recebido */}
          <div className="space-y-3">
            <div>
              <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
                Desconto (R$)
              </label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={discount}
                onChange={(e) => setDiscount(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-mono outline-none focus:border-indigo-500 focus:bg-white"
              />
            </div>

            {paymentMethod === 'DINHEIRO' && (
              <div>
                <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
                  Valor Recebido em Dinheiro (R$)
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={amountReceived}
                  onChange={(e) => setAmountReceived(e.target.value)}
                  placeholder={total.toFixed(2)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-mono outline-none focus:border-indigo-500 focus:bg-white"
                />
              </div>
            )}
          </div>
        </div>

        {/* Bloco Inferior de Totais */}
        <div className="pt-4 border-t border-slate-200 space-y-3 mt-6">
          <div className="bg-slate-900 text-white rounded-2xl p-4 space-y-2">
            <div className="flex justify-between text-xs text-slate-400">
              <span>Subtotal ({totalUnits} un)</span>
              <span className="font-mono">{formatCurrency(subtotal)}</span>
            </div>

            {numericDiscount > 0 && (
              <div className="flex justify-between text-xs text-emerald-400">
                <span>Desconto</span>
                <span className="font-mono">- {formatCurrency(numericDiscount)}</span>
              </div>
            )}

            <div className="pt-2 border-t border-slate-800 flex items-baseline justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-300">
                Total a Pagar
              </span>
              <span className="text-2xl font-black text-emerald-400">
                {formatCurrency(total)}
              </span>
            </div>

            {paymentMethod === 'DINHEIRO' && changeAmount > 0 && (
              <div className="pt-2 border-t border-slate-800 flex justify-between items-center text-sm font-bold text-amber-300">
                <span>Troco:</span>
                <span className="font-mono">{formatCurrency(changeAmount)}</span>
              </div>
            )}
          </div>

          <button
            type="button"
            disabled={cart.length === 0 || processing}
            onClick={handleFinalizeSale}
            className="w-full py-3.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-extrabold rounded-xl text-sm shadow-lg shadow-emerald-600/25 transition cursor-pointer"
          >
            {processing ? 'Finalizando Venda...' : 'Finalizar Venda'}
          </button>
        </div>
      </div>

      {/* Modal do Comprovante com Logo da Loja */}
      {receiptData && (
        <div className="fixed inset-0 bg-slate-950/75 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md overflow-hidden">
            <div className="px-6 py-4 bg-emerald-600 text-white flex items-center justify-between">
              <div className="flex items-center gap-2.5 font-extrabold text-base">
                <CheckCircle2 className="w-5 h-5" />
                <span>Venda Concluída!</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setReceiptData(null);
                  setTimeout(() => searchInputRef.current?.focus(), 100);
                }}
                className="text-emerald-100 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 bg-slate-50/70 max-h-[70vh] overflow-y-auto">
              <div className="bg-amber-50/70 border border-dashed border-slate-300 rounded-xl p-5 font-mono text-xs text-slate-800 shadow-xs">
                <div className="text-center space-y-1">
                  {currentStore?.logo_url && (
                    <img
                      src={currentStore.logo_url}
                      alt={currentStore.trade_name || 'Logo da Loja'}
                      className="h-14 max-w-40 mx-auto mb-2 object-contain grayscale contrast-125"
                    />
                  )}

                  <h3 className="font-bold text-sm uppercase tracking-wide text-slate-900">
                    {currentStore?.trade_name || currentStore?.name || 'LOJA'}
                  </h3>

                  {currentStore?.corporate_name && (
                    <p className="text-[11px] text-slate-600 uppercase">
                      {currentStore.corporate_name}
                    </p>
                  )}
                  {currentStore?.cnpj && (
                    <p className="text-[11px] text-slate-600">
                      CNPJ: {currentStore.cnpj}
                    </p>
                  )}
                  {currentStore?.address && (
                    <p className="text-[11px] text-slate-600">
                      {currentStore.address}
                    </p>
                  )}
                  {currentStore?.phone && (
                    <p className="text-[11px] text-slate-600">
                      Tel: {currentStore.phone}
                    </p>
                  )}
                </div>

                <div className="border-t border-dashed border-slate-300 my-3.5" />

                <div className="text-center space-y-0.5">
                  <p className="font-bold text-slate-900">COMPROVANTE DE VENDA</p>
                  <p className="text-[11px] text-slate-600">
                    CUPOM NÃO FISCAL &bull; {receiptData.code}
                  </p>
                  <p className="text-[11px] text-slate-600">
                    {receiptData.createdAt}
                  </p>
                </div>

                <div className="border-t border-dashed border-slate-300 my-3.5" />

                <div className="flex justify-between font-bold text-[11px] text-slate-600 border-b border-dashed border-slate-300 pb-1.5 mb-2.5">
                  <span>ITEM / DESCRIÇÃO</span>
                  <span>TOTAL</span>
                </div>

                <div className="space-y-2">
                  {receiptData.items.map((item, idx) => (
                    <div key={item.id}>
                      <p className="font-bold text-slate-900">
                        {String(idx + 1).padStart(2, '0')} {item.name}
                      </p>
                      <div className="flex justify-between text-[11px] text-slate-600 pl-3">
                        <span>
                          {item.qty} un &times; {formatCurrency(item.sale_price)}
                        </span>
                        <span className="font-semibold text-slate-800">
                          {formatCurrency(Number(item.sale_price) * item.qty)}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="border-t border-dashed border-slate-300 my-3.5" />

                <div className="space-y-1.5">
                  <div className="flex justify-between text-slate-600">
                    <span>SUBTOTAL:</span>
                    <span>{formatCurrency(receiptData.subtotal)}</span>
                  </div>

                  {receiptData.discount > 0 && (
                    <div className="flex justify-between text-emerald-700">
                      <span>DESCONTO:</span>
                      <span>- {formatCurrency(receiptData.discount)}</span>
                    </div>
                  )}

                  <div className="flex justify-between font-bold text-sm text-slate-900 pt-1">
                    <span>TOTAL PAGO:</span>
                    <span>{formatCurrency(receiptData.total)}</span>
                  </div>

                  <div className="flex justify-between text-slate-700 pt-1">
                    <span>FORMA PGTO:</span>
                    <span className="font-bold uppercase">
                      {receiptData.paymentMethod}
                    </span>
                  </div>

                  {receiptData.paymentMethod === 'DINHEIRO' && (
                    <>
                      <div className="flex justify-between text-[11px] text-slate-600">
                        <span>RECEBIDO:</span>
                        <span>{formatCurrency(receiptData.amountReceived)}</span>
                      </div>
                      <div className="flex justify-between text-[11px] text-slate-600">
                        <span>TROCO:</span>
                        <span>{formatCurrency(receiptData.changeAmount)}</span>
                      </div>
                    </>
                  )}
                </div>

                <div className="border-t border-dashed border-slate-300 my-3.5" />

                <div className="text-center space-y-0.5 text-[11px] text-slate-600">
                  <p>Obrigado pela preferência!</p>
                  <p className="text-slate-400">Sistema VelocePDV</p>
                </div>
              </div>
            </div>

            <div className="p-4 bg-white border-t border-slate-100 flex items-center gap-3">
              <button
                type="button"
                onClick={handlePrintReceipt}
                className="flex-1 py-3 px-4 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl text-sm flex items-center justify-center gap-2 shadow-lg shadow-indigo-600/25 transition cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                <span>Imprimir Cupom (Enter)</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setReceiptData(null);
                  setTimeout(() => searchInputRef.current?.focus(), 100);
                }}
                className="py-3 px-4 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-sm transition cursor-pointer"
              >
                Nova Venda (Esc)
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}