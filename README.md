# MAD DOGS OF CUMBICA'S WORLD

RPG 2D top-down em pixel art (HTML5 Canvas + JavaScript puro, sem dependências externas e sem imagens), inspirado na exploração e nas batalhas por turnos de Pokémon FireRed. Ambientado em uma versão estilizada e compactada de **Cumbica, Guarulhos – SP**. Protagonista: **Gabe**. Diálogos em português do Brasil.

> Os ginásios e personagens são adaptações **fictícias**. Os lugares reais de Cumbica servem de inspiração para as áreas de exploração; não são arenas de verdade. Base Aérea e Aeroporto aparecem só como fachada restrita.

## Como jogar

Abra `index.html` no navegador (Chrome/Edge/Firefox). Funciona offline e direto do disco (`file://`). Opcionalmente: `python3 -m http.server` e abra `http://localhost:8000`.

| Tecla | Ação |
|---|---|
| WASD / Setas | mover / escolher |
| Z / Enter / Espaço | confirmar / interagir |
| X / Esc | voltar / abrir menu |
| I | mochila |
| M | mapa interativo (setas escolhem um local, Z rastreia) |
| E | rastreador de missão (distância, direção, bloqueios) |
| Q | diário de missões (abas: andamento, disponíveis, concluídas, principais, secundárias) |
| Tab | menu principal |

O progresso é salvo no `localStorage` (menu → Salvar, camas, Tia Marlene e ao entrar em portas). Volume, velocidade do texto, minimapa, **cachorro seguidor** e **dicas do tutorial** ficam em Configurações (ligar as dicas de novo reinicia o tutorial).

## O que já funciona

- Título, introdução, movimentação com animação, colisões, portas e transições.
- **Mapa único de Cumbica** (104x96) com 8 ginásios fictícios e áreas trancadas por insígnias (barreiras de cone).
- 8 ginásios: cada um com líder, 2 auxiliares (treinadores com linha de visão), desafio de quiz, recompensa e insígnia; 8 insígnias abrem o Salão do Campeão.
- Batalhas por turnos: ATACAR / EQUIPE / MOCHILA / RECRUTAR / FUGIR, dano com afinidade de tipos, crítico, prioridade e velocidade, estágios de ataque/defesa/velocidade, medo, recuo, XP, subir de nível e aprender golpes.
- **Recrutamento** (nada de captura): petiscos, brinquedo e coleira dão confiança; chance depende de HP, nível, personalidade e item, com animação.
- 37 espécies de cachorros (3 iniciais, 3 lendários), encontros no mato alto por zona, cachorros secretos.
- NPCs, rival Kauê (3 duelos), Coleira Negra (Galpão Abandonado), Campeão, missões principais e secundárias.
- Equipe (6) + Canil, mochila, loja, mapa com névoa de exploração, perfil, tabela de afinidades, configurações, save/load.
- **Missões v2** (`js/quests.js`): rastreador com A* que respeita paredes, cercas, barreiras de insígnia e portas (mostra o requisito quando a rota está bloqueada), setas e caminho no mundo, minimapa, indicadores `!`/`?` nos NPCs (amarelo = principal, azul = secundária, cinza = indisponível) e 6 novas missões secundárias (Dudu, Seu Tião, Grafite Fantasma, Avistamentos Demoníacos, Filhote Fujão, Marcas da Coleira Negra).
- Mapa reorganizado por regiões (residencial, centro comercial, praça central, lazer/Parque Linear, Bosque dos Sapos, Grafites, distrito industrial, ginásios, aeroporto, Base) e validador automático (`MD.validate()` no console) de sobreposições, entradas, NPCs, objetivos alcançáveis.
- Saves antigos são migrados: se a posição salva ficar inválida, Gabe volta para o ponto seguro mais próximo, sem perder progresso.
- **Tutorial progressivo**: dicas curtas e não bloqueantes (andar, falar, mochila, missões/E, mapa, recrutar, curar, salvar), uma por vez, conforme a mecânica aparece.
- **Avisos de missão** na tela: nova missão e missão concluída.
- **Cachorro seguidor**: o primeiro cachorro da equipe acompanha Gabe pelo caminho já percorrido (sem atravessar nada).
- **Batalhas v2**: demônios com papéis (comum, agressivo, defensivo, veloz, pestilento, confusor, raro, capataz, chefe), golpes carregados, confusão, cura, efeitos visuais e chefes regionais.
- Música e efeitos chiptune originais (WebAudio).

## Estrutura

```
index.html, style.css
js/core.js    loop, input, timers, texto pixelado, painéis
js/audio.js   música e SFX
js/sprites.js arte procedural (tiles, prédios, pessoas, cachorros)
js/data.js    tipos, golpes, 37 espécies, itens, recrutamento
js/maps.js    mapa único de Cumbica + interiores
js/ui.js      diálogos, menus, equipe, mochila, mapa, missões, loja
js/battle.js  batalha e recrutamento
js/world.js   mundo, NPCs, treinadores, portas, encontros, save
js/story.js   NPCs, ginásios, missões, encontros por zona
js/main.js    inicialização
```
