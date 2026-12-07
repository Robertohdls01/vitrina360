/* Flashy Code · muñequitos que atienden (moza o mozo, pelo, piel, barba), los mismos de ShopMenu · Pro Video JSRHG */
(function(){
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const HAIR = {castano: ['#5b3420', '#4a2a17'], rubio: ['#d9a441', '#bf8a2b'], negro: ['#231c19', '#161111'], colorado: ['#b4502a', '#933f1f'], canoso: ['#c7c2bd', '#a8a29e']};
  const SKIN = {clara: ['#fde6d4', '#f3c7a7', '#f1c3a1'], media: ['#fcdcc4', '#eebc98', '#eab48e'], morena: ['#e0ac86', '#c48a62', '#bf855c'], oscura: ['#b07850', '#8a5735', '#86553a']};
  function makeAva(o){
    o = o || {};
 const f = o.g !== 'mozo', H = HAIR[o.pelo] || HAIR.castano, K = SKIN[o.piel] || SKIN.media, largo = o.largo !== 'corto', id = 'sk' + Math.random().toString(36).slice(2, 7);
    const hairBack = f ? (largo ? `<path d="M33 50q-2 40 10 58l34 0q14-18 10-58q-4-26-27-27-23 1-27 27z" fill="${H[1]}"/>` : `<path d="M33 50q-3 22 3 31l48 0q6-9 3-31q-4-26-27-27-23 1-27 27z" fill="${H[1]}"/>`) : '';
    const hairFront = f ? `<path d="M36 46q0-22 24-23 24 1 24 23-6-9-14-11-8 7-26 7-5 0-8 4z" fill="${H[0]}"/><path d="M84 46q3 6 2 14l-3 1q0-8-3-13z" fill="${H[0]}"/>`
                        : `<path d="M36 47q-2-24 24-25 26 1 24 25-3-8-10-11-10 5-25 4-7 0-13 7z" fill="${H[0]}"/>`;
    const lashes = f ? '<path d="M44.2 50.6q4.8-3.6 9.6 0M66.2 50.6q4.8-3.6 9.6 0" stroke="#2a1a12" stroke-width="1.4" fill="none" stroke-linecap="round"/><path d="M53.6 50.2l1.6-1.2M75.6 50.2l1.6-1.2" stroke="#2a1a12" stroke-width="1.2" stroke-linecap="round"/>' : '';
    const lips = f ? '#d9466f' : '#b4535b';
    const ear = f ? '<circle cx="36.5" cy="62" r="2" fill="#f5c84c"/><circle cx="83.5" cy="62" r="2" fill="#f5c84c"/>' : '';
    const nom = esc(String(o.local || '').trim().slice(0, 14)), fs = nom.length > 10 ? 4.2 : nom.length > 7 ? 5 : 6;
    const apron = f ? `<path d="M44 120h32l3 34q-19 4-38 0z" fill="#fff" opacity=".97"/>${nom ? `<text x="60" y="136" text-anchor="middle" font-family="system-ui,sans-serif" font-weight="800" font-size="${fs}" fill="#a8006f">${nom}</text>` : ''}` : '';
    const badge = !f && nom ? `<rect x="61" y="111" width="${Math.max(18, nom.length * fs * .62 + 6)}" height="9" rx="2" fill="#fff" stroke="#d4af37" stroke-width="1"/><text x="${61 + Math.max(18, nom.length * fs * .62 + 6) / 2}" y="117.6" text-anchor="middle" font-family="system-ui,sans-serif" font-weight="800" font-size="${Math.min(fs, 5)}" fill="#a8006f">${nom}</text>` : '';
    const barba = !f && o.barba ? `<path d="M37 58q1 25 23 25t23-25q-3 9-8 11-5-4-15-4t-15 4q-5-2-8-11z" fill="${H[0]}" opacity=".95"/><path d="M52 66q8-3 16 0" stroke="${H[0]}" stroke-width="3" fill="none" stroke-linecap="round"/>` : '';
    const brow = (o.pelo === 'canoso' || o.pelo === 'rubio') ? H[1] : '#4a2a17';
    return `<svg class="chef" viewBox="0 0 120 165" aria-hidden="true"><defs><radialGradient id="${id}" cx="45%" cy="40%" r="65%"><stop offset="0" stop-color="${K[0]}"/><stop offset="1" stop-color="${K[1]}"/></radialGradient></defs>
    <ellipse cx="60" cy="161" rx="30" ry="4" fill="rgba(0,0,0,.12)"/>${hairBack}
    <path d="M34 100q26-12 52 0l6 54q-32 8-64 0z" fill="#fff" stroke="#e5ddd3" stroke-width="2"/>
    <path d="M36 102q9-4 15-5l9 22 9-22q6 1 15 5l5 52q-15 4-29 4t-29-4z" fill="#1f2937"/>${apron}${badge}
    ${f ? '' : '<circle cx="60" cy="127" r="1.8" fill="#d4af37"/><circle cx="60" cy="137" r="1.8" fill="#d4af37"/>'}
    <path d="M51 99l9 5 9-5-9-4z" fill="#dc2626"/><path d="M49 95l11 5-11 5zM71 95l-11 5 11 5z" fill="#dc2626"/><circle cx="60" cy="100" r="2.6" fill="#991b1b"/>
    <g class="arm"><path d="M84 106q15 4 19-12" fill="none" stroke="#1f2937" stroke-width="9" stroke-linecap="round"/><circle cx="103" cy="93" r="5" fill="${K[2]}"/>
      <ellipse cx="104" cy="88" rx="17" ry="3.5" fill="#cbd5e1" stroke="#94a3b8" stroke-width="1.5"/><path d="M97 86v-9h10v9z" fill="#fff" stroke="#cbd5e1"/><path d="M107 79q4 1 0 5" fill="none" stroke="#cbd5e1" stroke-width="1.5"/></g>
    <path d="M36 106q-10 14-6 32" fill="none" stroke="#1f2937" stroke-width="9" stroke-linecap="round"/><circle cx="31" cy="140" r="5" fill="${K[2]}"/>
    <rect x="53" y="78" width="14" height="18" rx="5" fill="${K[2]}"/>
    <ellipse cx="36.5" cy="57" rx="4" ry="6" fill="${K[1]}"/><ellipse cx="83.5" cy="57" rx="4" ry="6" fill="${K[1]}"/>${ear}
    <ellipse cx="60" cy="52" rx="23.5" ry="28" fill="url(#${id})"/>${hairFront}${barba}
    <path d="M43.5 45q5.5-3.2 11 0M65.5 45q5.5-3.2 11 0" stroke="${brow}" stroke-width="2.2" fill="none" stroke-linecap="round"/>
    <g class="eyes"><ellipse cx="49" cy="52" rx="4.6" ry="3.6" fill="#fff"/><ellipse cx="71" cy="52" rx="4.6" ry="3.6" fill="#fff"/><circle cx="49.5" cy="52" r="2.7" fill="#6b4226"/><circle cx="71.5" cy="52" r="2.7" fill="#6b4226"/><circle cx="49.5" cy="52" r="1.3" fill="#1a1a1a"/><circle cx="71.5" cy="52" r="1.3" fill="#1a1a1a"/><circle cx="50.4" cy="51" r=".8" fill="#fff"/><circle cx="72.4" cy="51" r=".8" fill="#fff"/></g>${lashes}
    <path d="M60 55q-2 6-3 8q3 1.5 6 0" stroke="${K[1]}" stroke-width="1.6" fill="none" stroke-linecap="round"/>
    <ellipse cx="45" cy="64" rx="4.5" ry="2.6" fill="#f08b8b" opacity=".3"/><ellipse cx="75" cy="64" rx="4.5" ry="2.6" fill="#f08b8b" opacity=".3"/>
    <g class="mouth"><path d="M50.5 67.5q9.5 11 19 0q-9.5 3-19 0z" fill="#7a2230"/><path d="M52 68.2q8 2.6 16 0l-.6 2q-7.4 2-14.8 0z" fill="#fff"/><path d="M50.5 67.5q9.5 11 19 0" fill="none" stroke="${lips}" stroke-width="1.6" stroke-linecap="round"/></g>
  </svg>`;
  }
  window.FC_MUNECO = function(o, cara){ let s = makeAva(o || {}).replace(/\n\s*/g, ' ').replace('class="chef"', 'class="mun"'); if(cara) s = s.replace('viewBox="0 0 120 165"', 'viewBox="25 14 70 70"'); return s; };
  window.FC_MUN_OPC = {pelo: {castano: 'Castaño', rubio: 'Rubio', negro: 'Negro', colorado: 'Colorado', canoso: 'Canoso'}, piel: {clara: 'Clara', media: 'Media', morena: 'Morena', oscura: 'Oscura'}};
})();
