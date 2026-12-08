(function () {
  $(function () {
    const nav = $('#sideMenu nav');
    const firstPlanning = nav.find('[data-planning="recurring"]');
    if (firstPlanning.length && !nav.find('.side-section-label').length) {
      $('<div class="side-section-label">Planejamento</div>').insertBefore(firstPlanning);
    }
    const icons = { recurring: '↻', installments: '▤', budgets: '◷', goals: '◎' };
    nav.find('[data-planning]').each(function () {
      const item = $(this), key = item.data('planning');
      const label = item.text().trim() || ({ recurring: 'Recorrências', installments: 'Parcelamentos', budgets: 'Orçamentos', goals: 'Metas' }[key]);
      item.empty().append(`<span class="side-icon" aria-hidden="true">${icons[key]}</span><span>${label}</span>`);
    });
  });
}());
