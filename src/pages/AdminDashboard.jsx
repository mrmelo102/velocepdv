import {
  Users,
  CheckCircle2,
  Activity,
  Store,
  AlertCircle,
  Clock,
  ArrowUpRight,
} from 'lucide-react';
import { useStore } from '../contexts/StoreContext';

export default function AdminDashboard({ onNavigateClients }) {
  const { stores, allSalesSummary } = useStore();

  const totalClients = stores.length;
  const activeContracts = stores.filter((s) => (s.plan_status || 'active') === 'active').length;
  const inactiveContracts = totalClients - activeContracts;

  // Mapeia uso real do sistema por loja (última venda e total de operações)
  const storeUsageList = stores.map((store) => {
    const storeSales = allSalesSummary.filter((sale) => sale.store_id === store.id);
    const lastSale = storeSales[0] || null;
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    const isUsingRecently =
      lastSale && new Date(lastSale.created_at) >= sevenDaysAgo;

    return {
      ...store,
      totalOperations: storeSales.length,
      lastSaleDate: lastSale?.created_at || null,
      isUsingRecently,
    };
  });

  const operatingStoresCount = storeUsageList.filter((s) => s.totalOperations > 0).length;

  const formatDateTime = (iso) => {
    if (!iso) return 'Nenhuma venda registrada';
    return new Date(iso).toLocaleString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <div className="space-y-6">
      {/* Cards de Métricas da Carteira SaaS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold uppercase text-slate-500">Carteira Total</span>
            <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <Users className="w-5 h-5" />
            </div>
          </div>
          <p className="text-3xl font-black text-slate-900">{totalClients}</p>
          <p className="text-xs text-slate-500 mt-1">Lojas cadastradas no VelocePDV</p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold uppercase text-slate-500">Planos Ativos</span>
            <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <CheckCircle2 className="w-5 h-5" />
            </div>
          </div>
          <p className="text-3xl font-black text-emerald-600">{activeContracts}</p>
          <p className="text-xs text-slate-500 mt-1">
            {inactiveContracts > 0 ? `${inactiveContracts} suspenso(s)` : '100% da carteira ativa'}
          </p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold uppercase text-slate-500">Em Operação (Uso Real)</span>
            <div className="w-9 h-9 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center">
              <Activity className="w-5 h-5" />
            </div>
          </div>
          <p className="text-3xl font-black text-slate-900">{operatingStoresCount}</p>
          <p className="text-xs text-slate-500 mt-1">Lojas que já registraram vendas no PDV</p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold uppercase text-slate-500">Ação Rápida</span>
            <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
              <Store className="w-5 h-5" />
            </div>
          </div>
          <div>
            <p className="text-xs text-slate-600 mb-3">
              Fechou uma nova venda? Cadastre o cliente e envie o acesso.
            </p>
            <button
              type="button"
              onClick={onNavigateClients}
              className="w-full py-2 px-3 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl flex items-center justify-center gap-1.5 transition cursor-pointer"
            >
              <span>Novo Cliente</span>
              <ArrowUpRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Monitoramento de Uso da Carteira */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-extrabold text-slate-900">
              Monitoramento de Clientes & Uso do Sistema
            </h3>
            <p className="text-xs text-slate-500">
              Acompanhe quais empresas estão operando no PDV e a última atividade registrada
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
              <tr>
                <th className="py-3 px-5">Cliente / Empresa</th>
                <th className="py-3 px-4">Responsável & Contato</th>
                <th className="py-3 px-4">Atividade no PDV</th>
                <th className="py-3 px-4">Última Operação</th>
                <th className="py-3 px-5 text-right">Status do Plano</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {storeUsageList.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-slate-400 text-sm">
                    Nenhum cliente cadastrado na sua carteira ainda.
                  </td>
                </tr>
              ) : (
                storeUsageList.map((client) => {
                  const isActive = (client.plan_status || 'active') === 'active';
                  return (
                    <tr key={client.id} className="hover:bg-slate-50">
                      <td className="py-3.5 px-5">
                        <div className="flex items-center gap-3">
                          {client.logo_url ? (
                            <img
                              src={client.logo_url}
                              alt={client.trade_name}
                              className="w-10 h-10 rounded-xl object-cover border border-slate-200 bg-white shrink-0"
                            />
                          ) : (
                            <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 font-black text-sm flex items-center justify-center shrink-0">
                              {(client.trade_name || client.name || 'L')[0].toUpperCase()}
                            </div>
                          )}
                          <div>
                            <p className="font-bold text-slate-900">
                              {client.trade_name || client.name}
                            </p>
                            <p className="text-xs font-mono text-slate-500">
                              {client.owner_email || 'Sem e-mail'}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <p className="font-medium text-slate-700">{client.owner_name || '—'}</p>
                        <p className="text-xs font-mono text-slate-400">{client.phone || '—'}</p>
                      </td>

                      <td className="py-3.5 px-4">
                        {client.totalOperations > 0 ? (
                          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-sky-700 bg-sky-50 px-2.5 py-1 rounded-lg">
                            <Activity className="w-3.5 h-3.5" />
                            {client.totalOperations} venda(s)
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700 bg-amber-50 px-2.5 py-1 rounded-lg">
                            <AlertCircle className="w-3.5 h-3.5" />
                            Aguardando 1º uso
                          </span>
                        )}
                      </td>

                      <td className="py-3.5 px-4 text-xs text-slate-500">
                        <div className="flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5 text-slate-400" />
                          <span>{formatDateTime(client.lastSaleDate)}</span>
                        </div>
                      </td>

                      <td className="py-3.5 px-5 text-right">
                        {isActive ? (
                          <span className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 font-bold text-xs">
                            Ativo
                          </span>
                        ) : (
                          <span className="px-2.5 py-1 rounded-lg bg-rose-50 text-rose-700 font-bold text-xs">
                            Suspenso
                          </span>
                        )}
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