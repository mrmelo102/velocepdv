import { useState, useEffect, useMemo } from 'react';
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

// Importação dos novos módulos
import { getPermissions } from './modules/planConfig';
import { exportSalesToExcel } from './modules/exportReports';
import CashRegisterControl from './modules/CashRegisterControl';
import TeamManagement from './modules/TeamManagement';
import { Wallet, Users, FileSpreadsheet, Lock, RefreshCw } from 'lucide-react';

function MainLayout() {
  const { currentStore, sales, refreshData, loading, userEmail, isSuperAdmin } = useStore();
  const [activeTab, setActiveTab] = useState(null);
  const [syncing, setSyncing] = useState(false);

  // Estados do Turno de Caixa e Equipe vinculados à loja ativa
  const [registerSession, setRegisterSession] = useState(null);
  const [teamUsers, setTeamUsers] = useState([]);

  const storePlan =
    currentStore?.plan_type || currentStore?.plan || 'profissional';
  const currentUserRole =
    currentStore?.user_role ||
    teamUsers.find((u) => u.email?.toLowerCase() === userEmail?.toLowerCase())?.role ||
    'admin';

  const permissions = getPermissions(storePlan, currentUserRole);

  useEffect(() => {
    if (!loading) {
      setActiveTab(isSuperAdmin ? 'admin-dashboard' : 'pdv');
    }
  }, [loading, isSuperAdmin]);

  // Sempre que abrir a aba "caixa", força atualização das vendas do Supabase
  useEffect(() => {
    if (activeTab === 'caixa' && currentStore?.id && refreshData) {
      refreshData();
    }
  }, [activeTab, currentStore?.id]);

  // Carrega dados do Caixa e da Equipe da loja selecionada
  useEffect(() => {
    if (!currentStore?.id) return;

    const savedCash = localStorage.getItem(`veloce_cash_${currentStore.id}`);
    if (savedCash) {
      try {
        setRegisterSession(JSON.parse(savedCash));
      } catch {
        setRegisterSession(null);
      }
    } else {
      setRegisterSession(null);
    }

    const savedTeam = localStorage.getItem(`veloce_team_${currentStore.id}`);
    if (savedTeam) {
      try {
        setTeamUsers(JSON.parse(savedTeam));
      } catch {
        setTeamUsers([]);
      }
    } else {
      const initialAdmin = [
        {
          id: 1,
          name: currentStore.owner_name || 'Proprietário Principal',
          email: userEmail,
          role: 'admin',
          active: true,
        },
      ];
      setTeamUsers(initialAdmin);
    }
  }, [currentStore?.id, currentStore?.owner_name, userEmail]);

  // CALCULA EM TEMPO REAL AS VENDAS DO TURNO A PARTIR DO STORECONTEXT (sales)
  const liveRegisterSession = useMemo(() => {
    if (!registerSession) return null;
    if (!registerSession.isOpen) return registerSession;

    // Margem de 60 segundos para evitar diferença de relógio entre navegador e servidor
    const openedTime = new Date(registerSession.openedAt).getTime() - 60000;
    const totals = { Dinheiro: 0, PIX: 0, Cartao: 0 };

    (sales || []).forEach((sale) => {
      if (sale.status === 'canceled') return;

      const saleTime = new Date(sale.created_at).getTime();
      if (saleTime >= openedTime) {
        const val = Number(sale.total || 0);
        const method = String(sale.payment_method || '').toLowerCase();

        if (method.includes('pix')) {
          totals.PIX += val;
        } else if (
          method.includes('cart') ||
          method.includes('créd') ||
          method.includes('cred') ||
          method.includes('déb') ||
          method.includes('deb')
        ) {
          totals.Cartao += val;
        } else {
          totals.Dinheiro += val;
        }
      }
    });

    return {
      ...registerSession,
      salesTotalByMethod: totals,
    };
  }, [registerSession, sales]);

  const handleManualSync = async () => {
    if (!refreshData) return;
    setSyncing(true);
    await refreshData();
    setTimeout(() => setSyncing(false), 400);
  };

  // Funções de manipulação do Turno de Caixa
  const handleOpenRegister = (newSession) => {
    setRegisterSession(newSession);
    if (currentStore?.id) {
      localStorage.setItem(
        `veloce_cash_${currentStore.id}`,
        JSON.stringify(newSession)
      );
    }
  };

  const handleAddMovement = (movement) => {
    setRegisterSession((prev) => {
      if (!prev) return prev;
      const updated = {
        ...prev,
        movements: [movement, ...(prev.movements || [])],
      };
      if (currentStore?.id) {
        localStorage.setItem(
          `veloce_cash_${currentStore.id}`,
          JSON.stringify(updated)
        );
      }
      return updated;
    });
  };

  const handleCloseRegister = (closedSummary) => {
    setRegisterSession(closedSummary);
    if (currentStore?.id) {
      localStorage.setItem(
        `veloce_cash_${currentStore.id}`,
        JSON.stringify(closedSummary)
      );
      const historyKey = `veloce_cash_history_${currentStore.id}`;
      const prevHistory = JSON.parse(localStorage.getItem(historyKey) || '[]');
      localStorage.setItem(
        historyKey,
        JSON.stringify([closedSummary, ...prevHistory])
      );
    }
  };

  // Funções de manipulação da Equipe
  const handleAddTeamUser = (newUser) => {
    const updated = [...teamUsers, newUser];
    setTeamUsers(updated);
    if (currentStore?.id) {
      localStorage.setItem(
        `veloce_team_${currentStore.id}`,
        JSON.stringify(updated)
      );
    }
  };

  const handleRemoveTeamUser = (userId) => {
    const updated = teamUsers.filter((u) => u.id !== userId);
    setTeamUsers(updated);
    if (currentStore?.id) {
      localStorage.setItem(
        `veloce_team_${currentStore.id}`,
        JSON.stringify(updated)
      );
    }
  };

  // Exporta vendas reais do StoreContext para Excel (.CSV)
  const handleExportStoreSales = () => {
    if (!permissions.canExportReports) return;

    const validSales = (sales || []).filter((s) => s.status !== 'canceled');
    const formattedSales = validSales.map((s) => ({
      id: s.code || s.id?.toString().slice(0, 8),
      createdAt: s.created_at,
      operatorName: userEmail,
      paymentMethod: s.payment_method || 'Dinheiro',
      items: [],
      itemsCount: 1,
      total: Number(s.total || 0),
      totalCost: 0,
    }));

    exportSalesToExcel(
      formattedSales,
      currentStore?.trade_name || 'VelocePDV',
      permissions.canViewProfit
    );
  };

  const titles = {
    'admin-dashboard': 'Dashboard da Carteira de Clientes',
    clientes: 'Cadastro & Gestão de Clientes',
    pdv: 'Frente de Caixa (PDV)',
    dashboard: 'Dashboard & Fluxo de Vendas',
    produtos: 'Catálogo de Produtos & Estoque',
    historico: 'Histórico de Vendas & Cupons',
    caixa: 'Abertura, Sangria & Fechamento de Caixa',
    equipe: 'Equipe, Operadores & Plano da Loja',
  };

  if (loading || !activeTab) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center text-white text-sm font-semibold">
        Carregando ambiente VelocePDV...
      </div>
    );
  }

  if (!isSuperAdmin && currentStore && currentStore.plan_status === 'inactive') {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center p-6">
        <div className="bg-white max-w-md w-full rounded-2xl p-6 text-center space-y-4">
          <h2 className="text-lg font-extrabold text-rose-600">
            Acesso Temporariamente Suspenso
          </h2>
          <p className="text-sm text-slate-600">
            A licença da loja <strong>{currentStore.trade_name}</strong> encontra-se
            inativa. Entre em contato com o suporte VelocePDV para regularizar.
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
      <Sidebar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        permissions={permissions}
      />

      <main className="flex-1 flex flex-col min-w-0 h-screen overflow-hidden">
        <header className="bg-white border-b border-slate-200 px-6 py-3.5 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div>
            <h2 className="text-lg font-extrabold text-slate-900 leading-tight">
              {titles[activeTab] || 'VelocePDV'}
            </h2>
            <p className="text-xs text-slate-500">
              {isSuperAdmin ? (
                <>Administrador SaaS • {userEmail}</>
              ) : (
                <>
                  Loja: <strong>{currentStore?.trade_name || 'Sem loja vinculada'}</strong> •{' '}
                  Operador: {userEmail} ({permissions.role.label})
                </>
              )}
            </p>
          </div>

          {isSuperAdmin ? (
            <span className="px-3 py-1 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 text-xs font-bold">
              Painel Super Admin
            </span>
          ) : (
            <div className="flex items-center gap-2 flex-wrap">
              {activeTab === 'caixa' && (
                <button
                  type="button"
                  onClick={handleManualSync}
                  className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold flex items-center gap-1.5 transition cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`} />
                  <span>Atualizar Valores</span>
                </button>
              )}

              {activeTab === 'historico' && (
                <>
                  {permissions.canExportReports ? (
                    <button
                      type="button"
                      onClick={handleExportStoreSales}
                      className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 transition cursor-pointer"
                    >
                      <FileSpreadsheet className="w-4 h-4" />
                      <span>Exportar Excel (.CSV)</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setActiveTab('equipe')}
                      className="px-3 py-2 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                      title="Disponível no Plano Profissional"
                    >
                      <Lock className="w-3.5 h-3.5" />
                      <span>Exportar Excel (Plano Pro)</span>
                    </button>
                  )}
                </>
              )}

              <button
                type="button"
                onClick={() => setActiveTab('caixa')}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 border transition cursor-pointer ${
                  activeTab === 'caixa'
                    ? 'bg-indigo-600 text-white border-indigo-600'
                    : liveRegisterSession?.isOpen
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                    : 'bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100'
                }`}
              >
                <Wallet className="w-4 h-4" />
                <span>
                  {liveRegisterSession?.isOpen ? 'Caixa Aberto' : 'Abrir Caixa'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('equipe')}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 border transition cursor-pointer ${
                  activeTab === 'equipe'
                    ? 'bg-indigo-600 text-white border-indigo-600'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                <Users className="w-4 h-4" />
                <span>Equipe & Plano</span>
              </button>
            </div>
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
              {activeTab === 'pdv' && (
                <PdvCaixa
                  registerSession={liveRegisterSession}
                  permissions={permissions}
                />
              )}
              {activeTab === 'dashboard' && (
                <Dashboard permissions={permissions} />
              )}
              {activeTab === 'produtos' && (
                <Produtos permissions={permissions} />
              )}
              {activeTab === 'historico' && (
                <Historico permissions={permissions} />
              )}
              {activeTab === 'caixa' && (
                <div className="bg-slate-950 rounded-3xl p-6 text-slate-100">
                  <CashRegisterControl
                    registerSession={liveRegisterSession}
                    onOpenRegister={handleOpenRegister}
                    onAddMovement={handleAddMovement}
                    onCloseRegister={handleCloseRegister}
                    storeName={currentStore?.trade_name || 'MINHA LOJA'}
                    currentUserName={userEmail}
                  />
                </div>
              )}
              {activeTab === 'equipe' && (
                <div className="bg-slate-950 rounded-3xl p-6 text-slate-100">
                  <TeamManagement
                    users={teamUsers}
                    onAddUser={handleAddTeamUser}
                    onRemoveUser={handleRemoveTeamUser}
                    permissions={permissions}
                    whatsappSupportNumber="5592999999999"
                  />
                </div>
              )}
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