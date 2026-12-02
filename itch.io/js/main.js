'use strict';
// ================= INÍCIO: título, introdução, novo jogo / continuar =================
(function (M) {
  const UI = M.ui, Wd = M.world;
  try { const s = JSON.parse(localStorage.getItem('mdcw_settings') || 'null'); if (s) Object.assign(M.settings, s); } catch (e) { }

  const INTRO = [
    'Cumbica, Guarulhos. Entre o barulho dos aviões e o cheiro de pão quente, uma ameaça sobrenatural tomou as ruas: os Demônios Zombeteiros.',
    'Há anos, a matilha dos Mad Dogs protegia as praças. Mas criaturas demoníacas surgiram das sombras, espalhando medo, confusão e risadas sinistras pelos bairros.',
    'Gabe precisa reunir os cachorros aliados dos Mad Dogs e caçar os Demônios Zombeteiros antes que eles dominem Cumbica por completo.',
    'Oito ginásios. Oito insígnias. E um demônio misterioso que comanda a invasão por trás de uma coleira negra...',
  ];

  async function begin(mode) {
    if (mode === 'settings') { await UI.settings(); return; }
    M.audio.stop();
    if (mode === 'new') {
      M.newGame(); M.audio.play('story'); await UI.card(INTRO); Wd.build(); Wd.enter('cumbica', 38, 36, 'down');
      await M.fadeIn(400); M.G.flags.tutorialSeen = 1; M.G.flags.trackedMission = 'm1';
    } else { if (!M.Save.load()) { M.newGame(); } Wd.build(); const G = M.G; M.fx.fade = 1; Wd.enter(G.map, G.x, G.y, G.dir); await M.fadeIn(400); }
  }
  function title() {
    M.scene = UI.title(M.Save.has(), async (mode) => { await begin(mode); if (mode === 'settings') title(); });
    M.audio.play('title');
  }
  window.addEventListener('load', () => { M.start(); title(); });
})(window.MD);
