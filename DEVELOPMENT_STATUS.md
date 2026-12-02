# DEVELOPMENT_STATUS — Mad Dogs of Cumbica's World

## Última etapa concluída
Tutorial progressivo, avisos de missão, cachorro seguidor, batalhas v2 (papéis de demônio, chefes, efeitos), economia, cena do pombo no Karaokê, ajuste do Campeão, sync itch.io.

## Em desenvolvimento
Nada em andamento. Próximo passo sugerido: playtest humano completo e ajustes finos de balanceamento.

## Arquivos modificados nesta rodada
js/battle.js, js/data.js, js/quests.js, js/story.js, js/ui.js, js/world.js, js/main.js, index.html (cache-bust), README.md, itch.io/*.

## Testes realizados (Chrome real via Playwright, headless)
- Tutorial: dicas aparecem em campo, somem em diálogos; aviso "Missão concluída" aparece (screenshot verificado).
- Cachorro seguidor: segue um tile atrás, animado, ordenado por profundidade; reset em troca de mapa; opção ligar/desligar.
- Campanha simulada por bot (itens de cura, níveis próximos aos líderes, sem time máximo): 8 ginásios + auxiliares + Capitã Bia vencidos; Valdemar ~50% com bot ingênuo a lv43.
- Missões principais m1, m2, m4 concluídas na simulação; m5 depende de vencer Valdemar. Validador de mapa/missões: 0 erros, 0 avisos.
- Cena Rica Games/Johnny/Gyro: executa até o fim, Johnny se arrasta 6 tiles livres, Gyro permanece.
- Karaokê: Miku/John, pombo voa, rouba a peruca e bica; flags corretas.
- Save: gravar, recarregar página, migrar save antigo (campos novos ausentes, posição inválida) sem perder party/dinheiro/itens/insígnias. Chave `mdcw_save_v1` intacta.

## Problemas conhecidos / pendências reais
- Não houve playthrough humano; o bot não usa troca estratégica nem todos os itens.
- Áudio testado apenas por ausência de erros (sem ouvir).
- Teste do build itch.io feito por cópia idêntica dos arquivos (diff vazio), não em hospedagem real.
- Missões secundárias s4–s9 testadas na rodada anterior; s10 testada por fluxo parcial.

## Último commit publicado
9964296 (main) — https://github.com/xomilde9/mad-dogs-of-cumbicas-world/commit/9964296
