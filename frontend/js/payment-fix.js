(function(){
  $(function(){
    function sync(){const card=$('#paymentType').val()==='card';$('#expenseCard').prop('disabled',!card).toggleClass('hidden',!card);$('#expenseAccount').prop('disabled',card).toggleClass('hidden',card);}
    $('#paymentType').on('change',sync);sync();
    document.addEventListener('submit',function(e){if(e.target.id!=='expenseForm')return;const card=$('#paymentType').val()==='card';if(card){$('#expenseAccount').val('').prop('disabled',true);$('#expenseCard').prop('disabled',false)}else{$('#expenseCard').val('').prop('disabled',true);$('#expenseAccount').prop('disabled',false)}},true);
  });
}());
