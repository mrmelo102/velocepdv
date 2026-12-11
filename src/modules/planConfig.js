// src/modules/planConfig.js

export const PLANS = {
  essencial: {
    id: 'essencial',
    name: 'Plano Essencial',
    maxUsers: 1, // Apenas o dono/operador principal
    canExportReports: false,
    canManageTeam: false,
    canRemoteMonitor: false,
  },
  profissional: {
    id: 'profissional',
    name: 'Plano Profissional',
    maxUsers: 10, // Dono + caixas/gerentes
    canExportReports: true,
    canManageTeam: true,
    canRemoteMonitor: true,
  },
};

export const ROLES = {
  admin: {
    id: 'admin',
    label: 'Proprietário / Admin',
    canViewProfit: true,
    canEditProducts: true,
    canDeleteSales: true,
    canManageTeam: true,
    canExport: true,
    canManageCashRegister: true,
  },
  operador: {
    id: 'operador',
    label: 'Operador de Caixa',
    canViewProfit: false, // Operador não vê margem/lucro líquido
    canEditProducts: false, // Operador não altera preços ou estoque manual
    canDeleteSales: false, // Operador não apaga histórico
    canManageTeam: false,
    canExport: false,
    canManageCashRegister: true, // Pode abrir/fechar turno e registrar sangria
  },
};

/**
 * Retorna as permissões consolidadas cruzando o Plano da Loja e o Cargo do Usuário
 */
export function getPermissions(planId = 'essencial', roleId = 'admin') {
  const plan = PLANS[planId] || PLANS.essencial;
  const role = ROLES[roleId] || ROLES.operador;

  return {
    plan,
    role,
    canViewProfit: role.canViewProfit,
    canEditProducts: role.canEditProducts,
    canDeleteSales: role.canDeleteSales,
    canManageTeam: role.canManageTeam && plan.canManageTeam,
    canExportReports: role.canExport && plan.canExportReports,
    maxUsers: plan.maxUsers,
    isPro: plan.id === 'profissional',
  };
}