(function () {
  function cell(value) { return `"${String(value ?? '').replace(/"/g, '""')}"`; }
  function exportExpenses() {
    const month = $('#monthPicker').val() || 'exportacao';
    const data = { month, category_id: $('#expenseCategoryFilter').val(), card_id: $('#expenseCardFilter').val() };
    $.when(Finme.request({ url: '/api/expenses', data }), Finme.request({ url: '/api/incomes', data: { month } }), Finme.request({ url: '/api/planning/forecast' })).done((expensesResult, incomeResult, forecastResult) => {
      const rows = expensesResult[0], incomes = incomeResult[0], forecast = forecastResult[0];
      if (!rows.length && !incomes.length && !forecast.length) { Finme.toast('Não há movimentações para exportar.', true); return; }
      const output = [['Tipo', 'Data', 'Descrição', 'Categoria', 'Forma de pagamento', 'Valor (BRL)', 'Parcelas', 'Observações'], ...rows.map(x => ['Gasto', x.expense_date, x.description, x.category_name, x.card_name || x.account_name || '', Number(x.amount).toFixed(2), x.installments, x.notes || '']), ...incomes.map(x => ['Entrada', x.income_date, x.description, '', x.account_name, Number(x.amount).toFixed(2), '', x.notes || '']), ...forecast.map(x => ['Previsto', x.due_date, x.description, '', x.kind, Number(x.amount).toFixed(2), '', 'Compromisso futuro'])];
      const csv = '\uFEFF' + output.map(row => row.map(cell).join(';')).join('\r\n');
      const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
      const link = document.createElement('a'); link.href = url; link.download = `finme-lancamentos-${month}.csv`; link.click(); URL.revokeObjectURL(url);
      Finme.toast('Arquivo CSV gerado para abrir no Excel.');
    });
  }
  $(function () { const header = $('#expenses > div:first-child'); const actions = $('<div class="flex flex-col sm:flex-row gap-2"></div>'); $('#newExpense').appendTo(actions); actions.prepend('<button id="exportExpenses" class="text-white px-4 py-2 rounded">↓ Exportar Excel</button>'); header.append(actions); $('#exportExpenses').on('click', exportExpenses); });
}());
