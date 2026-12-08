(function () {
  $(function () {
    const header = $('#expenses > div:first-child');
    const income = $('#incomeBox');
    if (income.length && header.length) income.insertAfter(header);
  });
}());
