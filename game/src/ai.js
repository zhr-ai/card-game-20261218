// The Ashen Court's brain: readable, counterable choices. It plays
// its most expensive affordable cards, removes big threats with
// spells, and attacks face unless a trade is clearly profitable.

import { attackWith, otherSide, playBlocker, playCard } from "./state.js";

/** Score a creature as a removal target: attack first, then health. */
function threat(creature) {
  return creature.attack * 2 + creature.health;
}

/** Pick the spell target the court would choose, or null. */
function spellTarget(state, side, card) {
  const foe = otherSide(state, side);
  if (card.effect === "damage") {
    const big = [...foe.board].sort((a, b) => threat(b) - threat(a))[0];
    if (big && big.health <= card.amount && big.attack >= 3) {
      return { side: foe, creature: big };
    }
    if (foe.health <= card.amount) return { side: foe, creature: null };
    return big ? { side: foe, creature: big } : { side: foe, creature: null };
  }
  if (card.effect === "buff") {
    const best = [...side.board].sort((a, b) => threat(b) - threat(a))[0];
    return best ? { side, creature: best } : null;
  }
  return null;
}

/** Play every card the court can afford, dearest first. */
export function aiPlayCards(state, side) {
  let played = true;
  while (played && state.phase === "battle") {
    played = false;
    const order = side.hand
      .map((card, index) => ({ card, index }))
      .filter(({ card }) => !playBlocker(state, side, card))
      .sort((a, b) => b.card.cost - a.card.cost);
    for (const { card, index } of order) {
      const target = card.kind === "spell" ? spellTarget(state, side, card) : null;
      if (card.kind === "spell" && (card.effect === "damage" || card.effect === "buff") && !target) continue;
      if (playCard(state, side, index, target)) {
        played = true;
        break;
      }
    }
  }
}

/** Attack with every ready creature: take free kills, else go face. */
export function aiAttack(state, side) {
  const foe = otherSide(state, side);
  for (const creature of [...side.board]) {
    if (state.phase !== "battle" || !creature.ready) continue;
    const freeKill = foe.board
      .filter((c) => c.health <= creature.attack && c.attack < creature.health)
      .sort((a, b) => threat(b) - threat(a))[0];
    const mustTrade = foe.board
      .filter((c) => c.attack >= 5 && c.health <= creature.attack)
      .sort((a, b) => threat(b) - threat(a))[0];
    const target = freeKill || mustTrade;
    attackWith(state, side, creature, target
      ? { side: foe, creature: target }
      : { side: foe, creature: null });
  }
}

/** The court's whole turn, in the order a player would take it. */
export function aiTakeTurn(state, side) {
  aiPlayCards(state, side);
  aiAttack(state, side);
}
