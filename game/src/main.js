// Emberfall Duels entry point: owns the match, translates clicks
// into rules calls, runs the court's turn, and stages the
// ?shot=title|battle|win|lose scenes used for screenshots.

import { aiTakeTurn } from "./ai.js";
import { sfx } from "./audio.js";
import { renderGame } from "./render.js";
import {
  attackWith, beginTurn, newMatch, playBlocker, playCard, pushLog, stageBattle,
} from "./state.js";

const root = document.getElementById("app");
const params = new URLSearchParams(location.search);
const seed = Number(params.get("seed")) || 20261218;

let state = newMatch(seed);
const ui = {
  selectedHand: null,
  selectedCreatureUid: null,
  targeting: null, // "attack" | "damage" | "buff"
  hint: "",
  busy: false,
};

function draw() {
  renderGame(root, state, ui, handlers);
}

function clearSelection() {
  ui.selectedHand = null;
  ui.selectedCreatureUid = null;
  ui.targeting = null;
}

function finishIfOver() {
  if (state.phase === "over") {
    clearSelection();
    ui.busy = false;
    if (state.winner === "player") sfx.win(); else sfx.lose();
  }
}

function startDuel() {
  state.phase = "battle";
  pushLog(state, "The duel begins. Your turn.");
  beginTurn(state, state.player);
  ui.hint = "Click a card to play it. Creatures attack from next turn. Space ends your turn.";
  sfx.turn();
  draw();
}

function restart() {
  state = newMatch(Date.now() % 100000);
  clearSelection();
  ui.busy = false;
  startDuel();
}

function onHandCard(index) {
  if (ui.busy || state.phase !== "battle") return;
  const card = state.player.hand[index];
  if (!card) return;
  const blocker = playBlocker(state, state.player, card);
  if (blocker) {
    ui.hint = blocker === "not enough energy"
      ? `${card.name} costs ${card.cost} — you have ${state.player.energy} energy.`
      : `Cannot play ${card.name}: ${blocker}.`;
    draw();
    return;
  }
  if (card.kind === "spell" && (card.effect === "damage" || card.effect === "buff")) {
    ui.selectedHand = index;
    ui.selectedCreatureUid = null;
    ui.targeting = card.effect;
    ui.hint = card.effect === "damage"
      ? `${card.name}: click an enemy creature or the Court's hero.`
      : `${card.name}: click one of your creatures to grow it.`;
    draw();
    return;
  }
  if (playCard(state, state.player, index)) {
    clearSelection();
    ui.hint = "";
    if (card.kind === "spell") sfx.spell(); else sfx.play();
  }
  finishIfOver();
  draw();
}

function onBoardCreature(sideKey, uid) {
  if (ui.busy || state.phase !== "battle") return;
  const side = state[sideKey];
  const creature = side.board.find((c) => c.uid === uid);
  if (!creature) return;

  if (ui.targeting === "buff" && sideKey === "player" && ui.selectedHand != null) {
    if (playCard(state, state.player, ui.selectedHand, { side, creature })) sfx.spell();
    clearSelection();
    ui.hint = "";
    finishIfOver();
    draw();
    return;
  }
  if (ui.targeting === "damage" && sideKey === "foe" && ui.selectedHand != null) {
    if (playCard(state, state.player, ui.selectedHand, { side, creature })) sfx.spell();
    clearSelection();
    ui.hint = "";
    finishIfOver();
    draw();
    return;
  }
  if (ui.targeting === "attack" && sideKey === "foe" && ui.selectedCreatureUid != null) {
    const attacker = state.player.board.find((c) => c.uid === ui.selectedCreatureUid);
    if (attacker && attackWith(state, state.player, attacker, { side, creature })) sfx.hit();
    clearSelection();
    ui.hint = "";
    finishIfOver();
    draw();
    return;
  }
  if (sideKey === "player") {
    if (!creature.ready) {
      ui.hint = `${creature.name} is spent — it attacks again next turn.`;
      draw();
      return;
    }
    if (ui.selectedCreatureUid === uid) {
      clearSelection();
      ui.hint = "";
    } else {
      ui.selectedCreatureUid = uid;
      ui.selectedHand = null;
      ui.targeting = "attack";
      ui.hint = `${creature.name} (${creature.attack} attack): click an enemy creature or the Court's hero.`;
    }
    draw();
  }
}

function onHero(sideKey) {
  if (ui.busy || state.phase !== "battle" || sideKey !== "foe") return;
  if (ui.targeting === "damage" && ui.selectedHand != null) {
    if (playCard(state, state.player, ui.selectedHand, { side: state.foe, creature: null })) sfx.spell();
  } else if (ui.targeting === "attack" && ui.selectedCreatureUid != null) {
    const attacker = state.player.board.find((c) => c.uid === ui.selectedCreatureUid);
    if (attacker && attackWith(state, state.player, attacker, { side: state.foe, creature: null })) sfx.hit();
  } else {
    return;
  }
  clearSelection();
  ui.hint = "";
  finishIfOver();
  draw();
}

function onEndTurn() {
  if (ui.busy || state.phase !== "battle") return;
  clearSelection();
  ui.busy = true;
  ui.hint = "The Ashen Court takes its turn…";
  beginTurn(state, state.foe);
  draw();
  setTimeout(() => {
    aiTakeTurn(state, state.foe);
    finishIfOver();
    if (state.phase === "battle") {
      beginTurn(state, state.player);
      ui.busy = false;
      ui.hint = `Your turn — ${state.player.energy} energy. Green-ringed creatures can attack.`;
      sfx.turn();
    }
    draw();
  }, 650);
}

const handlers = {
  onHandCard,
  onBoardCreature,
  onHero,
  onEndTurn,
  onStart: startDuel,
  onRestart: restart,
};

window.addEventListener("keydown", (event) => {
  if (event.code === "Space" && state.phase === "battle") {
    event.preventDefault();
    onEndTurn();
  }
  if (event.code === "Escape") {
    clearSelection();
    ui.hint = "";
    draw();
  }
});

// Screenshot scenes: staged, deterministic, and honest boards.
const shot = params.get("shot");
if (shot === "battle" || shot === "win" || shot === "lose") {
  stageBattle(state);
  ui.hint = "Your turn — click a card, or a green-ringed creature to attack.";
  if (shot === "win") {
    state.foe.health = 0;
    state.player.health = 14;
    state.phase = "over";
    state.winner = "player";
  }
  if (shot === "lose") {
    state.player.health = 0;
    state.foe.health = 17;
    state.phase = "over";
    state.winner = "foe";
  }
}

draw();
