import { History, CheckCircle, XCircle } from 'lucide-react';
import { useStore } from '../contexts/StoreContext';

export default function Historico() {
  const { sales } = useStore();

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
          <History className="w-5 h-5 text-indigo-600" /> Histórico de Vendas
        </h2>
        <span className="text-xs font-semibold text-slate-500">
          {sales.length} registros encontrados
        </span>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        <table className="w-full text-left border-collapse">
          <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
            <tr>
              <th className="py-3 px-4">Data / Hora</th>
              <th className="py-3 px-4">Pagamento</th>
              <th className="py-3 px-4 text-right">Desconto</th>
              <th className="py-3 px-4 text-right">Total</th>
              <th className="py-3 px-4 text-center">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-sm">
            {sales.length === 0 ? (
              <tr>
                <td colSpan="5" className="py-8 text-center text-slate-400">
                  Nenhuma venda registrada ainda para esta loja.
                </td>
              </tr>
            ) : (
              sales.map((sale) => (
                <tr key={sale.id} className="hover:bg-slate-50">
                  <td className="py-3 px-4 text-slate-700 font-mono text-xs">
                    {new Date(sale.created_at).toLocaleString('pt-BR')}
                  </td>
                  <td className="py-3 px-4 font-semibold text-slate-800">
                    {sale.payment_method}
                  </td>
                  <td className="py-3 px-4 text-right font-mono text-slate-500">
                    R$ {Number(sale.discount || 0).toFixed(2)}
                  </td>
                  <td className="py-3 px-4 text-right font-mono font-bold text-slate-900">
                    R$ {Number(sale.total).toFixed(2)}
                  </td>
                  <td className="py-3 px-4 text-center">
                    {sale.status === 'canceled' ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-rose-100 text-rose-700">
                        <XCircle className="w-3.5 h-3.5" /> Cancelada
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-700">
                        <CheckCircle className="w-3.5 h-3.5" /> Concluída
                      </span>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}