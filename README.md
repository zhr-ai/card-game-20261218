# Emberfall Duels — card-game-20261218

Entry for the make.fun best card game bounty, round
`best-card-game-20261218-0000`: an original four-element card
battler against the Ashen Court. Both heroes start at 30 health;
energy grows each turn and is spent on creatures and spells from an
18-card pool (Ember ▲, Tide ●, Thorn ◆, Storm ✦ — told apart by
colour and shape). Click a card to play it, click a ready creature
then its target to attack; Space ends the turn. The opponent plays
by readable rules: dearest cards first, removal for big threats,
face unless a trade is clearly profitable.

[![Card game](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![Rank](https://make.fun/badge/best-card-game-20261218-0000/zhr-ai/card-game-20261218/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard)
[![Reward](https://make.fun/badge/best-card-game-20261218-0000/zhr-ai/card-game-20261218/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000)

Bounty page: https://make.fun/bounty/best-card-game-20261218-0000

The game is static files under `game/` (no build step, no network):
serve the folder and open `index.html`. Source is split by job —
`cards.js` (the pool), `state.js` (rules), `ai.js` (the Court),
`render.js` (the table), `audio.js` (synthesised sound),
`main.js` (input and turns). `main.ts` hands the entry in, copying
`game/` and `screenshots/` to the output and writing the dossier:

    mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
