(function () {
  $(function () {
    const items = [['dashboard', 'Visão geral'], ['expenses', 'Lançamentos'], ['accounts', 'Contas & cartões'], ['categories', 'Categorias']];
    $('body').prepend('<aside id="sideMenu" class="side-menu"><div class="side-brand"><span class="brand-mark">f</span><div><strong>fin.me</strong><small>finanças pessoais</small></div></div><nav>' + items.map((item, i) => `<button class="side-link ${i === 0 ? 'active' : ''}" data-side-tab="${item[0]}"><span class="side-icon">${['⌂', '↗', '▣', '●'][i]}</span>${item[1]}</button>`).join('') + '</nav><div class="side-footer">Organize hoje.<br><span>Decida melhor amanhã.</span></div></aside><button id="sideToggle" class="side-toggle" aria-label="Abrir menu">☰</button>');
    $('header').addClass('content-header'); $('main').addClass('content-main'); $('main > nav').addClass('legacy-tabs');
    window.FinmeNavigate = function (key) {
      const target = key === 'dashboard' || key === 'expenses' || key === 'accounts' || key === 'categories';
      $('.panel, #planningPanel, .planning-view').addClass('hidden');
      $('.side-link').removeClass('active').attr('aria-current', 'false');
      $(`[data-side-tab="${key}"], [data-planning="${key}"]`).addClass('active').attr('aria-current', 'page');
      if (target) $('#' + key).removeClass('hidden');
      else { $('#planningPanel, #view-' + key).removeClass('hidden'); window.loadPlanning?.(key); }
      if (key === 'dashboard') window.loadDashboard?.();
      if (key === 'expenses') window.loadExpenses?.();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };
    $(document).on('click', '[data-side-tab], [data-planning]', function () { const tab = $(this).data('side-tab') || $(this).data('planning'); window.FinmeNavigate?.(tab); $('#sideMenu').removeClass('open'); });
    $('#sideToggle').on('click', () => $('#sideMenu').toggleClass('open'));
  });
}());
