import { useState } from 'react';
import {
  Store,
  ScanBarcode,
  LayoutDashboard,
  Package,
  History,
  LogOut,
  ChevronLeft,
  ChevronRight,
  Users,
  PieChart,
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useStore } from '../../contexts/StoreContext';

export default function Sidebar({ activeTab, setActiveTab }) {
  const { stores, currentStore, setCurrentStore, isSuperAdmin } = useStore();
  const [collapsed, setCollapsed] = useState(false);

  const adminMenuItems = [
    { id: 'admin-dashboard', label: 'Dashboard Carteira', icon: PieChart },
    { id: 'clientes', label: 'Cadastro de Clientes', icon: Users },
  ];

  const clientMenuItems = [
    { id: 'pdv', label: 'Frente de Caixa (PDV)', icon: ScanBarcode },
    { id: 'dashboard', label: 'Dashboard & Fluxo', icon: LayoutDashboard },
    { id: 'produtos', label: 'Produtos & Estoque', icon: Package },
    { id: 'historico', label: 'Histórico de Vendas', icon: History },
  ];

  const menuItems = isSuperAdmin ? adminMenuItems : clientMenuItems;

  return (
    <aside
      className={`${
        collapsed ? 'w-20' : 'w-64'
      } bg-slate-950 text-slate-300 flex flex-col justify-between border-r border-slate-900 shrink-0 select-none transition-all duration-300 relative`}
    >
      {/* Seta para Recolher / Expandir */}
      <button
        type="button"
        onClick={() => setCollapsed(!collapsed)}
        title={collapsed ? 'Expandir menu' : 'Recolher menu'}
        className="absolute -right-3 top-6 z-20 w-6 h-6 bg-slate-900 hover:bg-indigo-600 text-slate-300 hover:text-white border border-slate-700 hover:border-indigo-500 rounded-full flex items-center justify-center shadow-md transition cursor-pointer"
      >
        {collapsed ? <ChevronRight className="w-3.5 h-3.5" /> : <ChevronLeft className="w-3.5 h-3.5" />}
      </button>

      <div>
        {/* Cabeçalho com Logo do SaaS (Admin) ou Logo da Loja (Cliente) */}
        <div
          className={`p-5 flex items-center ${
            collapsed ? 'justify-center' : 'gap-3'
          } border-b border-slate-900`}
        >
          {!isSuperAdmin && currentStore?.logo_url ? (
            <img
              src={currentStore.logo_url}
              alt={currentStore.trade_name}
              className="w-10 h-10 rounded-xl object-cover bg-white border border-slate-800 shrink-0"
            />
          ) : (
            <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center text-white font-black text-lg shadow-lg shadow-indigo-600/30 shrink-0">
              {isSuperAdmin
                ? 'V'
                : (currentStore?.trade_name || currentStore?.name || 'V')[0].toUpperCase()}
            </div>
          )}

          {!collapsed && (
            <div className="overflow-hidden">
              <h1 className="text-white font-extrabold text-base leading-tight truncate">
                {isSuperAdmin ? 'VelocePDV' : currentStore?.trade_name || 'VelocePDV'}
              </h1>
              <span className="text-[11px] text-indigo-400 font-medium block truncate">
                {isSuperAdmin ? 'Gestão de Carteira SaaS' : 'Sistema VelocePDV'}
              </span>
            </div>
          )}
        </div>

        {/* Seletor de Unidade apenas se o Cliente tiver mais de 1 filial */}
        {!isSuperAdmin && stores.length > 1 && (
          <div className="p-4 border-b border-slate-900 space-y-2">
            {collapsed ? (
              <div
                title={`Unidade ativa: ${currentStore?.trade_name || currentStore?.name}`}
                className="w-10 h-10 mx-auto bg-slate-900 border border-slate-800 rounded-xl flex items-center justify-center text-indigo-400"
              >
                <Store className="w-4 h-4" />
              </div>
            ) : (
              <>
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                  <Store className="w-3.5 h-3.5 text-indigo-400" /> Unidade / Filial
                </label>
                <select
                  value={currentStore?.id || ''}
                  onChange={(e) => {
                    const selected = stores.find((s) => s.id === e.target.value);
                    if (selected) setCurrentStore(selected);
                  }}
                  className="w-full bg-slate-900 border border-slate-800 text-white text-xs font-semibold rounded-xl px-3 py-2.5 outline-none focus:border-indigo-500 cursor-pointer"
                >
                  {stores.map((store) => (
                    <option key={store.id} value={store.id}>
                      {store.trade_name || store.name}
                    </option>
                  ))}
                </select>
              </>
            )}
          </div>
        )}

        {/* Navegação Exclusiva por Perfil */}
        <nav className="p-3 space-y-1.5">
          {menuItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                title={collapsed ? item.label : undefined}
                className={`w-full flex items-center ${
                  collapsed ? 'justify-center px-0' : 'gap-3 px-3.5'
                } py-3 rounded-xl text-sm font-semibold transition cursor-pointer ${
                  isActive
                    ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20'
                    : 'text-slate-400 hover:bg-slate-900 hover:text-slate-200'
                }`}
              >
                <Icon className="w-5 h-5 shrink-0" />
                {!collapsed && <span className="truncate">{item.label}</span>}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Rodapé */}
      <div className="p-4 border-t border-slate-900">
        <button
          type="button"
          onClick={() => supabase.auth.signOut()}
          title="Sair do Sistema"
          className={`w-full ${
            collapsed ? 'mb-2 px-0 justify-center' : 'mb-3 px-3 justify-center gap-2'
          } py-2.5 rounded-xl bg-slate-900 hover:bg-rose-600/20 text-slate-300 hover:text-rose-400 border border-slate-800 hover:border-rose-500/30 text-xs font-semibold flex items-center transition cursor-pointer`}
        >
          <LogOut className="w-4 h-4 shrink-0" />
          {!collapsed && <span>Sair do Sistema</span>}
        </button>

        <div
          title="Sistema Conectado • Supabase Cloud"
          className="flex items-center justify-center gap-1.5 text-[11px] text-slate-500"
        >
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shrink-0" />
          {!collapsed && <span className="truncate">Sistema Conectado • Cloud</span>}
        </div>
      </div>
    </aside>
  );
}