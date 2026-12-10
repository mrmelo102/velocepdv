import { useState } from 'react';
import { createClient } from '@supabase/supabase-js';
import {
  Users,
  Building2,
  Mail,
  Lock,
  User,
  Phone,
  FileText,
  MapPin,
  PlusCircle,
  CheckCircle2,
  Copy,
  Check,
  ImagePlus,
  Pencil,
  Trash2,
  X,
  Save,
} from 'lucide-react';
import { supabase, SUPABASE_URL, SUPABASE_ANON_KEY } from '../lib/supabase';
import { useStore } from '../contexts/StoreContext';

export default function ClientesAdmin() {
  const { stores, refreshStores } = useStore();
  const [saving, setSaving] = useState(false);
  const [createdInfo, setCreatedInfo] = useState(null);
  const [copied, setCopied] = useState(false);

  // Upload de logo no cadastro
  const [logoFile, setLogoFile] = useState(null);
  const [logoPreview, setLogoPreview] = useState('');

  // Modal de edição do cliente
  const [editingClient, setEditingClient] = useState(null);
  const [editLogoFile, setEditLogoFile] = useState(null);
  const [editLogoPreview, setEditLogoPreview] = useState('');
  const [updating, setUpdating] = useState(false);

  // Exclusão de cliente
  const [deletingId, setDeletingId] = useState(null);

  const [formData, setFormData] = useState({
    owner_name: '',
    owner_email: '',
    owner_password: '',
    trade_name: '',
    corporate_name: '',
    cnpj: '',
    state_registration: '',
    phone: '',
    address: '',
  });

  const formatCNPJ = (value) => {
    const digits = value.replace(/\D/g, '').slice(0, 14);
    return digits
      .replace(/^(\d{2})(\d)/, '$1.$2')
      .replace(/^(\d{2})\.(\d{3})(\d)/, '$1.$2.$3')
      .replace(/\.(\d{3})(\d)/, '.$1/$2')
      .replace(/(\d{4})(\d)/, '$1-$2');
  };

  const formatPhone = (value) => {
    const digits = value.replace(/\D/g, '').slice(0, 11);
    if (digits.length <= 10) {
      return digits
        .replace(/^(\d{2})(\d)/, '($1) $2')
        .replace(/(\d{4})(\d)/, '$1-$2');
    }
    return digits
      .replace(/^(\d{2})(\d)/, '($1) $2')
      .replace(/(\d{5})(\d)/, '$1-$2');
  };

  const uploadStoreLogo = async (file) => {
    if (!file) return null;
    const ext = file.name.split('.').pop();
    const fileName = `logo-${Date.now()}-${Math.random().toString(36).slice(2, 7)}.${ext}`;

    const { error: uploadError } = await supabase.storage
      .from('store-logos')
      .upload(fileName, file, { upsert: true });

    if (uploadError) throw uploadError;

    const { data } = supabase.storage.from('store-logos').getPublicUrl(fileName);
    return data.publicUrl;
  };

  const handleSelectNewLogo = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setLogoFile(file);
    setLogoPreview(URL.createObjectURL(file));
  };

  const handleRegisterClient = async (e) => {
    e.preventDefault();
    if (saving) return;

    if (formData.owner_password.length < 6) {
      alert('A senha de acesso do cliente deve ter no mínimo 6 caracteres.');
      return;
    }

    setSaving(true);
    setCreatedInfo(null);

    try {
      const cleanEmail = formData.owner_email.trim().toLowerCase();

      // 1. Faz upload da logo caso selecionada
      let uploadedLogoUrl = '';
      if (logoFile) {
        uploadedLogoUrl = await uploadStoreLogo(logoFile);
      }

      // 2. Cria usuário no Supabase Auth sem deslogar o Admin
      const tempSupabase = createClient(
        SUPABASE_URL.trim(),
        SUPABASE_ANON_KEY.trim(),
        {
          auth: {
            persistSession: false,
            autoRefreshToken: false,
            detectSessionInUrl: false,
          },
        }
      );

      const { error: authError } = await tempSupabase.auth.signUp({
        email: cleanEmail,
        password: formData.owner_password,
        options: {
          data: { full_name: formData.owner_name.trim() },
        },
      });

      if (authError && !authError.message.toLowerCase().includes('already registered')) {
        throw authError;
      }

      // 3. Salva a loja vinculada ao cliente
      const { error: storeError } = await supabase.from('stores').insert([
        {
          name: formData.trade_name.trim(),
          trade_name: formData.trade_name.trim(),
          corporate_name: formData.corporate_name.trim(),
          cnpj: formData.cnpj.trim(),
          state_registration: formData.state_registration.trim(),
          phone: formData.phone.trim(),
          address: formData.address.trim(),
          owner_name: formData.owner_name.trim(),
          owner_email: cleanEmail,
          logo_url: uploadedLogoUrl,
          plan_status: 'active',
        },
      ]);

      if (storeError) throw storeError;

      setCreatedInfo({
        storeName: formData.trade_name.trim(),
        ownerName: formData.owner_name.trim(),
        email: cleanEmail,
        password: formData.owner_password,
        url: window.location.origin,
      });

      setFormData({
        owner_name: '',
        owner_email: '',
        owner_password: '',
        trade_name: '',
        corporate_name: '',
        cnpj: '',
        state_registration: '',
        phone: '',
        address: '',
      });
      setLogoFile(null);
      setLogoPreview('');

      await refreshStores();
    } catch (err) {
      alert('Erro ao cadastrar cliente: ' + err.message);
    } finally {
      setSaving(false);
    }
  };

  const openEditModal = (client) => {
    setEditingClient({
      ...client,
      plan_status: client.plan_status || 'active',
    });
    setEditLogoFile(null);
    setEditLogoPreview(client.logo_url || '');
  };

  const handleUpdateClient = async (e) => {
    e.preventDefault();
    if (!editingClient || updating) return;

    setUpdating(true);
    try {
      let finalLogoUrl = editingClient.logo_url || '';
      if (editLogoFile) {
        finalLogoUrl = await uploadStoreLogo(editLogoFile);
      }

      const { error } = await supabase
        .from('stores')
        .update({
          name: editingClient.trade_name.trim(),
          trade_name: editingClient.trade_name.trim(),
          corporate_name: (editingClient.corporate_name || '').trim(),
          cnpj: (editingClient.cnpj || '').trim(),
          state_registration: (editingClient.state_registration || '').trim(),
          phone: (editingClient.phone || '').trim(),
          address: (editingClient.address || '').trim(),
          owner_name: (editingClient.owner_name || '').trim(),
          owner_email: (editingClient.owner_email || '').trim().toLowerCase(),
          plan_status: editingClient.plan_status,
          logo_url: finalLogoUrl,
        })
        .eq('id', editingClient.id);

      if (error) throw error;

      setEditingClient(null);
      await refreshStores();
    } catch (err) {
      alert('Erro ao atualizar cliente: ' + err.message);
    } finally {
      setUpdating(false);
    }
  };

  const handleDeleteClient = async (client) => {
    const storeName = client.trade_name || client.name || 'esta loja';
    const confirmed = window.confirm(
      `Tem certeza que deseja excluir "${storeName}" (${client.owner_email || 'sem e-mail'}) da sua carteira?\n\nEssa ação removerá a loja e todos os produtos e vendas vinculados a ela.`
    );

    if (!confirmed) return;

    setDeletingId(client.id);
    try {
      const { error } = await supabase
        .from('stores')
        .delete()
        .eq('id', client.id);

      if (error) throw error;

      await refreshStores();
    } catch (err) {
      alert('Erro ao excluir cliente: ' + err.message);
    } finally {
      setDeletingId(null);
    }
  };

  const copyAccessMessage = () => {
    if (!createdInfo) return;
    const text =
      `*Acesso Liberado - VelocePDV*\n\n` +
      `Olá, *${createdInfo.ownerName || 'Cliente'}*! O sistema da loja *${createdInfo.storeName}* já está pronto.\n\n` +
      `🔗 *Link de Acesso:* ${createdInfo.url}\n` +
      `📧 *E-mail:* ${createdInfo.email}\n` +
      `🔑 *Senha:* ${createdInfo.password}\n\n` +
      `💡 *Instalação no Computador:* Abra o link no Chrome ou Edge e clique no ícone *"Instalar"* na barra de endereço para criar o atalho na Área de Trabalho.`;

    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  return (
    <div className="space-y-6">
      {/* Formulário de Cadastro de Novo Cliente */}
      <form
        onSubmit={handleRegisterClient}
        className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-5"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-slate-900">
                Cadastrar Novo Cliente na Carteira
              </h2>
              <p className="text-xs text-slate-500">
                Crie o login, senha, logo e dados da empresa do cliente
              </p>
            </div>
          </div>

          {/* Upload da Logo do Cliente */}
          <label className="flex items-center gap-3 px-4 py-2 bg-slate-50 hover:bg-indigo-50 border border-dashed border-slate-300 hover:border-indigo-400 rounded-xl cursor-pointer transition">
            {logoPreview ? (
              <img
                src={logoPreview}
                alt="Preview Logo"
                className="w-10 h-10 rounded-lg object-cover border border-slate-200 bg-white"
              />
            ) : (
              <div className="w-10 h-10 rounded-lg bg-white border border-slate-200 flex items-center justify-center text-indigo-600">
                <ImagePlus className="w-5 h-5" />
              </div>
            )}
            <div className="text-xs">
              <p className="font-bold text-slate-700">
                {logoFile ? 'Trocar Logo' : 'Adicionar Logo da Loja'}
              </p>
              <p className="text-[11px] text-slate-400">PNG ou JPG (aparece no sistema dele)</p>
            </div>
            <input
              type="file"
              accept="image/*"
              onChange={handleSelectNewLogo}
              className="hidden"
            />
          </label>
        </div>

        {/* Bloco 1: Credenciais de Acesso */}
        <div className="p-4 bg-slate-50 border border-slate-200/80 rounded-xl space-y-3">
          <p className="text-xs font-bold uppercase tracking-wider text-indigo-600">
            1. Dados do Responsável & Login do Cliente
          </p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                Nome do Responsável *
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <input
                  type="text"
                  required
                  value={formData.owner_name}
                  onChange={(e) => setFormData({ ...formData, owner_name: e.target.value })}
                  placeholder="Ex: João da Silva"
                  className="w-full pl-9 pr-3 py-2.5 bg-white border border-slate-200 rounded-xl text-sm outline-none focus:border-indigo-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                E-mail de Acesso *
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <input
                  type="email"
                  required
                  value={formData.owner_email}
                  onChange={(e) => setFormData({ ...formData, owner_email: e.target.value })}
                  placeholder="cliente@empresa.com"
                  className="w-full pl-9 pr-3 py-2.5 bg-white border border-slate-200 rounded-xl text-sm outline-none focus:border-indigo-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                Senha Inicial (mín. 6 dígitos) *
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <input
                  type="text"
                  required
                  minLength={6}
                  value={formData.owner_password}
                  onChange={(e) => setFormData({ ...formData, owner_password: e.target.value })}
                  placeholder="Ex: Loja@2026"
                  className="w-full pl-9 pr-3 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-mono outline-none focus:border-indigo-500"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Bloco 2: Dados da Loja */}
        <div className="space-y-3">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
            2. Informações da Loja / Cupom Não Fiscal
          </p>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                Nome Fantasia *
              </label>
              <div className="relative">
                <Building2 className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <input
                  type="text"
                  required
                  value={formData.trade_name}
                  onChange={(e) => setFormData({ ...formData, trade_name: e.target.value })}
                  placeholder="Ex: Mercadinho Bom Preço"
                  className="w-full pl-9 pr-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:border-indigo-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                Razão Social
              </label>
              <input
                type="text"
                value={formData.corporate_name}
                onChange={(e) => setFormData({ ...formData, corporate_name: e.target.value })}
                placeholder="Ex: J. Silva Comercio LTDA"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                CNPJ
              </label>
              <div className="relative">
                <FileText className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <input
                  type="text"
                  value={formData.cnpj}
                  onChange={(e) => setFormData({ ...formData, cnpj: formatCNPJ(e.target.value) })}
                  placeholder="00.000.000/0001-00"
                  className="w-full pl-9 pr-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-mono outline-none focus:border-indigo-500"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
            <div className="md:col-span-3">
              <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                Inscrição Estadual (IE)
              </label>
              <input
                type="text"
                value={formData.state_registration}
                onChange={(e) => setFormData({ ...formData, state_registration: e.target.value })}
                placeholder="Isento ou IE"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-mono outline-none focus:border-indigo-500"
              />
            </div>

            <div className="md:col-span-3">
              <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                Telefone / WhatsApp
              </label>
              <div className="relative">
                <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <input
                  type="text"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: formatPhone(e.target.value) })}
                  placeholder="(00) 00000-0000"
                  className="w-full pl-9 pr-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-mono outline-none focus:border-indigo-500"
                />
              </div>
            </div>

            <div className="md:col-span-6">
              <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                Endereço Completo
              </label>
              <div className="relative">
                <MapPin className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <input
                  type="text"
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  placeholder="Rua, Número, Bairro - Cidade/UF"
                  className="w-full pl-9 pr-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:border-indigo-500"
                />
              </div>
            </div>
          </div>
        </div>

        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={saving}
            className="px-6 py-3 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-bold rounded-xl text-sm flex items-center gap-2 shadow-lg shadow-indigo-600/20 transition cursor-pointer"
          >
            <PlusCircle className="w-4 h-4" />
            <span>{saving ? 'Salvando Cliente...' : 'Cadastrar Cliente & Liberar Acesso'}</span>
          </button>
        </div>
      </form>

      {/* Card de Confirmação WhatsApp */}
      {createdInfo && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-5 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-emerald-800 font-extrabold text-sm">
              <CheckCircle2 className="w-5 h-5 text-emerald-600" />
              <span>Cliente "{createdInfo.storeName}" adicionado à carteira!</span>
            </div>
            <p className="text-xs text-emerald-700 font-mono">
              Login: <strong>{createdInfo.email}</strong> • Senha: <strong>{createdInfo.password}</strong>
            </p>
          </div>

          <button
            type="button"
            onClick={copyAccessMessage}
            className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs flex items-center gap-2 shadow-sm transition cursor-pointer shrink-0"
          >
            {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
            <span>{copied ? 'Copiado para WhatsApp!' : 'Copiar Dados de Acesso (WhatsApp)'}</span>
          </button>
        </div>
      )}

      {/* Carteira de Clientes com Botões Editar e Excluir */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <h3 className="text-sm font-extrabold text-slate-900">
            Clientes em Carteira ({stores.length})
          </h3>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
              <tr>
                <th className="py-3 px-5">Logo & Empresa</th>
                <th className="py-3 px-4">Responsável</th>
                <th className="py-3 px-4">E-mail de Login</th>
                <th className="py-3 px-4">CNPJ / Telefone</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-5 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {stores.map((st) => {
                const isActive = (st.plan_status || 'active') === 'active';
                return (
                  <tr key={st.id} className="hover:bg-slate-50">
                    <td className="py-3.5 px-5">
                      <div className="flex items-center gap-3">
                        {st.logo_url ? (
                          <img
                            src={st.logo_url}
                            alt={st.trade_name}
                            className="w-10 h-10 rounded-xl object-cover border border-slate-200 bg-white shrink-0"
                          />
                        ) : (
                          <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-600 font-black text-sm flex items-center justify-center shrink-0">
                            {(st.trade_name || st.name || 'L')[0].toUpperCase()}
                          </div>
                        )}
                        <div>
                          <p className="font-bold text-slate-900">{st.trade_name || st.name}</p>
                          <p className="text-xs text-slate-400 truncate max-w-50">
                            {st.address || 'Endereço não informado'}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="py-3.5 px-4 text-slate-700 font-medium">
                      {st.owner_name || '—'}
                    </td>

                    <td className="py-3.5 px-4 font-mono text-xs text-indigo-600">
                      {st.owner_email || '—'}
                    </td>

                    <td className="py-3.5 px-4 font-mono text-xs text-slate-500">
                      <div>{st.cnpj || '—'}</div>
                      <div className="text-slate-400">{st.phone || ''}</div>
                    </td>

                    <td className="py-3.5 px-4">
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

                    <td className="py-3.5 px-5 text-right">
                      <div className="inline-flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => openEditModal(st)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-indigo-50 text-slate-700 hover:text-indigo-600 font-bold text-xs rounded-xl transition cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          <span>Editar</span>
                        </button>

                        <button
                          type="button"
                          disabled={deletingId === st.id}
                          onClick={() => handleDeleteClient(st)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-rose-50 hover:bg-rose-600 text-rose-600 hover:text-white disabled:opacity-50 font-bold text-xs rounded-xl transition cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>{deletingId === st.id ? 'Excluindo...' : 'Excluir'}</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal de Edição de Dados e Logo do Cliente */}
      {editingClient && (
        <div className="fixed inset-0 bg-slate-950/75 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl overflow-hidden">
            <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
              <div className="flex items-center gap-2 font-bold text-sm">
                <Pencil className="w-4 h-4 text-indigo-400" />
                <span>Editar Cadastro do Cliente</span>
              </div>
              <button
                type="button"
                onClick={() => setEditingClient(null)}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleUpdateClient} className="p-6 space-y-4 text-sm">
              {/* Trocar Logo e Status */}
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-4 bg-slate-50 rounded-xl border border-slate-200">
                <label className="flex items-center gap-3 cursor-pointer">
                  {editLogoPreview ? (
                    <img
                      src={editLogoPreview}
                      alt="Logo"
                      className="w-14 h-14 rounded-xl object-cover border border-slate-200 bg-white"
                    />
                  ) : (
                    <div className="w-14 h-14 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-indigo-600">
                      <ImagePlus className="w-6 h-6" />
                    </div>
                  )}
                  <div>
                    <p className="font-bold text-slate-800 text-xs">Alterar Logo da Loja</p>
                    <p className="text-[11px] text-slate-500">Clique para escolher nova imagem</p>
                  </div>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) {
                        setEditLogoFile(f);
                        setEditLogoPreview(URL.createObjectURL(f));
                      }
                    }}
                    className="hidden"
                  />
                </label>

                <div className="w-full sm:w-auto">
                  <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">
                    Status do Acesso
                  </label>
                  <select
                    value={editingClient.plan_status}
                    onChange={(e) =>
                      setEditingClient({ ...editingClient, plan_status: e.target.value })
                    }
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl font-bold text-xs outline-none focus:border-indigo-500"
                  >
                    <option value="active">Ativo (Acesso Liberado)</option>
                    <option value="inactive">Suspenso (Bloquear Acesso)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                    Nome do Responsável
                  </label>
                  <input
                    type="text"
                    value={editingClient.owner_name || ''}
                    onChange={(e) =>
                      setEditingClient({ ...editingClient, owner_name: e.target.value })
                    }
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                    E-mail Vinculado
                  </label>
                  <input
                    type="email"
                    required
                    value={editingClient.owner_email || ''}
                    onChange={(e) =>
                      setEditingClient({ ...editingClient, owner_email: e.target.value })
                    }
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono text-xs outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                    Nome Fantasia *
                  </label>
                  <input
                    type="text"
                    required
                    value={editingClient.trade_name || ''}
                    onChange={(e) =>
                      setEditingClient({ ...editingClient, trade_name: e.target.value })
                    }
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                    Razão Social
                  </label>
                  <input
                    type="text"
                    value={editingClient.corporate_name || ''}
                    onChange={(e) =>
                      setEditingClient({ ...editingClient, corporate_name: e.target.value })
                    }
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                    CNPJ
                  </label>
                  <input
                    type="text"
                    value={editingClient.cnpj || ''}
                    onChange={(e) =>
                      setEditingClient({ ...editingClient, cnpj: formatCNPJ(e.target.value) })
                    }
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono outline-none focus:border-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                    Inscrição Estadual
                  </label>
                  <input
                    type="text"
                    value={editingClient.state_registration || ''}
                    onChange={(e) =>
                      setEditingClient({ ...editingClient, state_registration: e.target.value })
                    }
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono outline-none focus:border-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                    Telefone
                  </label>
                  <input
                    type="text"
                    value={editingClient.phone || ''}
                    onChange={(e) =>
                      setEditingClient({ ...editingClient, phone: formatPhone(e.target.value) })
                    }
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                  Endereço Completo
                </label>
                <input
                  type="text"
                  value={editingClient.address || ''}
                  onChange={(e) =>
                    setEditingClient({ ...editingClient, address: e.target.value })
                  }
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-indigo-500"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingClient(null)}
                  className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-xl cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={updating}
                  className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-bold rounded-xl shadow-md flex items-center gap-2 cursor-pointer"
                >
                  <Save className="w-4 h-4" />
                  <span>{updating ? 'Salvando...' : 'Salvar Alterações'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}