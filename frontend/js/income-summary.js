(function () {
  $(function () {
    $('#dashboard .grid').first().prepend('<div class="surface kpi-card rounded-2xl p-5"><p class="text-sm text-slate-500">Entradas do mês</p><strong id="kpiIncome" class="text-2xl font-bold block mt-2 text-emerald-700">R$ 0,00</strong></div><div class="surface kpi-card rounded-2xl p-5"><p class="text-sm text-slate-500">Saldo do mês</p><strong id="kpiNet" class="text-2xl font-bold block mt-2">R$ 0,00</strong></div>');
    function refreshSummary() { Finme.request({ url: '/api/dashboard/summary', data: { month: $('#monthPicker').val() } }).done(d => { $('#kpiIncome').text(Finme.formatBRL(d.total_month_income)); $('#kpiNet').text(Finme.formatBRL(d.net_month_balance)); }); }
    $('#monthPicker').on('change', refreshSummary); refreshSummary();
  });
}());
