// The Emberfall card pool: four elements, told apart by colour and
// shape, never by text alone. Creatures fight on the table; spells
// resolve at once. Every card is an original name and idea.

export const ELEMENTS = {
  ember: { label: "Ember", icon: "▲", colour: "#ff7a45", deep: "#8f2d12" },
  tide: { label: "Tide", icon: "●", colour: "#3ec6e0", deep: "#0d4a63" },
  thorn: { label: "Thorn", icon: "◆", colour: "#7ed957", deep: "#27541a" },
  storm: { label: "Storm", icon: "✦", colour: "#c792ff", deep: "#4a2370" },
};

// kind: "creature" (cost/attack/health) or "spell" (effect + amount).
export const CARD_POOL = [
  { id: "cinder-imp", name: "Cinder Imp", element: "ember", kind: "creature", cost: 1, attack: 2, health: 1, text: "Small, rude, flammable." },
  { id: "ash-hound", name: "Ash Hound", element: "ember", kind: "creature", cost: 2, attack: 3, health: 2, text: "Fetches. Burns. In that order." },
  { id: "magma-brute", name: "Magma Brute", element: "ember", kind: "creature", cost: 5, attack: 6, health: 5, text: "The mountain, walking." },
  { id: "ember-bolt", name: "Ember Bolt", element: "ember", kind: "spell", cost: 2, effect: "damage", amount: 3, text: "Deal 3 damage to any target." },
  { id: "wildfire", name: "Wildfire", element: "ember", kind: "spell", cost: 4, effect: "sweep", amount: 2, text: "Deal 2 damage to every enemy creature." },
  { id: "tide-sprite", name: "Tide Sprite", element: "tide", kind: "creature", cost: 1, attack: 1, health: 3, text: "Hard to drown. Harder to catch." },
  { id: "reef-guard", name: "Reef Guard", element: "tide", kind: "creature", cost: 3, attack: 2, health: 5, text: "The tide holds this line." },
  { id: "leviathan-calf", name: "Leviathan Calf", element: "tide", kind: "creature", cost: 6, attack: 7, health: 7, text: "Still growing. Still polite." },
  { id: "healing-rain", name: "Healing Rain", element: "tide", kind: "spell", cost: 2, effect: "heal", amount: 5, text: "Restore 5 health to your hero." },
  { id: "deep-current", name: "Deep Current", element: "tide", kind: "spell", cost: 3, effect: "draw", amount: 2, text: "Draw 2 cards." },
  { id: "thorn-scout", name: "Thorn Scout", element: "thorn", kind: "creature", cost: 2, attack: 2, health: 3, text: "Knows every path. Owes money on most." },
  { id: "briar-wolf", name: "Briar Wolf", element: "thorn", kind: "creature", cost: 3, attack: 4, health: 3, text: "The forest bites back." },
  { id: "elder-oak", name: "Elder Oak", element: "thorn", kind: "creature", cost: 5, attack: 4, health: 8, text: "Older than the argument." },
  { id: "vital-bloom", name: "Vital Bloom", element: "thorn", kind: "spell", cost: 3, effect: "buff", amount: 2, text: "Give a friendly creature +2/+2." },
  { id: "storm-racer", name: "Storm Racer", element: "storm", kind: "creature", cost: 2, attack: 3, health: 1, text: "Arrives before the thunder." },
  { id: "sky-lancer", name: "Sky Lancer", element: "storm", kind: "creature", cost: 4, attack: 5, health: 3, text: "Charges downhill, from the sky." },
  { id: "tempest-djinn", name: "Tempest Djinn", element: "storm", kind: "creature", cost: 6, attack: 6, health: 6, text: "Three wishes. All weather." },
  { id: "chain-spark", name: "Chain Spark", element: "storm", kind: "spell", cost: 3, effect: "damage", amount: 4, text: "Deal 4 damage to any target." },
];

const byId = new Map(CARD_POOL.map((card) => [card.id, card]));

/** A fresh copy of a pool card, safe to mutate in a match. */
export function makeCard(id) {
  return { ...byId.get(id) };
}

/** The 24-card deck both duelists draw from: the pool, padded with
 *  cheap creatures so early turns always have a play. */
export function buildDeck(rng) {
  const ids = CARD_POOL.map((card) => card.id);
  ids.push("cinder-imp", "tide-sprite", "thorn-scout", "storm-racer", "ash-hound", "ember-bolt");
  const deck = ids.map(makeCard);
  for (let i = deck.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}
