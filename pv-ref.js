/* Pro Video JSRHG · cuenta las visitas que llegan con el link de un revendedor de ShopEmprende (?ref=código). */
(function(){
  try{
    var r = new URLSearchParams(location.search).get('ref');
    if(!r || !/^[a-f0-9]{6,20}$/.test(r)) return;
    try{ localStorage.setItem('pv-ref', JSON.stringify({ref: r, t: Date.now()})); }catch(e){}
    var k = 'pv-ref-' + r + location.pathname;
    try{ if(sessionStorage.getItem(k)) return; sessionStorage.setItem(k, '1'); }catch(e){}
    var b = JSON.stringify({ref: r, mod: location.pathname});
    if(navigator.sendBeacon) navigator.sendBeacon('/api/compras?accion=refVisita', new Blob([b], {type: 'application/json'}));
    else fetch('/api/compras?accion=refVisita', {method: 'POST', headers: {'Content-Type': 'application/json'}, body: b, keepalive: true});
  }catch(e){}
})();
