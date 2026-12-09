(function(){
  $(function(){
    document.addEventListener('click',function(e){const b=e.target.closest('[data-contribute]');if(!b)return;e.preventDefault();e.stopPropagation();FinmeEditModal('Contribuir para a meta',[{name:'amount',label:'Valor da contribuição',type:'number',step:'0.01',required:true}],d=>Finme.request({url:'/api/planning/goals/'+b.dataset.contribute+'/contributions',method:'POST',contentType:'application/json',data:JSON.stringify(d)}).done(()=>{loadPlanning('goals');Finme.toast('Contribuição registrada.')}));},true);
    let last='';setInterval(()=>{const key=(window.categories||[]).map(x=>x.id+':'+x.name).join('|');if(key===last)return;last=key;['#pCategory','#iCategory','#bCategory'].forEach(sel=>{const el=$(sel);if(!el.length)return;const old=el.val();el.html('<option value="">Sem categoria</option>'+(window.categories||[]).map(x=>`<option value="${x.id}">${Finme.escapeHTML(x.name)}</option>`).join(''));if(old)el.val(old)})},500);
  });
}());
