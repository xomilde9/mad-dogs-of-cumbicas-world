# DEVELOPMENT_STATUS — Mad Dogs of Cumbica's World

## Última etapa concluída
Tutorial progressivo, avisos de missão, cachorro seguidor, batalhas v2 (papéis de demônio, chefes, efeitos), economia, cena do pombo no Karaokê, ajuste do Campeão, sync itch.io.

## Em desenvolvimento
Nada em andamento. Próximo passo sugerido: playtest humano completo e ajustes finos de balanceamento.

## Arquivos modificados nesta rodada
js/battle.js, js/data.js, js/quests.js, js/story.js, js/ui.js, js/world.js, js/main.js, index.html (cache-bust), README.md, itch.io/*.

## Testes realizados (Chrome real via Playwright, headless)
- Campanha contínua por bot (novo jogo → 4 ginásios → save → recarregar página → estado idêntico → ginásios 5–8 → Capitã Bia). Final: com time variado nv44 o Valdemar cai, m5 vira concluída, save/load pós-jogo OK, rastreador sem alvo fantasma.
- Missões secundárias s4–s10: todas concluídas andando pelo rastreador A* (colisões respeitadas). Recrutamento da s8 foi simulado (stub).
- Seguidor: 250 passos aleatórios em rua e casa, nunca em tile sólido, distância ≤1; troca de líder muda o sprite.
- UI: menu principal cortado, nomes longos sobrepondo HP (Equipe/Canil), Resumo (nome/PP/Personalidade) — corrigidos e conferidos em screenshot.
- Performance: 60 fps, pior frame 20 ms, heap ~8 MB. Áudio: chamadas de sfx sem erro (não ouvido).
- Build itch.io: abre via http e via file://, sem erros, validador 0 erros.
- Save: chave `mdcw_save_v1` intacta, migração de save antigo OK.

## Problemas conhecidos / pendências reais
- Sem playthrough humano; bot ingênuo (sem troca estratégica). Equilíbrio dos ginásios 4–8 e do Valdemar pode diferir para humanos.
- Áudio não ouvido por humano; medido por analisador: 8 músicas e 23 efeitos com sinal, sem clipping (picos ≤ 0.38), RMS das músicas 0.028–0.054.
- Não publicado em página real do itch.io (só local/file://).

## Último commit publicado
9964296 (main) — https://github.com/xomilde9/mad-dogs-of-cumbicas-world/commit/9964296

- 2026-12-09: John (peruca de Miku) agora sai do Karaokê pela porta ao fim da cena e some; removido o NPC fixo `john_karaoke` (evita dois NPCs iguais). Testado em Chrome headless.
- 2026-12-09: Mikus da rua (praça e comércio) saem andando e somem após a interação (flags miku_praca_gone / miku_comercio_gone). Testado em Chrome headless.
