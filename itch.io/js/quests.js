'use strict';
// ================= MISSÕES v2: metadados, novas missões, rastreador A*, indicadores, minimapa, migração de save =================
(function (M) {
  const D = M.D, MAPS = M.maps, P = M.places, Wd = M.world, S = M.story, H = S.handlers, T = 16;
  const Q = M.quests = {};
  const fl = (k) => !!(M.G && M.G.flags[k]), setf = (k) => { M.G.flags[k] = 1; };
  const nb = () => (M.G && M.G.flags.badges) || 0;
  const own = () => new Set(M.G.party.concat(M.G.kennel).map(d => d.sp));
  const owns = (k) => own().has(D.SP[k]);
  const world = MAPS.cumbica;
  if (M.settings.minimap === undefined) M.settings.minimap = true;

  // ---------- itens novos ----------
  D.ITEMS.pao = { name: 'Pão Quente', cat: 'Chave', key: true, desc: 'Pão francês quentinho do Seu Tião, embrulhado pra Vovó Zefa.' };
  D.ITEMS.bola = { name: 'Bola do Dudu', cat: 'Chave', key: true, desc: 'Bolinha de borracha meio mordida. Dudu está procurando por ela.' };

  // ---------- posicionamento seguro de elementos novos ----------
  const R0 = M.reach(world, world.start[0], world.start[1]);
  const itemAt = (x, y) => world.items.some(it => x >= it.x && x < it.x + it.w && y >= it.y && y < it.y + it.h);
  const npcAt = (x, y) => (S.npcs.cumbica || []).some(n => n.x === x && n.y === y);
  const okTile = (x, y, front) => world.inb(x, y) && R0.has(x + ',' + y) && !itemAt(x, y) && !world.inter[world.i(x, y)] && !world.warps[world.i(x, y)] && !npcAt(x, y) && ![[0, -1], [0, 1], [1, 0], [-1, 0]].some(([a, b]) => world.inter[world.i(x + a, y + b)] || world.warps[world.i(x + a, y + b)]) && !world.dyn.some(d => d.x === x && d.y === y)
    && (!front || [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([a, b]) => R0.has((x + a) + ',' + (y + b))).length >= 2);
  const snap = (x, y, front) => { for (let r = 0; r < 10; r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (Math.max(Math.abs(i), Math.abs(j)) === r && okTile(x + i, y + j, front)) return [x + i, y + j]; return [x, y]; };
  // objeto visível + interação
  const spot = (x, y, objName, handler) => { const [sx, sy] = snap(x, y, true); if (objName) world.obj(objName, sx, sy); world.say(sx, sy, handler); return [sx, sy]; };
  const L = (skin, hair, style, shirt, pants, o) => Object.assign({ skin, hair, style, shirt, pants, shoes: '#eeeeee' }, o || {});
  const addNpc = (id, name, x, y, dir, look, o) => { const [sx, sy] = snap(x, y, false); M.portraits[name] = look; S.npcs.cumbica.push(Object.assign({ id, name, x: sx, y: sy, dir, look }, o)); return [sx, sy]; };
  const hook = (id, fn) => { const n = S.npcs.cumbica.find(q => q.id === id); const orig = n.t; n.t = async (nn, G) => { if (await fn(nn)) return; if (typeof orig === 'function') await orig(nn, G); else if (typeof orig === 'string' && orig[0] === '@') await H[orig](nn); else if (orig) { for (const l of (Array.isArray(orig) ? orig : [orig])) await M.say(nn.name, l); } }; };
  const give = async (items, money, text) => { for (const [k, q] of items) M.addItem(k, q); if (money) M.G.money += money; M.audio.sfx('item'); await M.say(null, text); };
  const SP = {};

  // ---------- spots (posições reais dos objetivos) ----------
  SP.ball = spot(33, 90, 'box', '@bola_dudu');
  SP.stencilPark = [12, 89]; world.say(12, 89, '@stencil_parque');
  SP.stencilKara = [5, 69]; world.say(5, 69, '@stencil_karaoke');
  SP.dem1 = spot(43, 22, 'bush', '@avista1'); SP.dem2 = spot(36, 90, 'barrel', '@avista2'); SP.dem3 = spot(95, 57, 'tires', '@avista3');
  SP.pup = spot(8, 89, 'bush', '@filhote');
  SP.cl1 = spot(62, 71, 'crate', '@pista_cn1'); SP.cl2 = spot(45, 79, 'barrel', '@pista_cn2');
  addNpc('dudu', 'Dudu', 13, 83, 'down', L('#c89070', '#222', 'short', '#e04040', '#2a4a8a', { cap: '#e04040' }), { wander: 1, t: '@dudu_talk' });
  addNpc('tiao', 'Seu Tião', 28, 68, 'down', L('#d8a880', '#ccc', 'bald', '#fff', '#554', { extra: 'apron' }), { fixed: true, t: '@tiao_talk' });

  // ---------- handlers ----------
  H['@dudu_talk'] = async (n) => {
    if (fl('s4_done')) return M.say(n.name, 'Minha bolinha voltou! Agora o cachorro do vizinho não tem desculpa.');
    if (fl('s4_ball')) { setf('s4_done'); M.delItem('bola'); await M.say(n.name, 'MINHA BOLA! Tava no meio do mato mesmo? Valeu, Gabe! Toma, meu pai deixou eu te dar isso.'); return give([['brinquedo', 2], ['racaoR', 1]], 0, 'Gabe ganhou 2x Brinquedo Favorito e 1x Ração Reforçada!'); }
    if (!fl('s4_acc')) { setf('s4_acc'); return M.say(n.name, 'Gabe! Chutei minha bola pra longe e sumiu lá pros lados da Cidade Jardim, perto do mato. Acha pra mim? Eu não posso sair do parque sozinho!'); }
    return M.say(n.name, 'Foi pros lados da Cidade Jardim, na grama alta lá embaixo. Uma caixinha de papelão perto do mato, acho.');
  };
  H['@bola_dudu'] = async () => { if (!fl('s4_acc')) return M.say(null, 'Uma caixa de papelão no mato. Só tem folhas.'); if (fl('s4_ball')) return M.say(null, 'Já pegou a bola daqui.'); setf('s4_ball'); M.addItem('bola'); M.audio.sfx('item'); await M.say(null, 'Dentro da caixa: uma bolinha de borracha meio mordida, escrito "DUDU" com canetinha. Achou!'); };
  H['@tiao_talk'] = async (n) => {
    if (fl('s5_done') || fl('s5_has')) return M.say(n.name, fl('s5_done') ? 'A Vovó Zefa gostou? O segredo é fermentar com paciência. E nunca contar a receita.' : 'Leva logo antes que esfrie! A Vovó Zefa mora aqui perto da Av. Santos Dumont.');
    if (!fl('starter')) return M.say(n.name, 'Pão quente! Só a padaria tá fechada pro balcão, mas a fornada eu ainda faço.');
    setf('s5_has'); M.addItem('pao'); M.audio.sfx('item'); await M.say(n.name, 'Gabe! Faz um favor? A Vovó Zefa encomendou pão e meu pé tá doendo. Leva pra ela, ela fica lá perto da Casa da Gabe!'); await M.say(null, 'Gabe recebeu o Pão Quente.');
  };
  hook('zefa', async (n) => { if (fl('s5_has') && !fl('s5_done')) { setf('s5_done'); M.delItem('pao'); await M.say(n.name, 'Ai, o pão do Tião! Quentinho, do jeito que eu gosto. Toma, filha, pelo trabalho.'); await give([['biscoito', 1]], 150, 'Gabe ganhou 1x Biscoito Especial e R$ 150!'); return true; } });
  const stencil = (flag, text) => async () => { await M.say(null, text); if (!fl(flag)) { setf(flag); M.audio.sfx('item'); await M.say(null, 'Gabe anotou a pista no caderninho.'); } await stencilCheck(); };
  const stencilCheck = async () => { if (fl('gm1') && fl('gm2') && fl('gm3') && !fl('gm_done')) { setf('gm_done'); await M.say(null, 'As três pistas se encaixam: o cachorro uivando, a lua e a seta apontam pro mesmo lugar — o banco do Parque Linear!'); await give([['osso', 2], ['lasanhaPifPaf', 1]], 200, 'Debaixo do banco, uma latinha de tinta com um bilhete: "Cumbica é de quem cuida. — Codajas". Gabe ganhou 2x Osso Revivedor, 1x Lasanha Pif Paf e R$ 200!'); } };
  const origGraf = H['@grafite_codajas'];
  H['@grafite_codajas'] = async () => { await origGraf(); if (!fl('gm1')) { setf('gm1'); await M.say(null, 'Um detalhe: embaixo do uivo, um stencil minúsculo com uma LUA riscada. Parece uma pista de alguma coisa maior.'); } else await stencilCheck(); };
  H['@stencil_parque'] = stencil('gm2', 'No pedestal da estátua do parque, alguém estampou com spray um CACHORRO UIVANDO. A assinatura é um "C" pequeno.');
  H['@stencil_karaoke'] = stencil('gm3', 'Na parede lateral do Karaokê, um stencil de SETA apontando pro sul, com um "C" pequeno do lado.');
  H['@sapo_hook'] = null;
  hook('sapo', async (n) => {
    if (fl('s7_done')) return false;
    if (!fl('s7_acc') && nb() >= 1) { setf('s7_acc'); await M.say(n.name, 'Gabe, tá vendo pegada estranha por aí? Gente jura que viu demônio zombeteiro rondando o Bosque, a Cidade Jardim e a Vila Nova. Dá uma olhada nesses três pontos pra mim?'); await M.say(null, 'Missão: investigar três avistamentos de demônios.'); return true; }
    return false;
  });
  const sight = (flag, text, nextHint) => async () => {
    if (!fl('s7_acc')) return M.say(null, 'Marcas esquisitas no chão. Melhor perguntar pro Zé do Sapo no Bosque se alguém reclamou disso.');
    if (fl(flag)) return M.say(null, 'Você já examinou isso. As pegadas são as mesmas.');
    setf(flag); M.audio.sfx('item'); await M.say(null, text);
    if (fl('dem1') && fl('dem2') && fl('dem3') && !fl('s7_done')) {
      setf('s7_done'); await M.say(null, 'As três pegadas formam um triângulo... e um riso rouco ecoa. Um Demônio Zombeteiro pula do escuro!');
      const lv = Math.max(10, 8 + nb() * 3), demon = D.makeDemon(lv, nb() >= 5 ? 'industrial' : 'cidade', 'pestilento');
      const r = await M.battle({ foes: [demon], wild: true, noRecruit: true, bg: 'rua' });
      if (r === 'lose') { await Wd.blackout(); return; } await M.fadeIn(250); M.audio.play('cumbica');
      await give([['coleira', 1], ['racao', 3]], 300, 'O demônio fugiu deixando pra trás um pacote. Gabe ganhou 1x Coleira de Confiança, 3x Ração Premium e R$ 300!');
    } else if (nextHint) await M.say(null, nextHint);
  };
  H['@avista1'] = sight('dem1', 'Pegadas enormes, com garras, atravessam o mato do Bosque e somem na trilha. Cheiram a enxofre e pipoca.', 'Faltam os outros pontos: Cidade Jardim e Vila Nova.');
  H['@avista2'] = sight('dem2', 'No fundo do barril, marcas de dentes em volta de uma ração rasgada. Alguém muito faminto esteve aqui.', 'Falta examinar mais um ponto.');
  H['@avista3'] = sight('dem3', 'Pneus marcados com riscos vermelhos. Tem pegadas de garra por cima, como se alguém tivesse brincado de pular os pneus.', 'Falta examinar mais um ponto.');
  hook('helena', async (n) => {
    if (fl('s8_done')) return false;
    if (fl('s8_acc') && owns('pelucia')) { setf('s8_done'); await M.say(n.name, 'Você achou e recrutou o filhote! Ele chegou a fugir três vezes da clínica. Cuida bem dele. Isso aqui é por conta da casa.'); await give([['osso', 1], ['lasanhaPifPaf', 2], ['racaoR', 3]], 0, 'Gabe ganhou 1x Osso Revivedor, 2x Lasanha Pif Paf e 3x Ração Reforçada!'); return true; }
    if (!fl('s8_acc') && fl('starter')) { setf('s8_acc'); await M.say(n.name, 'Gabe, fugiu um filhote de Pelúcia da clínica! Ele é tímido e gosta de moita. Procura no Parque Linear, no sudoeste. Convence ele a entrar na sua matilha: confiança, petisco e paciência.'); return true; }
    return false;
  });
  H['@filhote'] = async () => {
    if (!fl('s8_acc')) return M.say(null, 'Uma moita. Alguma coisa se mexeu... mas parou quando você olhou.');
    if (owns('pelucia')) return M.say(null, 'A moita está vazia. O filhote agora é da sua matilha.');
    await M.say(null, 'Dois olhinhos brilham na moita. O filhote de Pelúcia sai tremendo!'); return Wd.wild('pelucia', 12, 'campo');
  };
  hook('guarda1', async (n) => {
    if (fl('s9_done')) return false;
    if (fl('s9_c1') && fl('s9_c2')) { setf('s9_done'); await M.say(n.name, 'Esse símbolo da Coleira Negra de novo... e nos dois lugares. Eles estão marcando território por onde os demônios passam. Vou avisar o pessoal. Toma, pelo serviço, Gabe.'); await give([['coleira', 2]], 400, 'Gabe ganhou 2x Coleira de Confiança e R$ 400!'); return true; }
    if (!fl('s9_acc') && nb() >= 3) { setf('s9_acc'); await M.say(n.name, 'Gabe, tem uma marca esquisita pichada pela cidade: uma coleira preta com tacha vermelha. Achei uma perto da Praça Vicente e outra ali na Cidade Jardim. Passa lá e me conta o que vê?'); return true; }
    return false;
  });
  const clue = (flag, text) => async () => { if (!fl('s9_acc')) return M.say(null, 'Uma coleira preta com tacha vermelha riscada no chão. Melhor mostrar pro Guarda Cabral.'); if (fl(flag)) return M.say(null, 'Você já anotou essa marca.'); setf(flag); M.audio.sfx('item'); await M.say(null, text); if (fl('s9_c1') && fl('s9_c2')) await M.say(null, 'Duas marcas iguais. Hora de voltar ao Guarda Cabral.'); };
  H['@pista_cn1'] = clue('s9_c1', 'Atrás da caixa, uma coleira preta com tachas vermelhas desenhada no muro. Embaixo, a data de ontem.');
  H['@pista_cn2'] = clue('s9_c2', 'Um barril marcado com o mesmo símbolo: a coleira negra. Alguém usa os barris como placa de "território".');

  // ---------- metadados das missões ----------
  const npcPos = (id) => { const n = ((Wd.npcs && Wd.npcs.cumbica) || S.npcs.cumbica).find(q => q.id === id); return n ? [n.x, n.y] : null; };
  const doorLoc = (door, label, inner) => ({ map: 'cumbica', x: door[0], y: door[1], door: true, label, inner });
  const nearestOf = (list) => { // escolhe o ponto mais próximo (distância de Manhattan) da lista de {x,y,label}
    const p = Wd.p || { x: 38, y: 36 }; return list.slice().sort((a, b) => Math.abs(a.x - p.x) + Math.abs(a.y - p.y) - (Math.abs(b.x - p.x) + Math.abs(b.y - p.y)))[0];
  };
  const mk = (id, name, desc, o) => S.missions.push(Object.assign({ id, name, main: false, desc, prog: null, where: null }, o));
  const byId = (id) => S.missions.find(q => q.id === id);
  const meta = (id, o) => Object.assign(byId(id), o);
  const gymName = (i) => P.gyms[i] ? P.gyms[i].name : '';

  meta('m1', { giver: 'Zé do Alicate', req: () => null, loc: () => { const z = npcPos('ze'); return { map: 'cumbica', x: z[0], y: z[1], label: 'Zé do Alicate' }; },
    marks: [{ npc: 'ze', k: 'offer', when: (G) => !G.flags.starter }] });
  meta('m2', { giver: 'Líderes dos ginásios', req: () => fl('starter') ? null : 'Escolha seu primeiro cachorro com o Zé.',
    loc: () => { if (nb() >= 8) return doorLoc(P.champion, 'Salão do Campeão', { map: 'campeao', x: 7, y: 4 }); const g = P.gyms[nb() + 1]; return doorLoc(g.door, gymName(nb() + 1), { map: 'gym' + (nb() + 1), x: 7, y: 4 }); } });
  meta('m3', { giver: 'Zé do Alicate', req: () => nb() >= 4 ? null : 'Tenha 4 insígnias.', loc: () => { if (fl('peca')) { const z = npcPos('ze'); return { map: 'cumbica', x: z[0], y: z[1], label: 'Zé do Alicate' }; } const h = Object.keys(world.inter).find(k => world.inter[k] === '@achado_peca'); return h ? { map: 'cumbica', x: h % world.w, y: Math.floor(h / world.w), label: 'Pallet da Peça' } : { map: 'cumbica', x: P.galpao[0], y: P.galpao[1] + 2, label: 'Galpão' }; },
    marks: [{ npc: 'ze', k: 'ready', when: () => fl('peca') && !fl('peca_given') }, { npc: 'ze', k: 'offer', when: () => nb() >= 5 && !fl('peca') && !fl('peca_given') }, { npc: 'ze', k: 'locked', when: () => fl('starter') && nb() >= 1 && nb() < 5 }] });
  meta('m4', { giver: 'Mestre Betoneira / Capitã Bia', req: () => nb() >= 5 ? null : 'Tenha 5 insígnias.', loc: () => fl('chave') ? doorLoc(P.galpao, 'Galpão Abandonado', { map: 'galpao', x: 7, y: 4 }) : doorLoc(P.gyms[6].door, gymName(6), { map: 'gym6', x: 7, y: 4 }) });
  meta('m5', { giver: 'Comandante Valdemar', req: () => nb() >= 8 || fl('bia') ? null : 'Conquiste as 8 insígnias.', loc: () => doorLoc(P.champion, 'Salão do Campeão', { map: 'campeao', x: 7, y: 4 }) });
  meta('s1', { giver: 'Moradores de Cumbica', req: () => fl('starter') ? null : 'Escolha seu primeiro cachorro com o Zé.', loc: () => { const m = world, p = Wd.p || { x: 38, y: 36 }; let best = null, bd = 1e9; for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) if (m.g[m.i(x, y)] === 'tall' && !m.sol[m.i(x, y)] && R0.has(x + ',' + y)) { const d = Math.abs(x - p.x) + Math.abs(y - p.y); if (d < bd && !(Q.gateAt(x, y))) { bd = d; best = { x, y }; } } return best ? { map: 'cumbica', x: best.x, y: best.y, label: 'Grama alta mais próxima' } : null; } });
  const S2 = [['f_benj', '@moita_benjamim', 'Moita da Praça Benjamim'], ['f_bosque', '@achado_bosque', 'Caixa no Bosque dos Sapos'], ['f_grafite', '@achado_grafite', 'Lixeira dos Grafites'], ['f_amar', '@achado_amarildo', 'Caixa da Praça do Amarildo'], ['f_vila', '@achado_vila', 'Caixa do campinho da Vila Nova']];
  const inters = (h) => Object.keys(world.inter).filter(k => world.inter[k] === h).map(Number).map(k => ({ x: k % world.w, y: Math.floor(k / world.w) }));
  meta('s2', { giver: 'Moradores de Cumbica', req: () => fl('starter') ? null : 'Escolha seu primeiro cachorro com o Zé.', loc: () => { const c = []; for (const [f, h, l] of S2) if (!fl(f)) inters(h).forEach(p => c.push(Object.assign({ label: l, map: 'cumbica' }, p))); return nearestOf(c) || null; } });
  meta('s3', { giver: 'Rumores de Cumbica', req: () => fl('starter') ? null : 'Escolha seu primeiro cachorro com o Zé.', loc: () => { const c = []; [['rei', '@moita_benjamim', 'Moita da Praça Benjamim'], ['gelo', '@moita_bosque', 'Moita do Bosque dos Sapos'], ['fantasma', '@grafite_codajas', 'Mural dos Grafites']].forEach(([k, h, l]) => { if (!owns(k)) inters(h).forEach(p => c.push(Object.assign({ label: l, map: 'cumbica' }, p))); }); return nearestOf(c) || null; } });
  const pt = (p, label) => ({ map: 'cumbica', x: p[0], y: p[1], label });
  mk('s4', 'A Bola do Dudu', 'Dudu chutou a bola longe e não pode sair do Parque Linear. Ajude o garoto a encontrá-la.', { giver: 'Dudu', req: () => fl('starter') ? null : 'Escolha seu primeiro cachorro com o Zé.', obj: () => fl('s4_done') ? 'Entregue.' : fl('s4_ball') ? 'Devolva a bola ao Dudu, no Parque Linear.' : fl('s4_acc') ? 'Procure a caixa de papelão na grama alta da Cidade Jardim.' : 'Fale com o Dudu no Parque Linear.', status: () => fl('s4_done') ? 2 : fl('s4_acc') ? 1 : 0, reward: '2 Brinquedos + Ração Reforçada',
    loc: () => fl('s4_ball') || !fl('s4_acc') ? pt(npcPos('dudu'), 'Dudu') : pt(SP.ball, 'Caixa de papelão'), marks: [{ npc: 'dudu', k: 'offer', when: () => !fl('s4_acc') && fl('starter') }, { npc: 'dudu', k: 'ready', when: () => fl('s4_ball') && !fl('s4_done') }] });
  mk('s5', 'Pão Quente pra Vovó Zefa', 'Seu Tião está com o pé machucado e precisa que alguém entregue a encomenda da Vovó Zefa.', { giver: 'Seu Tião', req: () => fl('starter') ? null : 'Escolha seu primeiro cachorro com o Zé.', obj: () => fl('s5_done') ? 'Entregue.' : fl('s5_has') ? 'Leve o pão à Vovó Zefa, perto da Casa da Gabe.' : 'Fale com o Seu Tião, ao lado da padaria.', status: () => fl('s5_done') ? 2 : fl('s5_has') ? 1 : 0, reward: 'Biscoito Especial + R$ 150',
    loc: () => fl('s5_has') ? pt(npcPos('zefa'), 'Vovó Zefa') : pt(npcPos('tiao'), 'Seu Tião'), marks: [{ npc: 'tiao', k: 'offer', when: () => !fl('s5_has') && fl('starter') }, { npc: 'zefa', k: 'ready', when: () => fl('s5_has') && !fl('s5_done') }] });
  mk('s6', 'O Mistério do Grafite Fantasma', 'Um stencil misterioso aparece em vários pontos de Cumbica, sempre assinado com um "C". Quem é Codajas e o que ele quer dizer?', { giver: 'Mural dos Grafites', req: () => nb() >= 4 ? null : 'Chegue ao Caminho dos Grafites (4 insígnias).', obj: () => fl('gm_done') ? 'Mistério resolvido.' : `Ache os stencils: Grafites (${fl('gm1') ? 'ok' : 'falta'}), Parque Linear (${fl('gm2') ? 'ok' : 'falta'}), Karaokê (${fl('gm3') ? 'ok' : 'falta'}).`, status: () => fl('gm_done') ? 2 : (fl('gm1') || fl('gm2') || fl('gm3')) ? 1 : 0, prog: () => `${['gm1', 'gm2', 'gm3'].filter(fl).length}/3`, reward: '2 Ossos + Lasanha + R$ 200',
    loc: () => { const c = []; if (!fl('gm1')) inters('@grafite_codajas').forEach(p => c.push(Object.assign({ label: 'Mural dos Grafites', map: 'cumbica' }, p))); if (!fl('gm2')) c.push({ x: SP.stencilPark[0], y: SP.stencilPark[1], label: 'Pedestal do Parque Linear', map: 'cumbica' }); if (!fl('gm3')) c.push({ x: SP.stencilKara[0], y: SP.stencilKara[1], label: 'Parede do Karaokê', map: 'cumbica' }); return nearestOf(c) || pt(SP.stencilPark, 'Parque Linear'); } });
  mk('s7', 'Avistamentos Demoníacos', 'Moradores juram ter visto Demônios Zombeteiros rondando. O Zé do Sapo quer que alguém investigue as pegadas.', { giver: 'Zé do Sapo', req: () => nb() >= 1 ? null : 'Tenha 1 insígnia.', obj: () => fl('s7_done') ? 'Demônio expulso.' : !fl('s7_acc') ? 'Fale com o Zé do Sapo, no Bosque.' : `Examine as pegadas: Bosque (${fl('dem1') ? 'ok' : 'falta'}), Cidade Jardim (${fl('dem2') ? 'ok' : 'falta'}), Vila Nova (${fl('dem3') ? 'ok' : 'falta'}).`, status: () => fl('s7_done') ? 2 : fl('s7_acc') ? 1 : 0, prog: () => `${['dem1', 'dem2', 'dem3'].filter(fl).length}/3`, reward: 'Coleira + 3 Rações + R$ 300',
    loc: () => { if (!fl('s7_acc')) return pt(npcPos('sapo'), 'Zé do Sapo'); const c = [['dem1', SP.dem1, 'Pegadas no Bosque'], ['dem2', SP.dem2, 'Barril na Cidade Jardim'], ['dem3', SP.dem3, 'Pneus na Vila Nova']].filter(a => !fl(a[0])).map(a => ({ x: a[1][0], y: a[1][1], label: a[2], map: 'cumbica' })); return nearestOf(c) || null; }, marks: [{ npc: 'sapo', k: 'offer', when: () => !fl('s7_acc') && nb() >= 1 }] });
  mk('s8', 'O Filhote Fujão', 'Um filhote de Pelúcia fugiu da clínica da Dra. Helena. Encontre-o e convença-o a entrar na matilha.', { giver: 'Dra. Helena', req: () => fl('starter') ? null : 'Escolha seu primeiro cachorro com o Zé.', obj: () => fl('s8_done') ? 'Concluída.' : owns('pelucia') ? 'Volte à Dra. Helena na clínica.' : fl('s8_acc') ? 'Procure o filhote na moita do Parque Linear e recrute-o.' : 'Fale com a Dra. Helena, na Praça Benjamim.', status: () => fl('s8_done') ? 2 : fl('s8_acc') ? 1 : 0, reward: 'Osso + 2 Lasanhas + 3 Rações',
    loc: () => fl('s8_acc') && !owns('pelucia') ? pt(SP.pup, 'Moita do filhote') : pt(npcPos('helena'), 'Dra. Helena'), marks: [{ npc: 'helena', k: 'offer', when: () => !fl('s8_acc') && fl('starter') }, { npc: 'helena', k: 'ready', when: () => fl('s8_acc') && owns('pelucia') && !fl('s8_done') }] });
  mk('s9', 'Marcas da Coleira Negra', 'Símbolos da Coleira Negra apareceram pichados pela cidade. O Guarda Cabral quer saber onde eles estão.', { giver: 'Guarda Cabral', req: () => nb() >= 3 ? null : 'Tenha 3 insígnias.', obj: () => fl('s9_done') ? 'Informado.' : fl('s9_c1') && fl('s9_c2') ? 'Volte ao Guarda Cabral.' : !fl('s9_acc') ? 'Fale com o Guarda Cabral, na Av. Monteiro Lobato.' : `Anote as marcas: Praça Vicente (${fl('s9_c1') ? 'ok' : 'falta'}), Cidade Jardim (${fl('s9_c2') ? 'ok' : 'falta'}).`, status: () => fl('s9_done') ? 2 : fl('s9_acc') ? 1 : 0, prog: () => `${['s9_c1', 's9_c2'].filter(fl).length}/2`, reward: '2 Coleiras + R$ 400',
    loc: () => { if (!fl('s9_acc') || (fl('s9_c1') && fl('s9_c2'))) return pt(npcPos('guarda1'), 'Guarda Cabral'); const c = [['s9_c1', SP.cl1, 'Marca perto da Praça Vicente'], ['s9_c2', SP.cl2, 'Marca na Cidade Jardim']].filter(a => !fl(a[0])).map(a => ({ x: a[1][0], y: a[1][1], label: a[2], map: 'cumbica' })); return nearestOf(c); }, marks: [{ npc: 'guarda1', k: 'offer', when: () => !fl('s9_acc') && nb() >= 3 }, { npc: 'guarda1', k: 'ready', when: () => fl('s9_c1') && fl('s9_c2') && !fl('s9_done') }, { npc: 'guarda1', k: 'locked', when: () => fl('starter') && nb() < 3 && nb() >= 1 }] });
  // missões novas usam "reward"; as antigas usam "reward" também (campo único)
  S.missions.forEach(q => { if (!q.reward) q.reward = '—'; q.where = q.where || (() => { const l = q.loc && q.loc(M.G); return l ? l.label : 'Sem local fixo'; }); });

  // ---------- minibosses e chefes regionais (Demônios Zombeteiros) ----------
  D.SP.risonho = D.DEMON_SP;
  const demonLook = L('#7a3a8a', '#222', 'short', '#5a2a6a', '#321a44');
  const BOSSES = [
    { id: 'boss_bosque', flag: 'boss1', name: 'Capataz do Bosque', role: 'miniboss', lv: 15, at: [30, 9], zone: 'bosque', bg: 'campo', need: 1, reward: [['coleira', 1], ['racaoR', 3]], money: 600, label: 'Capataz do Bosque dos Sapos', taunt: 'HAHAHA! Esse Bosque é meu! Cada sapo paga pedágio!', win: 'Tá bom, tá bom! Saio do Bosque... mas o Rei Risonho vai rir por último!' },
    { id: 'boss_industrial', flag: 'boss2', name: 'Capataz da Sucata', role: 'miniboss', lv: 31, at: [66, 83], zone: 'industrial', bg: 'industrial', need: 5, reward: [['coleira', 2], ['lasanhaPifPaf', 2]], money: 1500, label: 'Capataz do Distrito Industrial', taunt: 'Sucata, ferrugem e RISADA! Ninguém passa pela minha oficina!', win: 'Minha sucata... desmontada por um cachorrinho!' },
    { id: 'boss_vila', flag: 'boss3', name: 'Rei Risonho', role: 'chefe', lv: 37, at: [92, 70], zone: 'vila', bg: 'noite', need: 6, reward: [['coleira', 3], ['osso', 2], ['lasanhaPifPaf', 3]], money: 3000, label: 'Rei Risonho da Vila Nova', taunt: 'Sou o Rei Risonho! Meu riso derruba muralha, cão e coroa!', win: 'Impossível! Ninguém sobrevive à minha Gargalhada Final... exceto quem não tem medo de rir de volta.' },
  ];
  for (const b of BOSSES) {
    addNpc(b.id, b.name, b.at[0], b.at[1], 'down', demonLook, { dog: 'risonho', hue: D.DEMON_ROLES[b.role].hue, fixed: true, when: () => nb() >= b.need && !fl(b.flag), t: async (n) => {
      await M.say(n.name, b.taunt); await M.say(null, b.role === 'chefe' ? 'Chefe regional! Ele vai preparar a Gargalhada Final: quando ele acumular risadas, cure ou troque de cachorro!' : 'Capataz! De tempos em tempos ele acumula risadas para um golpe devastador.');
      const d = D.makeDemon(b.lv, b.zone, b.role); d.name = b.name;
      const r = await M.battle({ foes: [d], wild: true, noRecruit: true, bg: b.bg, boss: true });
      if (r === 'lose') { await Wd.blackout(); return; } await M.fadeIn(250); M.audio.play(Wd.map().music || 'cumbica');
      if (r !== 'win') return; setf(b.flag); await M.say(n.name, b.win); await give(b.reward, b.money, `Recompensa: R$ ${b.money} e itens para a matilha!`);
    } });
  }
  mk('s10', 'Os Chefes de Região', 'Demônios Zombeteiros mais fortes dominam três regiões de Cumbica. Enfrente os capatazes e o Rei Risonho.', { giver: 'Cumbica inteira', req: () => nb() >= 1 ? null : 'Tenha 1 insígnia.', obj: () => fl('boss1') && fl('boss2') && fl('boss3') ? 'Os três chefes foram expulsos.' : `Chefes: Bosque (${fl('boss1') ? 'ok' : nb() >= 1 ? 'falta' : 'bloqueado'}), Indústria (${fl('boss2') ? 'ok' : nb() >= 5 ? 'falta' : 'requer 5 insígnias'}), Vila Nova (${fl('boss3') ? 'ok' : nb() >= 6 ? 'falta' : 'requer 6 insígnias'}).`, status: () => fl('boss1') && fl('boss2') && fl('boss3') ? 2 : nb() >= 1 ? 1 : 0, prog: () => `${['boss1', 'boss2', 'boss3'].filter(fl).length}/3`, reward: 'Coleiras, Lasanhas, Ossos e até R$ 3000',
    loc: () => { const c = BOSSES.filter(b => !fl(b.flag) && nb() >= b.need).map(b => { const n = npcPos(b.id); return { x: n[0], y: n[1], label: b.label, map: 'cumbica' }; }); return nearestOf(c) || null; } });

  // ---------- regiões ----------
  const REG = [[23, 2, 46, 28, 'Bosque dos Sapos'], [25, 49, 33, 54, 'Base dos Mad Dogs'], [11, 63, 23, 72, 'Caminho dos Grafites'], [4, 78, 21, 91, 'Lazer: Parque Linear'], [36, 64, 47, 72, 'Lazer: Praça Benjamim'], [35, 43, 47, 58, 'Praça Central (Cummins)'],
    [56, 2, 83, 28, 'Região Aeroportuária / Base Aérea'], [84, 2, 102, 28, 'Região Aeroportuária'], [56, 73, 82, 95, 'Distrito Industrial'], [56, 30, 82, 72, 'Região dos Ginásios (Leste)'], [84, 29, 102, 95, 'Vila Nova Cumbica'],
    [2, 55, 54, 72, 'Centro Comercial'], [25, 77, 46, 93, 'Cidade Jardim (Residencial)'], [2, 2, 22, 52, 'Jardim Cumbica / CEU'], [23, 30, 54, 48, 'Vila Nova (Residencial)']];
  Q.regionAt = (x, y, mapId) => { if (mapId && mapId !== 'cumbica') return (MAPS[mapId] && MAPS[mapId].name) || mapId; for (const [a, b, c, d, n] of REG) if (x >= a && x <= c && y >= b && y <= d) return n; return 'Cumbica'; };
  S.missions.forEach(q => { q.region = (G) => { const l = q.loc && q.loc(G); return l ? Q.regionAt(l.x, l.y, l.map) : '—'; }; });

  // ---------- A* ----------
  Q.gateAt = (x, y) => world.dyn.find(d => d.x === x && d.y === y && d.solid && d.solid(M.G.flags));
  const heapPush = (h, n) => { h.push(n); let i = h.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (h[p].f <= h[i].f) break; [h[p], h[i]] = [h[i], h[p]]; i = p; } };
  const heapPop = (h) => { const top = h[0], last = h.pop(); if (h.length) { h[0] = last; let i = 0; for (;;) { let l = 2 * i + 1, r = l + 1, s = i; if (l < h.length && h[l].f < h[s].f) s = l; if (r < h.length && h[r].f < h[s].f) s = r; if (s === i) break; [h[s], h[i]] = [h[i], h[s]]; i = s; } } return top; };
  // Caminha em tiles livres; portas (warps) só como destino; barreiras de insígnia só se allowGates (custo alto, registradas).
  Q.astar = (m, sx, sy, gx, gy, allowGates, avoidNpcs) => {
    const W = m.w, id = (x, y) => y * W + x, gates = new Map(), flags = M.G.flags, npcs = new Set();
    if (avoidNpcs && Wd.npcs && Wd.mapId === m.id) for (const n of (Wd.npcs[m.id] || [])) if (!n.when || n.when(flags, M.G)) { npcs.add(id(n.x, n.y)); if (n.mv) npcs.add(id(n.mv.tx, n.mv.ty)); }
    for (const d of m.dyn) if (d.solid && d.solid(flags)) gates.set(id(d.x, d.y), d);
    const targetBlocked = (m.sol[id(gx, gy)] && !m.warps[id(gx, gy)]) || (gates.has(id(gx, gy)) && !allowGates);
    const isGoal = (x, y) => x === gx && y === gy || (targetBlocked && Math.abs(x - gx) + Math.abs(y - gy) === 1 && !m.warps[id(x, y)]);
    const best = new Map([[id(sx, sy), 0]]), from = new Map(), open = []; heapPush(open, { x: sx, y: sy, g: 0, f: Math.abs(sx - gx) + Math.abs(sy - gy) });
    let n = 0;
    while (open.length && n++ < 40000) {
      const c = heapPop(open); if (c.g > best.get(id(c.x, c.y))) continue;
      if (isGoal(c.x, c.y)) { const path = []; let k = id(c.x, c.y); while (k !== undefined) { path.push([k % W, Math.floor(k / W)]); k = from.get(k); } path.reverse(); const crossed = []; path.forEach(([x, y]) => { const g = gates.get(id(x, y)); if (g && !crossed.includes(g)) crossed.push(g); }); return { path, gates: crossed }; }
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const x = c.x + dx, y = c.y + dy; if (!m.inb(x, y)) continue; const k = id(x, y);
        if (m.sol[k] && !(m.warps[k] && x === gx && y === gy)) continue;
        if (m.warps[k] && !(x === gx && y === gy)) continue;
        if (npcs.has(k) && !(x === gx && y === gy)) continue;
        let cost = 1; if (gates.has(k)) { if (!allowGates) continue; cost = 30; }
        const g = c.g + cost; if (g < (best.has(k) ? best.get(k) : 1e9)) { best.set(k, g); from.set(k, id(c.x, c.y)); heapPush(open, { x, y, g, f: g + Math.abs(x - gx) + Math.abs(y - gy) }); }
      }
    }
    return null;
  };

  // ---------- rastreamento ----------
  const DIRW = ['leste', 'sudeste', 'sul', 'sudoeste', 'oeste', 'noroeste', 'norte', 'nordeste'];
  const dirWord = (dx, dy) => DIRW[(Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) + 8) % 8];
  Q.tracked = () => { const G = M.G, q = S.missions.find(x => x.id === G.flags.trackedMission && x.status(G) === 1); return q || null; };
  const warpReq = (w) => { if (!w) return null; if (w.need && !(M.G.flags[w.need] || M.hasItem(w.need))) return w.msg || 'Porta trancada: falta algo para abrir.'; if (w.badges != null && nb() < w.badges) return `Entrada bloqueada: precisa de ${w.badges} insígnia(s) (você tem ${nb()}).`; return null; };
  let cache = { key: '', info: null };
  Q.info = () => {
    const G = M.G; if (!G || !Wd.p) return null;
    const q = Q.tracked(); let tgt = null, title = null;
    if (q) { tgt = q.loc ? q.loc(G) : null; title = q.name; } else if (G.flags.waypoint) { tgt = G.flags.waypoint; title = tgt.label; }
    if (!tgt) return q ? { title, noLoc: true, objective: typeof q.obj === 'function' ? q.obj(G) : q.obj } : null;
    const p = Wd.p, here = Wd.mapId, m = MAPS[here];
    let gx, gy, label = tgt.label, door = null, note = '';
    if (tgt.inner && here === tgt.inner.map) { gx = tgt.inner.x; gy = tgt.inner.y; }
    else if (here === tgt.map) { gx = tgt.x; gy = tgt.y; if (tgt.door) { door = tgt; note = 'Entrada: ' + label; } }
    else { const k = Object.keys(m.warps).find(k => m.warps[k].to === tgt.map || m.warps[k].to === 'cumbica'); if (k == null) return { title, label, noLoc: true, objective: '' }; gx = k % m.w; gy = Math.floor(k / m.w); note = 'Objetivo fora deste lugar: siga para a saída.'; label = 'Saída'; }
    const nk = (Wd.npcs[here] || []).map(n => n.x + ',' + n.y).join(';'), ck = [here, p.x, p.y, gx, gy, nb(), q && q.id, Object.keys(G.flags).length, nk].join('|');
    if (cache.key === ck) return cache.info;
    let r = Q.astar(m, p.x, p.y, gx, gy, false, true) || Q.astar(m, p.x, p.y, gx, gy, false), blocked = null;
    if (!r) { const r2 = Q.astar(m, p.x, p.y, gx, gy, true); if (r2 && r2.gates.length) { const g = r2.gates[0]; blocked = `Região bloqueada: ${g.msg || 'precisa de mais insígnias.'}`; r = r2; } else r = r2; }
    if (!blocked && door) { const w = world.warps[world.i(door.x, door.y)]; blocked = warpReq(w); }
    const path = r ? r.path : []; const dist = r ? path.length - 1 : Math.abs(gx - p.x) + Math.abs(gy - p.y);
    const look = path[Math.min(path.length - 1, 6)] || [gx, gy];
    const info = { title, q, objective: q ? (typeof q.obj === 'function' ? q.obj(G) : q.obj) : 'Ponto marcado no mapa', label, gx, gy, map: here, path, dist: Math.max(0, dist), dir: dirWord(look[0] - p.x, look[1] - p.y), blocked, note, found: !!r };
    cache = { key: ck, info }; return info;
  };
  Q.setWaypoint = (wp) => { const G = M.G; G.flags.trackedMission = null; G.flags.waypoint = wp; cache.key = ''; M.Save.save(); };
  Q.track = (id) => { const G = M.G; G.flags.trackedMission = id; G.flags.waypoint = null; cache.key = ''; M.Save.save(); };
  // remove marcador ao concluir e passa para a próxima missão principal ativa
  Q.autoTrack = () => {
    const G = M.G; if (!G) return; const cur = S.missions.find(x => x.id === G.flags.trackedMission);
    if (cur && cur.status(G) === 1) return;
    if (cur && cur.status(G) === 2 && G.flags.trackedMission) { G.flags.trackedMission = null; M.toast('Missão concluída: ' + cur.name); }
    if (!G.flags.trackedMission && !G.flags.waypoint) { const nx = S.missions.find(x => x.main && x.status(G) === 1); if (nx) G.flags.trackedMission = nx.id; }
    if (G.flags.waypoint && G.flags.waypoint.door && Wd.mapId !== G.flags.waypoint.map) G.flags.waypoint = null; // entrou no prédio: objetivo cumprido
    if (G.flags.waypoint && Wd.p && Wd.mapId === (G.flags.waypoint.map) && Wd.p.x === G.flags.waypoint.x && Wd.p.y === G.flags.waypoint.y) G.flags.waypoint = null;
  };

  // ---------- migração de saves antigos ----------
  Q.migrate = (G) => {
    const m = MAPS[G.map] || world; if (!MAPS[G.map]) G.map = 'cumbica';
    const valid = (x, y) => m.inb(x, y) && !m.sol[m.i(x, y)] && !(G.map === 'cumbica' && itemAt(x, y) && m.sol[m.i(x, y)]);
    let moved = false;
    if (!valid(G.x, G.y)) {
      const reach = G.map === 'cumbica' ? R0 : M.reach(m, m.start[0], m.start[1]);
      let best = null, bd = 1e9;
      for (const k of reach) { const [x, y] = k.split(',').map(Number); if (m.warps[m.i(x, y)] || m.inter[m.i(x, y)] || m.dyn.some(d => d.x === x && d.y === y)) continue; if (G.map === 'cumbica' && itemAt(x, y)) continue; const d = Math.abs(x - G.x) + Math.abs(y - G.y); if (d < bd) { bd = d; best = [x, y]; } }
      if (best) { G.x = best[0]; G.y = best[1]; moved = true; } else { G.map = 'cumbica'; G.x = world.start[0]; G.y = world.start[1]; moved = true; }
    }
    if (G.flags.trackedMission && !S.missions.some(q => q.id === G.flags.trackedMission)) G.flags.trackedMission = null;
    G.flags.mapVer = 2; return moved;
  };

  // ---------- base do mapa (1 px por tile), usada no minimapa e no mapa M ----------
  const COL = { grass: '#7ac47a', tall: '#4a9a55', road: '#4a4e5a', roadH: '#4a4e5a', roadV: '#4a4e5a', walk: '#cfc9ba', dirt: '#c9a56f', flowers: '#8ad080', water: '#4a90e0', concrete: '#9a9ea8', gravel: '#a39a8c', court: '#3a8a7a', pitch: '#4fae5a', runway: '#3a3e4a', fence: '#8a5a30', chain: '#5a5e6a', cliff: '#b89870' };
  let baseCv = null;
  Q.base = () => {
    if (baseCv) return baseCv; const c = document.createElement('canvas'); c.width = world.w; c.height = world.h; const x = c.getContext('2d');
    for (let j = 0; j < world.h; j++) for (let i = 0; i < world.w; i++) { x.fillStyle = COL[world.g[j * world.w + i]] || '#7ac47a'; x.fillRect(i, j, 1, 1); }
    world.items.forEach(it => { if (it.b || it.n === 'tree') { x.fillStyle = it.b ? '#b8603a' : '#2f8a4c'; x.fillRect(it.x, it.y, it.w, it.h); } });
    return baseCv = c;
  };

  // ---------- pontos de interesse (mapa M, minimapa) ----------
  const kdoor = () => { const k = Object.keys(world.warps).find(k => world.warps[k].to === 'karaoke'); return k == null ? null : [k % world.w, Math.floor(k / world.w)]; };
  Q.pois = () => {
    const G = M.G, out = [];
    const add = (kind, label, p, extra) => { if (p) out.push(Object.assign({ kind, label, x: p[0], y: p[1] }, extra)); };
    add('home', 'Casa da Gabe', P.casa, { door: true }); add('service', 'Oficina do Zé', P.oficina, { door: true }); add('base', 'Base dos Mad Dogs', P.base, { door: true });
    add('shop', 'Mercado do Jorge', P.mercado, { door: true }); const nena = npcPos('nena'); add('shop', 'Petiscos da Dona Nena', nena);
    add('place', 'Karaokê Cumbica', kdoor(), { door: true }); add('danger', 'Galpão Abandonado', P.galpao, { door: true });
    for (let i = 1; i <= 8; i++) if (P.gyms[i]) add('gym', 'Ginásio ' + i + ': ' + P.gyms[i].name, P.gyms[i].door, { door: true, n: i, done: !!G.flags['badge' + i] });
    add('gym', 'Salão do Campeão', P.champion, { door: true, n: 9 });
    [[[40, 18], 'Bosque dos Sapos'], [[12, 88], 'Parque Linear Cumbica'], [[41, 66], 'Praça Benjamim / Clínica da Dra. Helena'], [[66, 33], 'Praça Sargento Amarildo'], [[93, 20], 'Aeroporto de Guarulhos (restrito)'], [[64, 8], 'Base Aérea (restrita)'], [[15, 71], 'Pátio dos Grafites']].forEach(([p, l]) => add('poi', l, p));
    for (const q of S.missions) { if (q.main || !q.marks) continue; const st = q.status(G); if (st !== 0) continue; const o = q.marks.find(k => k.k === 'offer' && k.when(G)); if (o) { const p = npcPos(o.npc); add('quest', q.name + ' (disponível)', p, { mission: q.id }); } }
    const t = Q.tracked(); if (t) { const l = t.loc && t.loc(G); if (l && l.map === 'cumbica') add('target', 'Rastreada: ' + t.name, [l.x, l.y], { mission: t.id, door: l.door }); }
    return out;
  };

  // ---------- indicadores sobre NPCs ----------
  const RANK = { locked: 1, offer: 2, ready: 3 };
  Q.indicator = (n) => {
    const G = M.G; let best = null;
    for (const q of S.missions) { if (!q.marks) continue; const st = q.status(G); if (st === 2) continue; for (const k of q.marks) if (k.npc === n.id && k.when(G) && (!best || RANK[k.k] > RANK[best.k])) best = { k: k.k, main: q.main }; }
    return best;
  };
  Q.drawIndicators = (ctx, cx, cy, npcs, lerp) => {
    const t = performance.now() / 260;
    for (const n of npcs) { if (n.excl > 0) continue; const ind = Q.indicator(n); if (!ind) continue; const [x, y] = lerp(n);
      const col = ind.k === 'locked' ? '#a4a9b2' : ind.main ? '#ffd23a' : '#4aa8ff', ch = ind.k === 'ready' ? '?' : '!';
      M.text(ctx, ch, Math.round((x * T - cx) * 2) + 11, Math.round((y * T - cy - 24) * 2 + Math.sin(t + x) * 2), col, 22, '#101820'); }
  };

  // ---------- desenho no mundo (caminho, alvo) e HUD ----------
  Q.drawWorld = (ctx, cx, cy) => {
    const info = Q.info(); if (!info || !info.path || info.map !== Wd.mapId) return; const t = performance.now() / 400;
    ctx.save(); ctx.globalAlpha = .75; ctx.fillStyle = info.blocked ? '#e05050' : '#ff5fa8';
    info.path.slice(1, 36).forEach(([x, y], i) => { if (i % 2 === 0 && x * T + T > cx && x * T < cx + 240 && y * T + T > cy && y * T < cy + 160) ctx.fillRect(x * T + 6, y * T + 6, 4, 4); });
    const bob = Math.sin(t) * 2; ctx.globalAlpha = 1; ctx.fillStyle = '#101820'; const gx = info.gx * T + 8, gy = info.gy * T - 6 + bob;
    ctx.beginPath(); ctx.moveTo(gx - 6, gy - 7); ctx.lineTo(gx + 6, gy - 7); ctx.lineTo(gx, gy + 3); ctx.fill(); ctx.fillStyle = '#ff5fa8'; ctx.beginPath(); ctx.moveTo(gx - 4, gy - 6); ctx.lineTo(gx + 4, gy - 6); ctx.lineTo(gx, gy + 1); ctx.fill();
    ctx.restore();
  };
  Q.drawHud = (ctx, cx, cy) => {
    Q.autoTrack(); const info = Q.info(); if (!info) { Q.drawMini(ctx); return; }
    if (info.noLoc) { M.panel(ctx, 8, 270, 464, 42, 'dark'); M.text(ctx, 'MISSÃO: ' + info.title, 18, 275, '#ffe58a', 13, '#101820'); M.text(ctx, M.wrap(info.objective || '', 430, 12)[0] || '', 18, 292, '#fff', 12, '#101820'); Q.drawMini(ctx); return; }
    M.panel(ctx, 8, 270, 464, 42, 'dark'); M.text(ctx, (info.q ? 'MISSÃO: ' : 'DESTINO: ') + info.title, 18, 275, '#ffe58a', 13, '#101820');
    const far = `${info.dist} passos · ${info.found ? info.dir : 'sem caminho'}`; M.text(ctx, far, 462 - M.tw(far, 12), 276, '#9ee8ff', 12, '#101820');
    const l2 = info.blocked || info.note || info.objective; M.text(ctx, M.wrap(l2, 440, 12)[0] || '', 18, 292, info.blocked ? '#ff9a9a' : '#fff', 12, '#101820');
    // seta de borda quando o alvo está fora da tela
    if (info.map === Wd.mapId && Wd.p) { const sx = (info.gx * T + 8 - cx) * 2, sy = (info.gy * T + 8 - cy) * 2; if (sx < 8 || sx > 472 || sy < 8 || sy > 262) {
      const px = 240, py = 160, a = Math.atan2(sy - py, sx - px), ex = Math.max(20, Math.min(460, px + Math.cos(a) * 400)), ey = Math.max(40, Math.min(250, py + Math.sin(a) * 400));
      ctx.save(); ctx.translate(ex, ey); ctx.rotate(a); ctx.fillStyle = '#101820'; ctx.beginPath(); ctx.moveTo(12, 0); ctx.lineTo(-8, -9); ctx.lineTo(-8, 9); ctx.fill(); ctx.fillStyle = '#ff5fa8'; ctx.beginPath(); ctx.moveTo(8, 0); ctx.lineTo(-5, -6); ctx.lineTo(-5, 6); ctx.fill(); ctx.restore(); } }
    Q.drawMini(ctx);
  };
  Q.drawMini = (ctx) => {
    if (!M.settings.minimap || Wd.mapId !== 'cumbica' || !Wd.p) return;
    const mw = 44, mh = 30, S2 = 2, w = mw * S2, h = mh * S2, x0 = 480 - w - 10, y0 = 8, p = Wd.p, G = M.G;
    const sx = Math.max(0, Math.min(world.w - mw, Math.round(p.x - mw / 2))), sy = Math.max(0, Math.min(world.h - mh, Math.round(p.y - mh / 2)));
    ctx.save(); ctx.fillStyle = '#0c0c14'; ctx.fillRect(x0 - 2, y0 - 2, w + 4, h + 4); ctx.imageSmoothingEnabled = false; ctx.drawImage(Q.base(), sx, sy, mw, mh, x0, y0, w, h);
    const pos = (x, y) => [x0 + (x - sx) * S2, y0 + (y - sy) * S2], inside = (x, y) => x >= sx && x < sx + mw && y >= sy && y < sy + mh;
    const dot = (x, y, c, s = 4) => { if (!inside(x, y)) return; const [a, b] = pos(x, y); ctx.fillStyle = '#101018'; ctx.fillRect(a - 1, b - 1, s + 2, s + 2); ctx.fillStyle = c; ctx.fillRect(a, b, s, s); };
    const col = { gym: '#f8e070', shop: '#f8cf35', home: '#75c7f0', service: '#e89b43', base: '#78d28a', place: '#d9a0ff', danger: '#d85a75' };
    Q.pois().forEach(o => { if (col[o.kind] && (o.door || o.kind === 'shop')) dot(o.x, o.y, col[o.kind], 3); else if (o.kind === 'quest') dot(o.x, o.y, '#4aa8ff', 4); });
    const info = Q.info(); if (info && info.map === 'cumbica' && !info.noLoc) { let [a, b] = pos(info.gx, info.gy); a = Math.max(x0 + 2, Math.min(x0 + w - 6, a)); b = Math.max(y0 + 2, Math.min(y0 + h - 6, b)); const pulse = Math.floor(performance.now() / 350) % 2; ctx.fillStyle = '#101018'; ctx.fillRect(a - 2, b - 2, 8, 8); ctx.fillStyle = pulse ? '#ff5fa8' : '#ffd0e8'; ctx.fillRect(a - 1, b - 1, 6, 6); }
    dot(p.x, p.y, '#ffffff', 4); ctx.restore();
  };
  M.settings.minimap = M.settings.minimap !== false; M.settings.follower = M.settings.follower !== false; M.settings.tips = M.settings.tips !== false;
  // ---------- tutorial progressivo + avisos de missão (não bloqueiam o jogo) ----------
  const fitTxt = (t, px, w) => { t = String(t); if (M.tw(t, px) <= w) return t; while (t.length > 1 && M.tw(t + '…', px) > w) t = t.slice(0, -1); return t + '…'; };
  const notes = []; let noteT = 0, lastNow = 0, tipCur = null, tipT = 0, stepsWalked = 0, lastPos = '';
  Q.notify = (text, kind) => { notes.push({ text, kind: kind || 'info' }); };
  const TIPS = [
    { id: 'move', text: 'Use WASD ou as setas para andar pelas ruas de Cumbica.', when: () => true, done: () => stepsWalked >= 8 },
    { id: 'talk', text: 'Fique de frente para alguém e aperte Z, Enter ou Espaço para falar. Procure o Zé (marca "!").', when: () => stepsWalked >= 8 && !M.G.flags.starter, done: () => !!M.G.flags.starter },
    { id: 'bag', text: 'Aperte I para abrir a Mochila: petiscos, água e itens de cura ficam lá.', when: () => !!M.G.flags.starter, done: (a) => a > 7000 },
    { id: 'quest', text: 'Aperte Q para ver as missões. A seta rosa e o minimapa levam ao destino; E rastreia a missão escolhida.', when: () => M.G.flags.tut && M.G.flags.tut.bag, done: (a) => a > 9000 },
    { id: 'map', text: 'Aperte M para abrir o mapa de Cumbica: lojas, ginásios e missões aparecem marcados.', when: () => M.G.flags.tut && M.G.flags.tut.quest, done: (a) => a > 7000 },
    { id: 'recruit', text: 'Em batalha, Petisco aumenta a confiança. Com confiança alta, o cachorro selvagem vira amigo — sem violência.', when: () => M.G.flags.tut && M.G.flags.tut.map, done: (a) => a > 9000 },
    { id: 'heal', text: 'Time ferido? Use poções na Mochila, descanse em casa (cama) ou procure a Marlene.', when: () => M.G.party && M.G.party.some(d => d.hp < d.mhp * 0.5), done: (a) => a > 8000 },
    { id: 'save', text: 'Esc abre o menu: escolha Salvar para guardar o progresso. O jogo também salva sozinho.', when: () => (M.G.badges || []).length >= 1 || stepsWalked > 400, done: (a) => a > 8000 },
  ];
  const drawNotes = (ctx) => {
    const now = performance.now(), dt = Math.min(100, now - (lastNow || now)); lastNow = now; const G = M.G; if (!G) return;
    G.flags.tut = G.flags.tut || {}; const TUT = G.flags.tut;
    const key = Wd.p ? Wd.mapId + ',' + Wd.p.x + ',' + Wd.p.y : ''; if (key !== lastPos) { if (lastPos && Wd.p && !Wd.busy) stepsWalked++; lastPos = key; }
    // avisos de missão: nova / concluída
    const st = G.flags.mst = G.flags.mst || null;
    if (!st) { G.flags.mst = {}; for (const q of S.missions) G.flags.mst[q.id] = q.status(G); }
    else for (const q of S.missions) { const s = q.status(G), o = st[q.id]; if (o === undefined) { st[q.id] = s; continue; } if (s !== o) { st[q.id] = s; if (s === 1 && o === 0) Q.notify('Nova missão: ' + q.name, 'new'); else if (s === 2) Q.notify('Missão concluída: ' + q.name, 'done'); } }
    if (G.flags.trackedMission && lastTrack !== G.flags.trackedMission) { lastTrack = G.flags.trackedMission; }
    // fila de avisos
    if (notes.length && noteT <= 0 && !noteCur) { noteCur = notes.shift(); noteT = 3200; }
    if (noteCur) { noteT -= dt; const a = Math.min(1, noteT / 300, (3200 - noteT) / 250 + 0.01), w = Math.min(440, M.tw(noteCur.text, 14) + 30);
      ctx.save(); ctx.globalAlpha = Math.max(0, Math.min(1, a)); M.panel(ctx, (480 - w) / 2, 232, w, 30, 'dark'); M.text(ctx, noteCur.text, (480 - w) / 2 + 15, 239, noteCur.kind === 'done' ? '#9bf0a8' : noteCur.kind === 'new' ? '#ffe58a' : '#fff', 14, '#101820'); ctx.restore();
      if (noteT <= 0) noteCur = null; }
    // dica de tutorial (uma por vez, abaixo dos avisos)
    if (!M.settings.tips) tipCur = null; else if (!tipCur && !Wd.busy) { const t = TIPS.find(x => !TUT[x.id] && x.when()); if (t) { tipCur = t; tipT = 0; } }
    if (tipCur && !Wd.busy) { tipT += dt; const t = tipCur, lines = M.wrap('DICA: ' + t.text, 330, 12), h = 14 + lines.length * 15;
      if (TUT[t.id] || t.done(tipT) || Wd.mapId !== 'cumbica' && t.id === 'move') { TUT[t.id] = 1; tipCur = null; }
      else { ctx.save(); ctx.globalAlpha = Math.min(1, tipT / 300); const y = 44; M.panel(ctx, 8, y, 350, h, 'dark'); lines.forEach((l, i) => M.text(ctx, l, 18, y + 6 + i * 15, '#cfeaff', 12, '#101820')); ctx.restore(); } }
  };
  let noteCur = null, lastTrack = null;
  const baseHud = Q.drawHud; Q.drawHud = (ctx, cx, cy) => { baseHud(ctx, cx, cy); drawNotes(ctx); };


  // ---------- validação de missões (acrescenta ao M.validate do mapa) ----------
  const baseValidate = M.validate;
  M.validate = () => {
    const r = baseValidate(), saved = M.G, savedFlags = saved && saved.flags;
    try {
      M.newGame(); const G = M.G;
      for (const n of [0, 2, 5, 8]) { G.flags = { badges: n, starter: 1 }; if (n >= 6) G.flags.chave = 1; if (n >= 5) G.flags.peca = 0;
        for (const q of S.missions) {
          if (!q.loc) { r.errors.push({ map: 'missões', msg: `missão ${q.id} sem localização`, x: 0, y: 0 }); continue; }
          const l = q.loc(G); if (!l) { if (!(q.req && q.req(G))) r.errors.push({ map: 'missões', msg: `missão ${q.id} sem alvo (badges ${n})`, x: 0, y: 0 }); continue; }
          const m = MAPS[l.map]; if (!m) { r.errors.push({ map: 'missões', msg: `missão ${q.id}: mapa ${l.map} inexistente`, x: 0, y: 0 }); continue; }
          const a = Q.astar(m, m.start[0], m.start[1], l.x, l.y, true); if (!a) r.errors.push({ map: 'missões', msg: `objetivo inalcançável: ${q.id} → ${l.label}`, x: l.x, y: l.y });
          if (l.inner) { const mi = MAPS[l.inner.map]; if (!mi || !Q.astar(mi, mi.start[0], mi.start[1], l.inner.x, l.inner.y, true)) r.errors.push({ map: 'missões', msg: `objetivo interno inalcançável: ${q.id}`, x: l.inner.x, y: l.inner.y }); }
          if (l.door && !world.warps[world.i(l.x, l.y)]) r.errors.push({ map: 'missões', msg: `${q.id}: entrada sem porta em (${l.x},${l.y})`, x: l.x, y: l.y });
        } }
    } finally { M.G = saved; if (saved) saved.flags = savedFlags; }
    return r;
  };

  // ================= UI: rastreador (E), diário (Q) e mapa (M) =================
  const UI = M.ui, W = M.W, Hh = M.H, DARK = UI.h.DARK;
  const { bg, head, foot, tri } = UI.h;
  const statusName = (q, G) => { const s = q.status(G); return s === 2 ? 'Concluída' : s === 1 ? 'Em andamento' : (q.req && q.req(G)) ? 'Bloqueada' : 'Disponível'; };
  const objText = (q, G) => typeof q.obj === 'function' ? q.obj(G) : q.obj;

  UI.trackMission = () => new Promise(res => {
    const G = M.G; const act = () => S.missions.filter(q => q.status(G) === 1);
    if (!act().length) { res(M.say('RASTREADOR', 'Você não tem missões ativas no momento. Abra Q para consultar o diário.')); return; }
    if (!Q.tracked()) Q.track((act().find(q => q.main) || act()[0]).id);
    const ov = {
      key(a) { const l = act(), i = Math.max(0, l.findIndex(q => q.id === G.flags.trackedMission));
        if (a === 'left' || a === 'up') { Q.track(l[(i + l.length - 1) % l.length].id); M.audio.sfx('menu'); } else if (a === 'right' || a === 'down') { Q.track(l[(i + 1) % l.length].id); M.audio.sfx('menu'); }
        else if (a === 'back' || a === 'ok' || a === 'track') { M.audio.sfx('back'); M.closeOv(ov); res(); } },
      draw(ctx) {
        const q = Q.tracked() || act()[0], info = Q.info(); M.panel(ctx, 20, 44, 440, 214, 'dark'); M.text(ctx, 'RASTREADOR DE MISSÃO', 34, 58, '#9ee8ff', 13, '#101820');
        M.text(ctx, (q.main ? '[PRINCIPAL] ' : '[SECUNDÁRIA] ') + q.name, 34, 78, '#ffe58a', 15, '#101820');
        M.wrap('Objetivo: ' + objText(q, G), 410, 12).slice(0, 2).forEach((t, i) => M.text(ctx, t, 34, 100 + i * 15, '#fff', 12, '#101820'));
        const l = q.loc && q.loc(G); const rows = [['Região', l ? Q.regionAt(l.x, l.y, l.map) : '—'], ['Local', l ? l.label + (l.x != null ? `  (x ${l.x}, y ${l.y})` : '') : 'Sem local fixo'], ['Distância', info && !info.noLoc ? `${info.dist} passos, rumo ${info.dir}` : '—'], ['Progresso', q.prog ? q.prog(G) : '—'], ['Recompensa', q.reward || '—']];
        rows.forEach((r, i) => { M.text(ctx, r[0] + ':', 34, 138 + i * 17, '#9ee8ff', 12, '#101820'); M.text(ctx, String(r[1]).slice(0, 52), 118, 138 + i * 17, '#fff', 12, '#101820'); });
        if (info && info.note) M.text(ctx, info.note, 34, 228, '#c8ffc8', 12, '#101820');
        if (info && info.blocked) M.wrap(info.blocked, 410, 12).slice(0, 2).forEach((t, i) => M.text(ctx, t, 34, 212 + i * 14 + (info.note ? 28 : 0), '#ff9a9a', 12, '#101820'));
        foot(ctx, 'Esq/Dir: trocar missão     E/X: fechar');
      } };
    M.openOv(ov);
  });

  UI.quests = () => new Promise(res => {
    const G = M.G; let tab = 0, c = 0; const TABS = ['Andamento', 'Disponíveis', 'Concluídas', 'Principais', 'Secundárias'];
    const list = () => S.missions.map(q => ({ q, s: q.status(G) })).filter(x => [x.s === 1, x.s === 0 && (!x.q.main || x.q.id === 'm2'), x.s === 2, x.q.main && x.s > 0, !x.q.main && x.s > 0][tab]).sort((a, b) => (b.q.main ? 1 : 0) - (a.q.main ? 1 : 0));
    const ov = {
      key(a) { const l = list();
        if (a === 'back' || a === 'quest') { M.audio.sfx('back'); M.closeOv(ov); res(); }
        else if (a === 'left') { tab = (tab + 4) % 5; c = 0; M.audio.sfx('menu'); } else if (a === 'right') { tab = (tab + 1) % 5; c = 0; M.audio.sfx('menu'); }
        else if (a === 'up' && l.length) { c = (c + l.length - 1) % l.length; M.audio.sfx('menu'); } else if (a === 'down' && l.length) { c = (c + 1) % l.length; M.audio.sfx('menu'); }
        else if ((a === 'track' || a === 'ok') && l[c]) { if (l[c].s === 1) { Q.track(l[c].q.id); M.audio.sfx('ok'); M.toast('Rastreando: ' + l[c].q.name); } else if (l[c].s === 0 && l[c].q.loc && l[c].q.loc(G)) { const q0 = l[c].q, lc = q0.loc(G), rq = q0.req && q0.req(G); Q.setWaypoint(Object.assign({}, lc, { label: (q0.giver || lc.label) + ' — ' + q0.name })); M.audio.sfx('ok'); M.toast(rq ? 'Requisito: ' + rq : 'Rastreando: ' + (q0.giver || q0.name)); } else M.audio.sfx('err'); } },
      draw(ctx) {
        bg(ctx, '#3a4a2a', '#304022'); head(ctx, 'MISSÕES');
        TABS.forEach((t, i) => { const x = 6 + i * 94; M.rr(ctx, x, 29, 90, 17, i === tab ? '#f0d060' : '#59675a'); M.text(ctx, t, x + 6, 31, i === tab ? '#20283a' : '#e8e8d8', 12); });
        const l = list(); if (c >= l.length) c = Math.max(0, l.length - 1);
        M.panel(ctx, 6, 50, 196, 238, 'light'); const top = Math.max(0, c - 7), cur = G.flags.trackedMission;
        if (!l.length) M.text(ctx, 'Nada aqui por enquanto.', 16, 60, '#59675a', 12);
        l.slice(top, top + 8).forEach((x, i) => { const y = 56 + i * 28; if (top + i === c) tri(ctx, 10, y + 4); M.text(ctx, fitTxt((x.q.main ? '* ' : '') + x.q.name, 12, 166), 24, y, x.s === 2 ? '#59675a' : '#20283a', 12, '#fff'); M.text(ctx, statusName(x.q, G) + (cur === x.q.id && x.s === 1 ? ' · rastreada' : ''), 24, y + 13, x.s === 2 ? '#267a36' : x.s === 1 ? '#995000' : '#7a5a5a', 11, '#fff'); });
        M.panel(ctx, 208, 50, 266, 238, 'hud');
        if (l[c]) { const q = l[c].q, req = q.req && q.req(G), loc = q.loc && q.loc(G); let y = 56;
          M.text(ctx, q.name, 216, y, '#20283a', M.tw(q.name, 14) > 248 ? 12 : 14, '#fff'); y += 18;
          M.text(ctx, (q.main ? 'PRINCIPAL' : 'SECUNDÁRIA') + ' · ' + statusName(q, G), 216, y, q.main ? '#8a4300' : '#1c5a9a', 11, '#fff'); y += 15;
          M.wrap(q.desc, 250, 11).slice(0, 3).forEach(t => { M.text(ctx, t, 216, y, '#283044', 11, '#fff'); y += 13; }); y += 2;
          const row = (k, v, col = '#283044') => { M.text(ctx, k, 216, y, '#8a4300', 11, '#fff'); const wl = M.wrap(String(v), 172, 11).slice(0, 2); wl.forEach((t, i) => M.text(ctx, t, 294, y + i * 12, col, 11, '#fff')); y += 14 + (wl.length > 1 ? 12 : 0); };
          row('Responsável', q.giver || '—'); if (l[c].s !== 2) row('Objetivo', objText(q, G)); row('Região', loc ? Q.regionAt(loc.x, loc.y, loc.map) : '—'); row('Local', loc ? `${loc.label}${loc.x != null ? ` (${loc.x},${loc.y})` : ''}` : 'Sem local fixo');
          row('Progresso', q.prog ? q.prog(G) : (l[c].s === 2 ? 'Completa' : '—')); row('Recompensa', q.reward || '—'); if (req) row('Requisito', req, '#9a3030'); }
        foot(ctx, 'Esq/Dir: abas  Cima/Baixo: lista  E: rastrear  X: voltar');
      } };
    M.openOv(ov);
  });

  UI.map = () => new Promise(res => {
    const G = M.G, S3 = 3, ox = 8, oy = 16; let sel = 0, msg = '', msgT = 0; const pois = Q.pois(), p = Wd.p;
    const here = (G.map === 'cumbica' && p) ? [p.x, p.y] : (P.casa ? [P.casa[0], P.casa[1]] : [38, 36]);
    const tr = pois.findIndex(o => o.kind === 'target'); if (tr >= 0) sel = tr; else { let bd = 1e9; pois.forEach((o, i) => { const d = Math.abs(o.x - here[0]) + Math.abs(o.y - here[1]); if (d < bd) { bd = d; sel = i; } }); }
    const move = (dx, dy) => { const s = pois[sel]; let best = -1, bs = 1e9; pois.forEach((o, i) => { if (i === sel) return; const ax = (o.x - s.x) * dx + (o.y - s.y) * dy, pe = Math.abs((o.x - s.x) * dy) + Math.abs((o.y - s.y) * dx); if (ax <= 0) return; const sc = ax + pe * 2; if (sc < bs) { bs = sc; best = i; } }); if (best >= 0) { sel = best; M.audio.sfx('menu'); } };
    const vis = (x, y) => (G.visited || {})[Math.floor(x / 4) + ',' + Math.floor(y / 4)];
    const ov = {
      key(a) {
        if (a === 'back' || a === 'map') { M.audio.sfx('back'); M.closeOv(ov); res(); }
        else if (a === 'left') move(-1, 0); else if (a === 'right') move(1, 0); else if (a === 'up') move(0, -1); else if (a === 'down') move(0, 1);
        else if (a === 'ok' || a === 'track') { const o = pois[sel]; if (!o) return; M.audio.sfx('ok'); if (o.mission) Q.track(o.mission); else Q.setWaypoint({ map: 'cumbica', x: o.x, y: o.y, label: o.label, door: !!o.door }); msg = 'Rastreando: ' + o.label; msgT = 1800; }
      },
      update(dt) { if (msgT > 0) msgT -= dt; },
      draw(ctx) {
        bg(ctx, '#1e2a40', '#1a2438'); const mw = world.w * S3, mh = world.h * S3;
        ctx.fillStyle = '#0c0c14'; ctx.fillRect(ox - 2, oy - 2, mw + 4, mh + 4); ctx.imageSmoothingEnabled = false; ctx.drawImage(Q.base(), ox, oy, mw, mh);
        ctx.fillStyle = 'rgba(8,10,20,.72)'; for (let cy = 0; cy < world.h / 4; cy++) for (let cxx = 0; cxx < world.w / 4; cxx++) if (!(G.visited || {})[cxx + ',' + cy]) ctx.fillRect(ox + cxx * 4 * S3, oy + cy * 4 * S3, 4 * S3, 4 * S3);
        world.dyn.forEach(d => { if (d.solid && d.solid(G.flags)) { ctx.fillStyle = 'rgba(224,48,48,.85)'; ctx.fillRect(ox + d.x * S3, oy + d.y * S3, S3, S3); } });
        const sp = (o) => [ox + o.x * S3 + 1, oy + o.y * S3 + 1];
        const draw1 = (o, big) => { const [x, y] = sp(o), k = o.kind; ctx.fillStyle = '#101018';
          if (k === 'gym') { ctx.fillRect(x - 4, y - 4, 9, 9); ctx.fillStyle = o.n === 9 ? '#ff9ae0' : o.done ? '#f8d848' : '#fff'; ctx.fillRect(x - 3, y - 3, 7, 7); ctx.fillStyle = '#101018'; ctx.fillRect(x - 1, y - 1, 3, 3); }
          else if (k === 'quest') { ctx.beginPath(); ctx.arc(x, y, 4.5, 0, 7); ctx.fill(); ctx.fillStyle = '#4aa8ff'; ctx.beginPath(); ctx.arc(x, y, 3.5, 0, 7); ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillRect(x, y - 2, 1, 3); ctx.fillRect(x, y + 2, 1, 1); }
          else if (k === 'target') { const pu = Math.floor(performance.now() / 300) % 2; ctx.fillRect(x - 5, y - 5, 11, 11); ctx.fillStyle = pu ? '#ff5fa8' : '#ffd0e8'; ctx.fillRect(x - 4, y - 4, 9, 9); ctx.fillStyle = '#101018'; ctx.fillRect(x - 1, y - 1, 3, 3); }
          else if (k === 'poi') { ctx.fillRect(x - 3, y - 3, 7, 7); ctx.fillStyle = '#a8f0a8'; ctx.fillRect(x - 2, y - 2, 5, 5); ctx.fillStyle = '#101018'; ctx.fillRect(x, y - 1, 1, 3); }
          else { const c = { shop: '#f8cf35', home: '#75c7f0', service: '#e89b43', base: '#78d28a', place: '#d9a0ff', danger: '#d85a75' }[k] || '#fff'; ctx.fillRect(x - 3, y - 3, 7, 7); ctx.fillStyle = c; ctx.fillRect(x - 2, y - 2, 5, 5); } };
        pois.forEach(o => { if (o.kind !== 'target') draw1(o); }); pois.filter(o => o.kind === 'target').forEach(o => draw1(o));
        const so = pois[sel]; if (so) { const [x, y] = sp(so); ctx.strokeStyle = '#fff'; ctx.lineWidth = 1; const pu = Math.floor(performance.now() / 250) % 2 ? 7 : 8; ctx.strokeRect(x - pu + .5, y - pu + .5, pu * 2, pu * 2); }
        if (G.map === 'cumbica' && Math.floor(performance.now() / 300) % 2) { ctx.fillStyle = '#101018'; ctx.fillRect(ox + G.x * S3 - 3, oy + G.y * S3 - 3, 9, 9); ctx.fillStyle = '#ff3a8a'; ctx.fillRect(ox + G.x * S3 - 2, oy + G.y * S3 - 2, 7, 7); }
        // painel lateral
        const px = ox + mw + 10, pw = W - px - 6; M.panel(ctx, px, 8, pw, 304, 'light'); M.text(ctx, 'CUMBICA', px + 8, 12, DARK, 14);
        const lg = [['Você', '#ff3a8a'], ['Rastreada', '#ff5fa8'], ['Missão (!)', '#4aa8ff'], ['Ginásio', '#f8d848'], ['Loja', '#f8cf35'], ['Local', '#75c7f0'], ['Base', '#78d28a'], ['Perigo', '#d85a75'], ['Bloqueio', '#e03030']];
        lg.forEach((l, i) => { const y = 32 + i * 14; ctx.fillStyle = '#2a2a3a'; ctx.fillRect(px + 8, y + 1, 9, 9); ctx.fillStyle = l[1]; ctx.fillRect(px + 9, y + 2, 7, 7); M.text(ctx, l[0], px + 22, y - 1, '#3a3a4a', 11); });
        M.text(ctx, 'Insígnias ' + (G.flags.badges || 0) + '/8', px + 8, 160, DARK, 12);
        if (so) { M.text(ctx, 'SELECIONADO', px + 8, 180, '#8a4300', 11); M.wrap(so.label, pw - 14, 12).slice(0, 3).forEach((t, i) => M.text(ctx, t, px + 8, 194 + i * 13, DARK, 12)); M.text(ctx, Q.regionAt(so.x, so.y).slice(0, 20), px + 8, 236, '#59675a', 11); }
        M.text(ctx, 'Z: rastrear', px + 8, 258, DARK, 12); M.text(ctx, 'Setas: mover', px + 8, 272, '#6a6a7a', 11); M.text(ctx, 'X/M: fechar', px + 8, 286, '#6a6a7a', 11);
        if (msgT > 0) { const w = Math.min(mw - 8, M.tw(msg, 12) + 14); M.panel(ctx, ox + 4, oy + mh - 26, w, 22, 'dark'); M.text(ctx, msg, ox + 11, oy + mh - 23, '#ffe58a', 12, '#101820'); }
      } };
    M.openOv(ov);
  });
})(window.MD);
