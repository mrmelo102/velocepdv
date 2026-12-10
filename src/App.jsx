import { useState, useEffect } from 'react';
import { supabase } from './lib/supabase';
import { StoreProvider, useStore } from './contexts/StoreContext';
import Sidebar from './components/layout/Sidebar';
import Login from './pages/Login';
import PdvCaixa from './pages/PdvCaixa';
import Dashboard from './pages/Dashboard';
import Produtos from './pages/Produtos';
import Historico from './pages/Historico';
import ClientesAdmin from './pages/ClientesAdmin';
import AdminDashboard from './pages/AdminDashboard';

function MainLayout() {
  const { currentStore, loading, userEmail, isSuperAdmin } = useStore();
  const [activeTab, setActiveTab] = useState(null);

  useEffect(() => {
    if (!loading) {
      setActiveTab(isSuperAdmin ? 'admin-dashboard' : 'pdv');
    }
  }, [loading, isSuperAdmin]);

  const titles = {
    'admin-dashboard': 'Dashboard da Carteira de Clientes',
    clientes: 'Cadastro & Gestão de Clientes',
    pdv: 'Frente de Caixa (PDV)',
    dashboard: 'Dashboard & Fluxo de Vendas',
    produtos: 'Catálogo de Produtos & Estoque',
    historico: 'Histórico de Vendas & Cupons',
  };

  if (loading || !activeTab) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center text-white text-sm font-semibold">
        Carregando ambiente VelocePDV...
      </div>
    );
  }

  // Bloqueio automático caso você suspenda o cliente no painel Admin
  if (!isSuperAdmin && currentStore && currentStore.plan_status === 'inactive') {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center p-6">
        <div className="bg-white max-w-md w-full rounded-2xl p-6 text-center space-y-4">
          <h2 className="text-lg font-extrabold text-rose-600">Acesso Temporariamente Suspenso</h2>
          <p className="text-sm text-slate-600">
            A licença da loja <strong>{currentStore.trade_name}</strong> encontra-se inativa. Entre em contato com o suporte VelocePDV para regularizar.
          </p>
          <button
            type="button"
            onClick={() => supabase.auth.signOut()}
            className="px-5 py-2.5 bg-slate-900 text-white text-xs font-bold rounded-xl cursor-pointer"
          >
            Sair
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex bg-slate-100 text-slate-900">
      <Sidebar activeTab={activeTab} setActiveTab={setActiveTab} />

      <main className="flex-1 flex flex-col min-w-0 h-screen overflow-hidden">
        <header className="bg-white border-b border-slate-200 px-6 py-3.5 flex items-center justify-between shrink-0">
          <div>
            <h2 className="text-lg font-extrabold text-slate-900 leading-tight">
              {titles[activeTab] || 'VelocePDV'}
            </h2>
            <p className="text-xs text-slate-500">
              {isSuperAdmin ? (
                <>Administrador SaaS • {userEmail}</>
              ) : (
                <>
                  Loja: <strong>{currentStore?.trade_name || 'Sem loja vinculada'}</strong> • Operador: {userEmail}
                </>
              )}
            </p>
          </div>

          {isSuperAdmin && (
            <span className="px-3 py-1 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 text-xs font-bold">
              Painel Super Admin
            </span>
          )}
        </header>

        <div className="flex-1 p-5 overflow-y-auto">
          {isSuperAdmin ? (
            <>
              {activeTab === 'admin-dashboard' && (
                <AdminDashboard onNavigateClients={() => setActiveTab('clientes')} />
              )}
              {activeTab === 'clientes' && <ClientesAdmin />}
            </>
          ) : (
            <>
              {activeTab === 'pdv' && <PdvCaixa />}
              {activeTab === 'dashboard' && <Dashboard />}
              {activeTab === 'produtos' && <Produtos />}
              {activeTab === 'historico' && <Historico />}
            </>
          )}
        </div>
      </main>
    </div>
  );
}

export default function App() {
  const [session, setSession] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setAuthLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
    });

    return () => subscription.unsubscribe();
  }, []);

  if (authLoading) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center text-white text-sm font-semibold">
        Verificando acesso...
      </div>
    );
  }

  if (!session) {
    return <Login />;
  }

  return (
    <StoreProvider>
      <MainLayout />
    </StoreProvider>
  );
}