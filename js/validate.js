'use strict';
// ================= VALIDAÇÃO AUTOMÁTICA DO MAPA =================
// M.validate() devolve { errors, warnings, stats }. Erros = bugs reais; avisos = decoração/estilo a revisar.
// Sobreposições INTENCIONAIS de decoração (estandartes, postes, cones, grafites sobre piso/calçada) não são erro.
(function (M) {
  const D = M.D, MAPS = M.maps;
  const DECOR = new Set(['banner', 'flag', 'poste', 'lamp', 'cone', 'hurdle', 'graf', 'grafCol', 'sign', 'trash', 'barrel', 'box', 'crate', 'tires', 'bush', 'hole', 'busstop', 'bench', 'bench2']);
  const key = (x, y) => x + ',' + y;
  const R = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
  const kind = (it) => it.b ? 'building' : it.n;

  M.walkable = (m, x, y) => m.inb(x, y) && !m.sol[m.i(x, y)];
  // BFS de alcance a partir de um tile; cones (barreiras por insígnia) contam como passáveis. Retorna Set de chaves.
  M.reach = (m, sx, sy, o = {}) => {
    const seen = new Set([key(sx, sy)]), q = [[sx, sy]];
    while (q.length) { const [x, y] = q.shift(); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy, k = key(nx, ny); if (seen.has(k) || !M.walkable(m, nx, ny)) continue; if (!o.warps && m.warps[m.i(nx, ny)]) { seen.add(k); continue; } seen.add(k); q.push([nx, ny]); } }
    return seen;
  };

  M.validate = () => {
    const errors = [], warnings = [], stats = {}, E = (map, msg, x, y) => errors.push({ map, msg, x, y }), W = (map, msg, x, y) => warnings.push({ map, msg, x, y });
    const npcsOf = (id) => (M.story && M.story.npcs[id]) || [];
    for (const id in MAPS) {
      const m = MAPS[id], items = m.items;
      // 1) sobreposições entre itens
      for (let i = 0; i < items.length; i++) for (let j = i + 1; j < items.length; j++) {
        const a = items[i], b = items[j]; if (!R(a, b)) continue; const ka = kind(a), kb = kind(b);
        if (ka === kb && a.x === b.x && a.y === b.y) { E(id, `objeto duplicado '${ka}'`, a.x, a.y); continue; }
        if (ka === 'building' || kb === 'building') { if (ka === 'building' && kb === 'building') E(id, 'prédios sobrepostos', a.x, a.y); else E(id, `${ka === 'building' ? kb : ka} sobreposto a prédio`, a.x, a.y); continue; }
        if (ka === 'tree' || kb === 'tree') { const o = ka === 'tree' ? kb : ka; if (!DECOR.has(o) || o === 'sign') E(id, `árvore sobreposta a '${o}'`, a.x, a.y); else W(id, `árvore sobre decoração '${o}'`, a.x, a.y); continue; }
        if (DECOR.has(ka) && DECOR.has(kb)) { W(id, `decorações sobrepostas '${ka}'/'${kb}'`, a.x, a.y); continue; }
        E(id, `objetos sobrepostos '${ka}'/'${kb}'`, a.x, a.y);
      }
      // 2) NPCs
      const ns = npcsOf(id), taken = new Set();
      for (const n of ns) {
        if (!m.inb(n.x, n.y)) { E(id, `NPC ${n.id} fora do mapa`, n.x, n.y); continue; }
        if (m.sol[m.i(n.x, n.y)]) E(id, `NPC ${n.id} dentro de área sólida`, n.x, n.y);
        if (m.warps[m.i(n.x, n.y)]) E(id, `NPC ${n.id} sobre uma porta`, n.x, n.y);
        if (m.inter[m.i(n.x, n.y)]) E(id, `NPC ${n.id} sobre tile interagível`, n.x, n.y);
        if (m.dyn.some(d => d.x === n.x && d.y === n.y)) E(id, `NPC ${n.id} sobre barreira`, n.x, n.y);
        const k = key(n.x, n.y); if (taken.has(k) && !n.when) E(id, `NPCs empilhados em ${k} (${n.id})`, n.x, n.y); taken.add(k);
        if (n.wander) { const r = n.wander; let ok = 0; for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (M.walkable(m, n.x + i, n.y + j)) ok++; if (ok < 3) E(id, `NPC ${n.id} sem espaço para vagar`, n.x, n.y); }
      }
      // 3) portas
      for (const k in m.warps) {
        const w = m.warps[k], x = k % m.w, y = Math.floor(k / m.w), t = MAPS[w.to];
        if (!t) { E(id, `warp para mapa inexistente '${w.to}'`, x, y); continue; }
        if (!t.inb(w.tx, w.ty) || !M.walkable(t, w.tx, w.ty)) E(id, `destino inválido ${w.to}@${w.tx},${w.ty} (sólido/fora)`, x, y);
        if (t.warps[t.i(w.tx, w.ty)]) W(id, `destino ${w.to}@${w.tx},${w.ty} cai sobre outra porta`, x, y);
        if (!m.indoor) { const fx = x, fy = y + 1; if (!M.walkable(m, fx, fy)) E(id, `entrada sem tile livre à frente (${fx},${fy})`, x, y); }
      }
      // 4) alcance a partir do início
      const st = m.start || [1, 1]; if (!M.walkable(m, st[0], st[1])) E(id, 'tile inicial sólido', st[0], st[1]);
      const reach = M.reach(m, st[0], st[1]);
      for (const k in m.warps) { const x = k % m.w, y = Math.floor(k / m.w); if (!reach.has(key(x, y)) && !reach.has(key(x, y + 1))) E(id, `porta inacessível → ${m.warps[k].to}`, x, y); }
      for (const n of ns) { if (!n.dog && !reach.has(key(n.x, n.y)) && !(n.when && n.when() === false)) E(id, `NPC ${n.id} inalcançável`, n.x, n.y); }
      for (const k in m.inter) { const x = k % m.w, y = Math.floor(k / m.w); if (id === 'cumbica' && ((x >= 56 && y < 14) || (x >= 84 && y < 28))) continue; /* área militar/aeroporto: restrita de propósito */ if (![[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => reach.has(key(x + dx, y + dy)))) E(id, 'tile interagível inacessível', x, y); }
      // 5) interior: portas de saída devem existir
      if (m.indoor && !Object.keys(m.warps).length) E(id, 'interior sem saída', 0, 0);
      stats[id] = { items: items.length, npcs: ns.length };
    }
    // 6) mundo: estilo/estética (avisos)
    const w0 = MAPS.cumbica;
    if (w0) {
      const b = w0.items.filter(i => i.b); let run = 1, worst = 0, dup = 0;
      for (let i = 1; i < b.length; i++) { const p = b[i - 1], c = b[i]; if (p.y === c.y && p.st === c.st && p.w === c.w && p.h === c.h && JSON.stringify(p.o || {}) === JSON.stringify(c.o || {})) { dup++; } }
      stats.casasIdenticasConsecutivas = dup;
      let fences = 0, trees = 0; for (const t of w0.g) if (t === 'fence' || t === 'chain') fences++; for (const it of w0.items) if (it.n === 'tree') trees++;
      stats.cercaTiles = fences; stats.arvores = trees;
      // espaços vazios grandes: janelas 7x7 só de grama sem objeto nem sólido
      const occ = new Uint8Array(w0.w * w0.h); for (const it of w0.items) for (let j = it.y; j < it.y + it.h; j++) for (let i = it.x; i < it.x + it.w; i++) if (w0.inb(i, j)) occ[w0.i(i, j)] = 1;
      let empty = 0; const S = 7; const spots = [];
      for (let y = 1; y + S < w0.h; y += S) for (let x = 1; x + S < w0.w; x += S) { let used = 0; for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const t = w0.i(x + i, y + j); if (occ[t] || w0.g[t] !== 'grass' && w0.g[t] !== 'tall' || w0.sol[t]) used++; } if (used < 6) { empty++; spots.push([x, y]); } }
      stats.blocosVazios7x7 = empty; stats.vaziosEm = spots.slice(0, 30);
    }
    return { errors, warnings, stats };
  };
  M.validateReport = () => { const r = M.validate(); const by = {}; for (const e of r.errors) { const k = e.map + ': ' + e.msg.replace(/[0-9,]+/g, '#').replace(/NPC \S+/, 'NPC'); by[k] = (by[k] || 0) + 1; } return { errCount: r.errors.length, warnCount: r.warnings.length, grouped: by, errors: r.errors, warnings: r.warnings, stats: r.stats }; };
})(window.MD);
