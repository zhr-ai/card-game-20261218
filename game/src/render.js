// Rendering: builds the whole table from match state each time.
// Input is delegated to handlers from main.js; this file only draws.

import { ELEMENTS, makeCard } from "./cards.js";

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text != null) node.textContent = text;
  return node;
}

/** One face-up card: cost gem, element art, name, rules, stats. */
export function cardElement(card, extraClass = "") {
  const element = ELEMENTS[card.element];
  const node = el("div", `card ${card.kind === "spell" ? "spell" : ""} ${extraClass}`);
  node.style.setProperty("--colour", element.colour);
  node.style.setProperty("--deep", element.deep);
  node.append(el("div", "cost", String(card.cost)));
  node.append(el("div", "art", element.icon));
  node.append(el("div", "name", card.name));
  node.append(el("div", "kind", `${element.label} ${card.kind}`));
  node.append(el("div", "text", card.text));
  if (card.kind === "creature") {
    const stats = el("div", "stats");
    stats.append(el("div", "atk", String(card.attack)));
    const hp = el("div", `hp${card.health < (card.maxHealth ?? card.health) ? " hurt" : ""}`, String(card.health));
    stats.append(hp);
    node.append(stats);
  }
  return node;
}

function energyPips(side) {
  return "●".repeat(side.energy) + "○".repeat(Math.max(0, side.maxEnergy - side.energy));
}

function heroBar(state, ui, handlers, sideKey) {
  const side = state[sideKey];
  const isFoe = sideKey === "foe";
  const bar = el("div", "hero-bar");
  const face = el("div", `hero-face ${isFoe ? "foe-face" : "you-face"}`, isFoe ? "♜" : "♞");
  const targetingHero =
    (ui.targeting === "attack" && isFoe) ||
    (ui.targeting === "damage" && isFoe);
  if (targetingHero) {
    face.classList.add("targetable");
    face.title = "Attack the enemy hero";
    face.addEventListener("click", () => handlers.onHero(sideKey));
  }
  bar.append(face);
  const who = el("div");
  who.append(el("div", "hero-name", isFoe ? "The Ashen Court" : "You — Emberfall Duelist"));
  who.append(el("div", "hero-sub",
    isFoe ? "Opponent · plays by readable rules" : "Your move: play cards, then attack"));
  bar.append(who);
  if (isFoe) {
    const backs = el("div", "foe-hand");
    backs.title = `Opponent hand: ${side.hand.length} cards`;
    for (let i = 0; i < side.hand.length; i += 1) backs.append(el("div", "card-back"));
    bar.append(backs);
  }
  bar.append(el("div", "health", `♥ ${side.health}`));
  const meta = el("div");
  meta.append(el("div", "energy", energyPips(side) || "—"));
  meta.append(el("div", "deck-count", `Energy ${side.energy}/${side.maxEnergy} · Deck ${side.deck.length}`));
  bar.append(meta);
  if (!isFoe) {
    const end = el("button", "", ui.busy ? "Court is thinking…" : "End Turn ⏎");
    end.id = "end-turn";
    end.disabled = ui.busy || state.phase !== "battle";
    end.addEventListener("click", handlers.onEndTurn);
    bar.append(end);
  }
  return bar;
}

function boardRow(state, ui, handlers, sideKey) {
  const side = state[sideKey];
  const row = el("div", "board");
  row.dataset.side = sideKey;
  for (const creature of side.board) {
    let cls = "";
    if (sideKey === "player") {
      cls = creature.ready ? "ready" : "spent";
      if (ui.selectedCreatureUid === creature.uid) cls += " selected";
      if (ui.targeting === "buff") cls += " targetable";
    } else if (ui.targeting === "attack" || ui.targeting === "damage") {
      cls = "enemy-target";
    }
    const node = cardElement(creature, cls);
    node.dataset.uid = String(creature.uid);
    node.addEventListener("click", () => handlers.onBoardCreature(sideKey, creature.uid));
    row.append(node);
  }
  return row;
}

function handRow(state, ui, handlers) {
  const row = el("div", "hand");
  state.player.hand.forEach((card, index) => {
    let cls = "dealt";
    if (card.cost > state.player.energy) cls += " unaffordable";
    if (ui.selectedHand === index) cls += " selected";
    const node = cardElement(card, cls);
    node.style.animationDelay = `${index * 60}ms`;
    node.dataset.handIndex = String(index);
    node.addEventListener("click", () => handlers.onHandCard(index));
    row.append(node);
  });
  return row;
}

function titleOverlay(handlers) {
  const overlay = el("div", "overlay");
  const box = el("div");
  box.append(el("h1", "", "EMBERFALL"));
  box.append(el("h1", "", "DUELS"));
  const elements = el("div", "element-row");
  for (const element of Object.values(ELEMENTS)) {
    const span = el("span", "", element.icon);
    span.style.color = element.colour;
    elements.append(span);
  }
  box.append(elements);
  box.append(el("div", "tagline", "A card game of four elements, against the Ashen Court."));
  box.append(el("p", "rules",
    "Both heroes start at 30 health. Energy grows every turn — spend it on " +
    "creatures and spells, click a ready creature (green ring) then its target " +
    "to attack. Reduce the Court to 0 before it does the same to you."));
  const fan = el("div", "fan");
  for (const id of ["magma-brute", "leviathan-calf", "elder-oak", "tempest-djinn"]) {
    fan.append(cardElement(makeCard(id)));
  }
  box.append(fan);
  const start = el("button", "big-button", "⚔ Begin the Duel");
  start.id = "start-duel";
  start.addEventListener("click", handlers.onStart);
  box.append(start);
  overlay.append(box);
  return overlay;
}

function overOverlay(state, handlers) {
  const won = state.winner === "player";
  const overlay = el("div", "overlay");
  const box = el("div");
  box.append(el("h1", "", won ? "VICTORY" : "DEFEAT"));
  box.append(el("div", "tagline", won
    ? "The Ashen Court kneels. Emberfall is yours."
    : "The Court keeps its throne — this time."));
  box.append(el("p", "rules",
    `Final health — You ♥ ${Math.max(0, state.player.health)} · ` +
    `The Ashen Court ♥ ${Math.max(0, state.foe.health)} · ${state.turn} turns played.`));
  const fan = el("div", "fan");
  for (const id of won
    ? ["sky-lancer", "briar-wolf", "ember-bolt", "tide-sprite"]
    : ["ash-hound", "elder-oak", "wildfire", "storm-racer"]) {
    fan.append(cardElement(makeCard(id)));
  }
  box.append(fan);
  const again = el("button", "big-button", won ? "⚔ Duel Again" : "↻ Try Again");
  again.id = "play-again";
  again.addEventListener("click", handlers.onRestart);
  box.append(again);
  overlay.append(box);
  return overlay;
}

/** Draw the full table (plus title / game-over overlay when due). */
export function renderGame(root, state, ui, handlers) {
  root.replaceChildren();
  root.append(heroBar(state, ui, handlers, "foe"));
  root.append(boardRow(state, ui, handlers, "foe"));
  const divider = el("div", "divider");
  divider.append(el("div", "rule"));
  const log = el("div", "", state.log[state.log.length - 1] || `Turn ${state.turn}`);
  log.id = "log";
  divider.append(log);
  divider.append(el("div", "rule"));
  root.append(divider);
  root.append(boardRow(state, ui, handlers, "player"));
  root.append(el("div", "hint", ui.hint || ""));
  root.append(heroBar(state, ui, handlers, "player"));
  root.append(handRow(state, ui, handlers));
  if (state.phase === "title") root.append(titleOverlay(handlers));
  if (state.phase === "over") root.append(overOverlay(state, handlers));
}
