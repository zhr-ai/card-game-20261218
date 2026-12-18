// Match state and the rules that change it. Pure data plus small
// functions; rendering and input live in their own files.

import { buildDeck, makeCard } from "./cards.js";

export const HERO_HEALTH = 30;
export const BOARD_LIMIT = 4;
export const HAND_LIMIT = 7;

let nextUid = 1;

/** Deterministic random source so screenshot scenes are stable. */
export function seededRng(seed) {
  let value = seed >>> 0 || 1;
  return () => {
    value = (value * 1664525 + 1013904223) >>> 0;
    return value / 4294967296;
  };
}

function makeSide(name, deck) {
  return {
    name,
    health: HERO_HEALTH,
    maxEnergy: 0,
    energy: 0,
    deck,
    hand: [],
    board: [],
    fatigue: 0,
  };
}

/** A new match: both heroes at full health, opening hands dealt. */
export function newMatch(seed = Date.now() % 100000) {
  const rng = seededRng(seed);
  const state = {
    rng,
    turn: 0,
    active: "player",
    phase: "title",
    winner: null,
    log: [],
    player: makeSide("You", buildDeck(rng)),
    foe: makeSide("The Ashen Court", buildDeck(rng)),
  };
  drawCards(state, state.player, 4);
  drawCards(state, state.foe, 4);
  return state;
}

export function otherSide(state, side) {
  return side === state.player ? state.foe : state.player;
}

/** Draw n cards; an empty deck bites back with fatigue damage. */
export function drawCards(state, side, count) {
  for (let i = 0; i < count; i += 1) {
    const card = side.deck.pop();
    if (!card) {
      side.fatigue += 1;
      side.health -= side.fatigue;
      pushLog(state, `${side.name} is out of cards and takes ${side.fatigue} fatigue.`);
    } else if (side.hand.length < HAND_LIMIT) {
      side.hand.push(card);
    }
  }
  checkWinner(state);
}

export function pushLog(state, line) {
  state.log.push(line);
  if (state.log.length > 6) state.log.shift();
}

/** Start a side's turn: energy grows by one (to 10), refills, draw. */
export function beginTurn(state, side) {
  state.turn += 1;
  side.maxEnergy = Math.min(10, side.maxEnergy + 1);
  side.energy = side.maxEnergy;
  for (const creature of side.board) creature.ready = true;
  drawCards(state, side, 1);
}

/** Why a hand card cannot be played right now, or null if it can. */
export function playBlocker(state, side, card) {
  if (state.phase !== "battle") return "not in battle";
  if (card.cost > side.energy) return "not enough energy";
  if (card.kind === "creature" && side.board.length >= BOARD_LIMIT) return "board is full";
  if (card.effect === "buff" && side.board.length === 0) return "no friendly creature";
  return null;
}

/**
 * Play a card from hand. Targeted spells (damage, buff) take a
 * target: { side, creature|null } where null creature means hero.
 * Returns true when the card resolved.
 */
export function playCard(state, side, handIndex, target = null) {
  const card = side.hand[handIndex];
  if (!card || playBlocker(state, side, card)) return false;
  side.energy -= card.cost;
  side.hand.splice(handIndex, 1);
  if (card.kind === "creature") {
    side.board.push({
      ...card,
      uid: nextUid++,
      maxHealth: card.health,
      ready: false,
    });
    pushLog(state, `${side.name} summons ${card.name}.`);
    return true;
  }
  resolveSpell(state, side, card, target);
  return true;
}

function resolveSpell(state, side, card, target) {
  const foe = otherSide(state, side);
  if (card.effect === "damage" && target) {
    hurt(state, target.side, target.creature, card.amount);
    pushLog(state, `${side.name} casts ${card.name} for ${card.amount}.`);
  } else if (card.effect === "sweep") {
    for (const creature of [...foe.board]) hurt(state, foe, creature, card.amount);
    pushLog(state, `${side.name} casts ${card.name} across the enemy line.`);
  } else if (card.effect === "heal") {
    side.health = Math.min(HERO_HEALTH, side.health + card.amount);
    pushLog(state, `${side.name} restores ${card.amount} health.`);
  } else if (card.effect === "draw") {
    drawCards(state, side, card.amount);
    pushLog(state, `${side.name} draws ${card.amount} cards.`);
  } else if (card.effect === "buff" && target?.creature) {
    target.creature.attack += card.amount;
    target.creature.health += card.amount;
    target.creature.maxHealth += card.amount;
    pushLog(state, `${target.creature.name} grows by +${card.amount}/+${card.amount}.`);
  }
  checkWinner(state);
}

/** Damage a hero (creature null) or a creature; bury the dead. */
export function hurt(state, side, creature, amount) {
  if (creature) {
    creature.health -= amount;
    if (creature.health <= 0) {
      side.board = side.board.filter((c) => c.uid !== creature.uid);
      pushLog(state, `${creature.name} falls.`);
    }
  } else {
    side.health -= amount;
  }
  checkWinner(state);
}

/** One creature attacks a target; both sides of a trade take damage. */
export function attackWith(state, side, creature, target) {
  if (!creature.ready || state.phase !== "battle") return false;
  creature.ready = false;
  const foe = otherSide(state, side);
  if (target.creature) {
    const defenderAttack = target.creature.attack;
    hurt(state, foe, target.creature, creature.attack);
    hurt(state, side, creature, defenderAttack);
    pushLog(state, `${creature.name} trades blows for ${creature.attack}.`);
  } else {
    hurt(state, foe, null, creature.attack);
    pushLog(state, `${creature.name} hits the enemy hero for ${creature.attack}.`);
  }
  return true;
}

export function checkWinner(state) {
  if (state.phase !== "battle") return;
  if (state.foe.health <= 0) {
    state.phase = "over";
    state.winner = "player";
  } else if (state.player.health <= 0) {
    state.phase = "over";
    state.winner = "foe";
  }
}

/** A staged mid-game board for screenshots: rich, readable, honest
 *  about what a real turn looks like. */
export function stageBattle(state) {
  state.phase = "battle";
  state.turn = 7;
  const put = (side, id, ready, damage = 0) => {
    const card = makeCard(id);
    side.board.push({
      ...card, uid: nextUid++, maxHealth: card.health,
      health: card.health - damage, ready,
    });
  };
  put(state.player, "briar-wolf", true);
  put(state.player, "reef-guard", true, 2);
  put(state.player, "storm-racer", false);
  put(state.foe, "ash-hound", false);
  put(state.foe, "elder-oak", false, 3);
  state.player.health = 24;
  state.foe.health = 19;
  state.player.maxEnergy = 6;
  state.player.energy = 4;
  state.foe.maxEnergy = 6;
  state.player.hand = ["ember-bolt", "sky-lancer", "healing-rain", "cinder-imp", "deep-current"].map(makeCard);
  state.foe.hand = state.foe.hand.slice(0, 4);
  pushLog(state, "Briar Wolf trades blows for 4.");
  pushLog(state, "Your turn — 4 energy left.");
  return state;
}
