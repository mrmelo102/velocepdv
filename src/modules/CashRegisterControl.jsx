// src/modules/CashRegisterControl.jsx
import { useState } from 'react';
import {
  LockOpen,
  Lock,
  ArrowDownCircle,
  ArrowUpCircle,
  Printer,
  CheckCircle2,
  AlertTriangle,
  Wallet,
} from 'lucide-react';

export default function CashRegisterControl({
  registerSession, // { isOpen, openedAt, openedBy, initialCash, movements: [], salesTotalByMethod: { Dinheiro, PIX, Cartao } }
  onOpenRegister,
  onAddMovement,
  onCloseRegister,
  storeName = 'MINHA LOJA',
  currentUserName = 'Operador',
}) {
  const [openingAmount, setOpeningAmount] = useState('');
  const [movementType, setMovementType] = useState('sangria'); // 'sangria' | 'suprimento'
  const [movementAmount, setMovementAmount] = useState('');
  const [movementReason, setMovementReason] = useState('');
  const [countedCash, setCountedCash] = useState('');
  const [showCloseModal, setShowCloseModal] = useState(false);

  const formatBRL = (val) =>
    Number(val || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

  // Cálculos do turno atual
  const initialCash = Number(registerSession?.initialCash || 0);
  const cashSales = Number(registerSession?.salesTotalByMethod?.Dinheiro || 0);
  const pixSales = Number(registerSession?.salesTotalByMethod?.PIX || 0);
  const cardSales = Number(registerSession?.salesTotalByMethod?.Cartao || 0);

  const movements = registerSession?.movements || [];
  const totalSuprimentos = movements
    .filter((m) => m.type === 'suprimento')
    .reduce((acc, m) => acc + Number(m.amount || 0), 0);
  const totalSangrias = movements
    .filter((m) => m.type === 'sangria')
    .reduce((acc, m) => acc + Number(m.amount || 0), 0);

  // Saldo esperado em dinheiro físico na gaveta
  const expectedDrawerCash = initialCash + cashSales + totalSuprimentos - totalSangrias;
  const totalGeneralSales = cashSales + pixSales + cardSales;

  const handleOpenSubmit = (e) => {
    e.preventDefault();
    onOpenRegister({
      isOpen: true,
      openedAt: new Date().toISOString(),
      openedBy: currentUserName,
      initialCash: Number(openingAmount || 0),
      movements: [],
      salesTotalByMethod: { Dinheiro: 0, PIX: 0, Cartao: 0 },
    });
    setOpeningAmount('');
  };

  const handleMovementSubmit = (e) => {
    e.preventDefault();
    const val = Number(movementAmount);
    if (val <= 0) return;
    onAddMovement({
      id: Date.now(),
      type: movementType,
      amount: val,
      reason: movementReason || (movementType === 'sangria' ? 'Retirada de caixa' : 'Reforço de troco'),
      createdAt: new Date().toISOString(),
      user: currentUserName,
    });
    setMovementAmount('');
    setMovementReason('');
  };

  const handleConfirmClose = () => {
    const finalCounted = Number(countedCash || 0);
    const difference = finalCounted - expectedDrawerCash;

    onCloseRegister({
      ...registerSession,
      isOpen: false,
      closedAt: new Date().toISOString(),
      closedBy: currentUserName,
      expectedDrawerCash,
      countedCash: finalCounted,
      difference,
    });
    setShowCloseModal(false);
    setCountedCash('');
  };

  // Tela quando o caixa está FECHADO
  if (!registerSession?.isOpen) {
    return (
      <div className="max-w-md mx-auto bg-slate-900 border border-slate-800 rounded-3xl p-7 shadow-xl space-y-6">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400">
            <Lock className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-lg font-black text-white">Caixa Fechado</h2>
            <p className="text-xs text-slate-400">
              Informe o fundo de troco inicial para iniciar as vendas
            </p>
          </div>
        </div>

        <form onSubmit={handleOpenSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold uppercase text-slate-400 mb-1.5">
              Fundo de Troco na Gaveta (R$)
            </label>
            <input
              type="number"
              step="0.01"
              min="0"
              required
              value={openingAmount}
              onChange={(e) => setOpeningAmount(e.target.value)}
              placeholder="Ex: 100.00"
              className="w-full px-4 py-3 bg-slate-950 border border-slate-700 rounded-xl text-lg font-black text-white outline-none focus:border-emerald-500"
            />
          </div>

          <button
            type="submit"
            className="w-full py-3.5 bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold rounded-xl flex items-center justify-center gap-2 transition cursor-pointer"
          >
            <LockOpen className="w-4 h-4" />
            <span>Abrir Turno de Caixa</span>
          </button>
        </form>
      </div>
    );
  }

  // Tela quando o caixa está ABERTO
  return (
    <div className="space-y-6">
      {/* Cabeçalho do Turno */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
            <LockOpen className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-black text-white">Turno de Caixa Aberto</h2>
              <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 text-[10px] font-bold uppercase">
                Ativo
              </span>
            </div>
            <p className="text-xs text-slate-400">
              Operador: <strong className="text-slate-200">{registerSession.openedBy}</strong> •{' '}
              Aberto às {new Date(registerSession.openedAt).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowCloseModal(true)}
          className="px-5 py-2.5 bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs rounded-xl flex items-center justify-center gap-2 transition cursor-pointer"
        >
          <Lock className="w-4 h-4" />
          <span>Fechar Caixa / Conferência</span>
        </button>
      </div>

      {/* Cards de Resumo */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4">
          <span className="text-[11px] font-bold uppercase text-slate-400">Fundo Inicial</span>
          <p className="text-xl font-black text-white mt-1">{formatBRL(initialCash)}</p>
        </div>
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4">
          <span className="text-[11px] font-bold uppercase text-slate-400">Vendas em Dinheiro</span>
          <p className="text-xl font-black text-emerald-400 mt-1">{formatBRL(cashSales)}</p>
        </div>
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4">
          <span className="text-[11px] font-bold uppercase text-slate-400">PIX + Cartões</span>
          <p className="text-xl font-black text-indigo-400 mt-1">{formatBRL(pixSales + cardSales)}</p>
        </div>
        <div className="bg-slate-900 border border-emerald-500/40 rounded-2xl p-4">
          <span className="text-[11px] font-bold uppercase text-emerald-300 flex items-center gap-1">
            <Wallet className="w-3.5 h-3.5" /> Esperado na Gaveta
          </span>
          <p className="text-xl font-black text-white mt-1">{formatBRL(expectedDrawerCash)}</p>
        </div>
      </div>

      {/* Sangria e Suprimento */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form
          onSubmit={handleMovementSubmit}
          className="lg:col-span-5 bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4"
        >
          <h3 className="text-sm font-extrabold text-white">
            Lançar Sangria ou Suprimento
          </h3>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setMovementType('sangria')}
              className={`py-2.5 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 border transition cursor-pointer ${
                movementType === 'sangria'
                  ? 'bg-rose-500/20 border-rose-500 text-rose-300'
                  : 'bg-slate-950 border-slate-800 text-slate-400'
              }`}
            >
              <ArrowUpCircle className="w-4 h-4" />
              <span>Sangria (Retirada)</span>
            </button>
            <button
              type="button"
              onClick={() => setMovementType('suprimento')}
              className={`py-2.5 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 border transition cursor-pointer ${
                movementType === 'suprimento'
                  ? 'bg-emerald-500/20 border-emerald-500 text-emerald-300'
                  : 'bg-slate-950 border-slate-800 text-slate-400'
              }`}
            >
              <ArrowDownCircle className="w-4 h-4" />
              <span>Suprimento (Entrada)</span>
            </button>
          </div>

          <div>
            <label className="block text-xs text-slate-400 mb-1">Valor (R$)</label>
            <input
              type="number"
              step="0.01"
              min="0.01"
              required
              value={movementAmount}
              onChange={(e) => setMovementAmount(e.target.value)}
              placeholder="0,00"
              className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-sm font-bold text-white outline-none focus:border-indigo-500"
            />
          </div>

          <div>
            <label className="block text-xs text-slate-400 mb-1">Motivo / Observação</label>
            <input
              type="text"
              value={movementReason}
              onChange={(e) => setMovementReason(e.target.value)}
              placeholder="Ex: Pagamento entregador / Troco"
              className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-sm text-white outline-none focus:border-indigo-500"
            />
          </div>

          <button
            type="submit"
            className="w-full py-3 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs rounded-xl transition cursor-pointer"
          >
            Confirmar Lançamento
          </button>
        </form>

        {/* Histórico de Movimentações do Turno */}
        <div className="lg:col-span-7 bg-slate-900 border border-slate-800 rounded-2xl p-5">
          <h3 className="text-sm font-extrabold text-white mb-3">
            Movimentações do Turno ({movements.length})
          </h3>
          {movements.length === 0 ? (
            <p className="text-xs text-slate-500 py-8 text-center border border-dashed border-slate-800 rounded-xl">
              Nenhuma sangria ou suprimento registrado neste turno.
            </p>
          ) : (
            <div className="space-y-2 max-h-60 overflow-y-auto">
              {movements.map((mov) => (
                <div
                  key={mov.id}
                  className="flex items-center justify-between p-3 bg-slate-950 rounded-xl text-xs"
                >
                  <div>
                    <span
                      className={`font-bold uppercase text-[10px] px-2 py-0.5 rounded mr-2 ${
                        mov.type === 'sangria'
                          ? 'bg-rose-500/20 text-rose-400'
                          : 'bg-emerald-500/20 text-emerald-400'
                      }`}
                    >
                      {mov.type}
                    </span>
                    <span className="text-slate-200 font-semibold">{mov.reason}</span>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      {new Date(mov.createdAt).toLocaleTimeString('pt-BR')} • {mov.user}
                    </p>
                  </div>
                  <span
                    className={`font-mono font-black ${
                      mov.type === 'sangria' ? 'text-rose-400' : 'text-emerald-400'
                    }`}
                  >
                    {mov.type === 'sangria' ? '-' : '+'} {formatBRL(mov.amount)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Modal de Conferência e Fechamento de Caixa */}
      {showCloseModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-3xl max-w-md w-full p-6 space-y-5 shadow-2xl">
            <h3 className="text-lg font-black text-white">Fechamento de Turno</h3>

            <div className="bg-slate-950 border border-slate-800 rounded-2xl p-4 space-y-2 text-xs">
              <div className="flex justify-between text-slate-400">
                <span>Fundo Inicial:</span>
                <span className="text-white font-bold">{formatBRL(initialCash)}</span>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>(+) Vendas em Dinheiro:</span>
                <span className="text-emerald-400 font-bold">{formatBRL(cashSales)}</span>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>(+) Suprimentos:</span>
                <span className="text-emerald-400 font-bold">{formatBRL(totalSuprimentos)}</span>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>(-) Sangrias:</span>
                <span className="text-rose-400 font-bold">{formatBRL(totalSangrias)}</span>
              </div>
              <div className="border-t border-slate-800 pt-2 flex justify-between text-sm font-black text-white">
                <span>Saldo Esperado na Gaveta:</span>
                <span className="text-indigo-400">{formatBRL(expectedDrawerCash)}</span>
              </div>
              <div className="flex justify-between text-[11px] text-slate-400 pt-1">
                <span>Total Geral Vendido (Todos os meios):</span>
                <span>{formatBRL(totalGeneralSales)}</span>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-slate-300 mb-1.5">
                Valor Contado na Gaveta (R$)
              </label>
              <input
                type="number"
                step="0.01"
                value={countedCash}
                onChange={(e) => setCountedCash(e.target.value)}
                placeholder="Digite o valor contado em dinheiro"
                className="w-full px-4 py-3 bg-slate-950 border border-slate-700 rounded-xl text-base font-black text-white outline-none focus:border-indigo-500"
              />
              {countedCash !== '' && (
                <div className="mt-2 flex items-center gap-1.5 text-xs font-bold">
                  {Number(countedCash) - expectedDrawerCash === 0 ? (
                    <span className="text-emerald-400 flex items-center gap-1">
                      <CheckCircle2 className="w-4 h-4" /> Caixa batido perfeitamente!
                    </span>
                  ) : (
                    <span className="text-amber-400 flex items-center gap-1">
                      <AlertTriangle className="w-4 h-4" /> Diferença:{' '}
                      {formatBRL(Number(countedCash) - expectedDrawerCash)}
                    </span>
                  )}
                </div>
              )}
            </div>

            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowCloseModal(false)}
                className="flex-1 py-3 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs rounded-xl cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="py-3 px-4 bg-slate-800 hover:bg-slate-700 text-indigo-300 font-bold text-xs rounded-xl flex items-center gap-1.5 cursor-pointer"
                title="Imprimir Resumo Térmico"
              >
                <Printer className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={handleConfirmClose}
                className="flex-1 py-3 bg-rose-600 hover:bg-rose-500 text-white font-extrabold text-xs rounded-xl cursor-pointer"
              >
                Encerrar Turno
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}