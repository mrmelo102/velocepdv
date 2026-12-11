// src/modules/exportReports.js

/**
 * Exporta o histórico de vendas para CSV compatível com Excel Brasil
 * @param {Array} sales - Lista de vendas filtradas
 * @param {String} storeName - Nome da loja
 * @param {Boolean} includeProfit - Se false (operador), oculta colunas de custo e lucro
 */
export function exportSalesToExcel(sales = [], storeName = 'VelocePDV', includeProfit = true) {
  if (!sales || sales.length === 0) {
    alert('Não há vendas no período selecionado para exportar.');
    return;
  }

  const headers = [
    'ID Venda',
    'Data e Hora',
    'Operador',
    'Forma de Pagamento',
    'Qtd Itens',
    'Valor Total (R$)',
  ];

  if (includeProfit) {
    headers.push('Custo Total (R$)', 'Lucro Liquido (R$)');
  }

  const formatNum = (num) => Number(num || 0).toFixed(2).replace('.', ',');

  const rows = sales.map((sale) => {
    const total = Number(sale.total || 0);
    const cost = Number(sale.totalCost || 0);
    const profit = total - cost;
    const itemsCount = Array.isArray(sale.items)
      ? sale.items.reduce((acc, i) => acc + Number(i.qty || 1), 0)
      : Number(sale.itemsCount || 1);

    const dateStr = sale.createdAt
      ? new Date(sale.createdAt).toLocaleString('pt-BR')
      : new Date().toLocaleString('pt-BR');

    const baseRow = [
      `"${sale.id || ''}"`,
      `"${dateStr}"`,
      `"${sale.operatorName || 'Principal'}"`,
      `"${sale.paymentMethod || 'Dinheiro'}"`,
      itemsCount,
      formatNum(total),
    ];

    if (includeProfit) {
      baseRow.push(formatNum(cost), formatNum(profit));
    }

    return baseRow.join(';');
  });

  // \uFEFF garante que o Excel reconheça acentos (UTF-8 com BOM)
  const csvContent = '\uFEFF' + [headers.join(';'), ...rows].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);

  const link = document.createElement('a');
  const safeStore = storeName.replace(/[^a-zA-Z0-9]/g, '_').toLowerCase();
  const today = new Date().toISOString().slice(0, 10);
  link.href = url;
  link.setAttribute('download', `relatorio_vendas_${safeStore}_${today}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}