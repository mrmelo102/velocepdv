import { useState, useEffect, useCallback } from 'react';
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
import { Wallet, Users, FileSpreadsheet, Lock } from 'lucide-react';

function MainLayout() {
  const { currentStore, loading, userEmail, isSuperAdmin } = useStore();
  const [activeTab, setActiveTab] = useState(null);

  // Estados do Turno de Caixa e Equipe vinculados à loja ativa
  const [registerSession, setRegisterSession] = useState(null);
  const [teamUsers, setTeamUsers] = useState([]);
  const [exportingCsv, setExportingCsv] = useState(false);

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

  // SINCRONIZAÇÃO AUTOMÁTICA: Busca no Supabase as vendas feitas desde a abertura do turno
  const syncTurnSales = useCallback(async () => {
    if (!currentStore?.id || !registerSession?.isOpen || !registerSession?.openedAt) {
      return;
    }

    try {
      const { data, error } = await supabase
        .from('sales')
        .select('payment_method, total_amount, total, created_at')
        .eq('store_id', currentStore.id)
        .gte('created_at', registerSession.openedAt);

      if (error) throw error;

      const totals = { Dinheiro: 0, PIX: 0, Cartao: 0 };

      (data || []).forEach((sale) => {
        const val = Number(sale.total_amount ?? sale.total ?? 0);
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
      });

      setRegisterSession((prev) => {
        if (!prev || !prev.isOpen) return prev;
        const updated = {
          ...prev,
          salesTotalByMethod: totals,
        };
        localStorage.setItem(
          `veloce_cash_${currentStore.id}`,
          JSON.stringify(updated)
        );
        return updated;
      });
    } catch (err) {
      console.error('Erro ao sincronizar vendas do turno:', err);
    }
  }, [currentStore?.id, registerSession?.isOpen, registerSession?.openedAt]);

  // Atualiza os valores automaticamente sempre que entrar na aba "caixa" ou voltar do PDV
  useEffect(() => {
    if (activeTab === 'caixa' && registerSession?.isOpen) {
      syncTurnSales();
    }
  }, [activeTab, registerSession?.isOpen, syncTurnSales]);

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

  // Busca vendas da loja no Supabase e exporta para Excel (.CSV)
  const handleExportStoreSales = async () => {
    if (!currentStore?.id || !permissions.canExportReports) return;
    setExportingCsv(true);
    try {
      const { data, error } = await supabase
        .from('sales')
        .select('*')
        .eq('store_id', currentStore.id)
        .order('created_at', { ascending: false });

      if (error) throw error;

      const formattedSales = (data || []).map((s) => ({
        id: s.id?.toString().slice(0, 8),
        createdAt: s.created_at,
        operatorName: s.operator_email || userEmail,
        paymentMethod: s.payment_method || 'Dinheiro',
        items: s.items || [],
        itemsCount: s.items_count || (Array.isArray(s.items) ? s.items.length : 1),
        total: s.total_amount ?? s.total ?? 0,
        totalCost: s.total_cost ?? 0,
      }));

      exportSalesToExcel(
        formattedSales,
        currentStore.trade_name || 'VelocePDV',
        permissions.canViewProfit
      );
    } catch (err) {
      alert('Erro ao exportar relatório: ' + err.message);
    } finally {
      setExportingCsv(false);
    }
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
              {activeTab === 'historico' && (
                <>
                  {permissions.canExportReports ? (
                    <button
                      type="button"
                      disabled={exportingCsv}
                      onClick={handleExportStoreSales}
                      className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 transition cursor-pointer"
                    >
                      <FileSpreadsheet className="w-4 h-4" />
                      <span>
                        {exportingCsv ? 'Exportando...' : 'Exportar Excel (.CSV)'}
                      </span>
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
                    : registerSession?.isOpen
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                    : 'bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100'
                }`}
              >
                <Wallet className="w-4 h-4" />
                <span>
                  {registerSession?.isOpen ? 'Caixa Aberto' : 'Abrir Caixa'}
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
                  registerSession={registerSession}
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
                    registerSession={registerSession}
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