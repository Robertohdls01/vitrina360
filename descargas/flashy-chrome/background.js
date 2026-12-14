// Flashy en Chrome · Pro Video JSRHG
// Hace de puente con la IA (así la página que estás mirando no ve nada) y guarda la charla mientras cambiás de página.
const API = 'https://www.vitrina360app.com.ar/api/escritorio';

chrome.action.onClicked.addListener(async () => {
  const { oculta } = await chrome.storage.local.get('oculta');
  await chrome.storage.local.set({ oculta: !oculta });
});

chrome.runtime.onMessage.addListener((m, quien, responder) => {
  if (m && m.tipo === 'preguntar') {
    fetch(API, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(m.cuerpo) })
      .then(r => r.json().catch(() => ({})).then(j => responder(j && j.decir ? j : { decir: 'No me pude conectar. Probá de nuevo.' })))
      .catch(() => responder({ decir: 'No me pude conectar. Fijate que tengas internet y probá de nuevo.' }));
    return true;
  }
});
