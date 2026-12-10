import { createContext, useContext, useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';

const StoreContext = createContext();

// E-mail(s) de administrador mestre do SaaS
const SUPER_ADMIN_EMAILS = ['adminpdv@veloce.com'];

export function StoreProvider({ children }) {
  const [stores, setStores] = useState([]);
  const [currentStore, setCurrentStore] = useState(null);
  const [products, setProducts] = useState([]);
  const [sales, setSales] = useState([]);
  const [allSalesSummary, setAllSalesSummary] = useState([]);
  const [loading, setLoading] = useState(true);
  const [userEmail, setUserEmail] = useState('');
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);

  useEffect(() => {
    initSessionAndStores();
  }, []);

  useEffect(() => {
    if (!isSuperAdmin && currentStore?.id) {
      fetchStoreData(currentStore.id);
    } else {
      setProducts([]);
      setSales([]);
    }
  }, [currentStore, isSuperAdmin]);

  const initSessionAndStores = async () => {
    setLoading(true);
    const { data: { session } } = await supabase.auth.getSession();
    const email = session?.user?.email?.toLowerCase().trim() || '';
    const adminCheck = SUPER_ADMIN_EMAILS.map((e) => e.toLowerCase()).includes(email);

    setUserEmail(email);
    setIsSuperAdmin(adminCheck);

    let query = supabase
      .from('stores')
      .select('*')
      .order('created_at', { ascending: false });

    if (!adminCheck && email) {
      query = query.ilike('owner_email', email);
    }

    const { data, error } = await query;

    if (!error && data) {
      setStores(data);
      if (data.length > 0) {
        setCurrentStore((prev) => data.find((s) => s.id === prev?.id) || data[0]);
      } else {
        setCurrentStore(null);
      }
    }

    // Se for Super Admin, busca resumo leve de vendas para medir uso ativo da carteira
    if (adminCheck) {
      const { data: salesMeta } = await supabase
        .from('sales')
        .select('id, store_id, created_at, total')
        .order('created_at', { ascending: false });

      setAllSalesSummary(salesMeta || []);
    }

    setLoading(false);
  };

  const fetchStoreData = async (storeId) => {
    const [prodRes, salesRes] = await Promise.all([
      supabase
        .from('products')
        .select('*')
        .eq('store_id', storeId)
        .order('name', { ascending: true }),
      supabase
        .from('sales')
        .select('*')
        .eq('store_id', storeId)
        .order('created_at', { ascending: false }),
    ]);

    if (!prodRes.error) setProducts(prodRes.data || []);
    if (!salesRes.error) setSales(salesRes.data || []);
  };

  const addProduct = async (productData) => {
    if (!currentStore?.id) {
      throw new Error('Nenhuma loja ativa selecionada.');
    }

    const { data, error } = await supabase
      .from('products')
      .insert([{ ...productData, store_id: currentStore.id }])
      .select()
      .single();

    if (error) throw error;
    setProducts((prev) => [...prev, data].sort((a, b) => a.name.localeCompare(b.name)));
    return data;
  };

  const registerSale = async ({
    items,
    subtotal,
    discount,
    total,
    paymentMethod,
    amountReceived,
    changeAmount,
  }) => {
    if (!currentStore?.id) {
      throw new Error('Nenhuma loja ativa selecionada.');
    }

    const saleCode = `VND-${Date.now().toString().slice(-6)}${Math.floor(Math.random() * 90 + 10)}`;

    const { data: sale, error: saleError } = await supabase
      .from('sales')
      .insert([{
        store_id: currentStore.id,
        code: saleCode,
        subtotal,
        discount,
        total,
        payment_method: paymentMethod,
        amount_received: amountReceived,
        change_amount: changeAmount,
        status: 'completed',
      }])
      .select()
      .single();

    if (saleError) throw saleError;

    const saleItemsPayload = items.map((item) => {
      const itemTotal = Number(item.sale_price) * Number(item.qty);
      return {
        sale_id: sale.id,
        product_id: item.id,
        product_name: item.name,
        quantity: item.qty,
        unit_price: item.sale_price,
        subtotal: itemTotal,
        total_price: itemTotal,
      };
    });

    const { error: itemsError } = await supabase
      .from('sale_items')
      .insert(saleItemsPayload);

    if (itemsError) throw itemsError;

    for (const item of items) {
      const newStock = Math.max(0, Number(item.stock) - Number(item.qty));
      await supabase
        .from('products')
        .update({ stock: newStock })
        .eq('id', item.id);
    }

    await fetchStoreData(currentStore.id);
    return sale;
  };

  return (
    <StoreContext.Provider
      value={{
        stores,
        currentStore,
        setCurrentStore,
        products,
        sales,
        allSalesSummary,
        loading,
        userEmail,
        isSuperAdmin,
        addProduct,
        registerSale,
        refreshStores: initSessionAndStores,
        refreshData: () => currentStore?.id && fetchStoreData(currentStore.id),
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export const useStore = () => useContext(StoreContext);