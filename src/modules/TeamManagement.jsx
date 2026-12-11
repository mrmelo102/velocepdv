// src/modules/TeamManagement.jsx
import { useState } from 'react';
import { Users, UserPlus, Shield, Trash2, Sparkles, Lock } from 'lucide-react';

export default function TeamManagement({
  users = [], // [{ id, name, email, role: 'admin' | 'operador', active: true }]
  onAddUser,
  onRemoveUser,
  permissions, // Retorno de getPermissions(planId, roleId)
  whatsappSupportNumber = '5592999999999',
}) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('operador');

  const canAddMore = permissions.isPro && users.length < permissions.maxUsers;

  const handleCreate = (e) => {
    e.preventDefault();
    if (!canAddMore) return;
    onAddUser({
      id: Date.now(),
      name,
      email,
      password,
      role,
      active: true,
      createdAt: new Date().toISOString(),
    });
    setName('');
    setEmail('');
    setPassword('');
    setRole('operador');
  };

  const upgradeLink = `https://wa.me/${whatsappSupportNumber.replace(/\D/g, '')}?text=${encodeURIComponent(
    'Olá! Gostaria de fazer upgrade da minha loja para o Plano Profissional do VelocePDV para liberar múltiplos operadores e exportação de relatórios.'
  )}`;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-black text-white flex items-center gap-2">
            <Users className="w-5 h-5 text-indigo-400" />
            <span>Equipe & Operadores de Caixa</span>
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Gerencie quem pode acessar o caixa da loja e defina permissões de segurança.
          </p>
        </div>

        <span className="px-3.5 py-1.5 rounded-xl bg-slate-900 border border-slate-800 text-xs font-bold text-slate-300">
          {permissions.plan.name} • {users.length}/{permissions.maxUsers} usuário(s)
        </span>
      </div>

      {/* Banner de Upgrade se estiver no Plano Essencial */}
      {!permissions.isPro && (
        <div className="bg-linear-to-r from-indigo-950 to-slate-900 border border-indigo-500/40 rounded-2xl p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-500/20 text-indigo-400 flex items-center justify-center shrink-0">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-extrabold text-white flex items-center gap-1.5">
                <span>Multi-Acesso exclusivo do Plano Profissional</span>
                <Sparkles className="w-4 h-4 text-amber-400" />
              </h3>
              <p className="text-xs text-slate-300 mt-1">
                No Plano Essencial você utiliza 1 acesso único. Faça upgrade para cadastrar operadores de caixa sem revelar seu lucro líquido e acompanhar tudo pelo celular.
              </p>
            </div>
          </div>

          <a
            href={upgradeLink}
            target="_blank"
            rel="noreferrer"
            className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-xs rounded-xl shrink-0 transition"
          >
            Fazer Upgrade Agora
          </a>
        </div>
      )}

      {/* Formulário de Novo Operador (Liberado no Plano Profissional) */}
      {permissions.isPro && (
        <form
          onSubmit={handleCreate}
          className="bg-slate-900 border border-slate-800 rounded-2xl p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end"
        >
          <div>
            <label className="block text-[11px] font-bold uppercase text-slate-400 mb-1">
              Nome do Operador
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ex: Maria Caixa"
              className="w-full px-3 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white outline-none focus:border-indigo-500"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase text-slate-400 mb-1">
              E-mail de Login
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="caixa@loja.com"
              className="w-full px-3 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white outline-none focus:border-indigo-500"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase text-slate-400 mb-1">
              Senha Inicial
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="******"
              className="w-full px-3 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white outline-none focus:border-indigo-500"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase text-slate-400 mb-1">
              Nível de Acesso
            </label>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className="w-full px-3 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white outline-none focus:border-indigo-500"
            >
              <option value="operador">Operador de Caixa (Restrito)</option>
              <option value="admin">Gerente / Sócio (Total)</option>
            </select>
          </div>

          <button
            type="submit"
            disabled={!canAddMore}
            className="w-full py-2.5 px-4 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 transition cursor-pointer"
          >
            <UserPlus className="w-4 h-4" />
            <span>Cadastrar</span>
          </button>
        </form>
      )}

      {/* Lista de Usuários da Loja */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">
        <div className="divide-y divide-slate-800">
          {users.map((u) => (
            <div
              key={u.id}
              className="p-4 flex items-center justify-between gap-4 hover:bg-slate-800/40 transition"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-slate-800 flex items-center justify-center font-black text-indigo-400">
                  {u.name?.[0]?.toUpperCase() || 'U'}
                </div>
                <div>
                  <p className="text-sm font-bold text-white flex items-center gap-2">
                    <span>{u.name}</span>
                    <span
                      className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase ${
                        u.role === 'admin'
                          ? 'bg-indigo-500/20 text-indigo-300'
                          : 'bg-slate-800 text-slate-300'
                      }`}
                    >
                      {u.role === 'admin' ? 'Admin' : 'Operador'}
                    </span>
                  </p>
                  <p className="text-xs text-slate-400">{u.email}</p>
                </div>
              </div>

              {u.role !== 'admin' && permissions.canManageTeam && (
                <button
                  type="button"
                  onClick={() => onRemoveUser(u.id)}
                  className="p-2 text-slate-500 hover:text-rose-400 transition cursor-pointer"
                  title="Remover operador"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Legenda de Segurança */}
      <div className="bg-slate-950 border border-slate-800 rounded-2xl p-4 flex items-start gap-3 text-xs text-slate-400">
        <Shield className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
        <p>
          <strong className="text-slate-200">Proteção de Dados Financeiros:</strong> Contas com perfil{' '}
          <span className="text-slate-200">Operador de Caixa</span> realizam vendas, abrem/fecham turno e imprimem cupons, mas não visualizam o lucro líquido nem alteram preços de custo.
        </p>
      </div>
    </div>
  );
}