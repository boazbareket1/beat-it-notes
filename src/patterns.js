// Card types, difficulty levels and pattern generation.

import quarterImg from "../assets/quarter.png";
import eighthsImg from "../assets/eighths.png";
import restImg from "../assets/rest.png";

export const CARD = {
  quarter_down: { label: "רבע", sound: "בום", dir: "down", img: quarterImg, color: "#C4AD8A" },
  quarter_up: { label: "רבע", sound: "טאק", dir: "up", img: quarterImg, color: "#7BBFB0" },
  eighths_down: { label: "שתי שמיניות", sound: "בום×2", dir: "down", img: eighthsImg, color: "#C4AD8A" },
  eighths_up: { label: "שתי שמיניות", sound: "טאק×2", dir: "up", img: eighthsImg, color: "#7BBFB0" },
  rest: { label: "שתק", sound: "—", dir: "rest", img: restImg, color: "#888" },
};

// Sixteenth and triplet cards exist only in the full game (rhythm-16).
export const FULL_CARD = {
  sixteenths_down: { sound: "בום×4", dir: "down", color: "#C4AD8A" },
  sixteenths_up: { sound: "טאק×4", dir: "up", color: "#7BBFB0" },
  triplet_down: { sound: "בום×3", dir: "down", color: "#C4AD8A" },
  triplet_up: { sound: "טאק×3", dir: "up", color: "#7BBFB0" },
  sixteenthsEighth_down: { sound: "בום ♬♪", dir: "down", color: "#C4AD8A" },
  sixteenthsEighth_up: { sound: "טאק ♬♪", dir: "up", color: "#7BBFB0" },
  eighthSixteenths_down: { sound: "בום ♪♬", dir: "down", color: "#C4AD8A" },
  eighthSixteenths_up: { sound: "טאק ♪♬", dir: "up", color: "#7BBFB0" },
};
Object.assign(CARD, FULL_CARD);

export const FLIP = {
  quarter_down: "quarter_up",
  quarter_up: "quarter_down",
  eighths_down: "eighths_up",
  eighths_up: "eighths_down",
  sixteenths_down: "sixteenths_up",
  sixteenths_up: "sixteenths_down",
  triplet_down: "triplet_up",
  triplet_up: "triplet_down",
  sixteenthsEighth_down: "sixteenthsEighth_up",
  sixteenthsEighth_up: "sixteenthsEighth_down",
  eighthSixteenths_down: "eighthSixteenths_up",
  eighthSixteenths_up: "eighthSixteenths_down",
  rest: "rest",
};

// Full game: every rhythm pattern, introduced step by step.
export const FULL_LEVELS = [
  { name: "רמה 1", sub: "רבע בס + שתק", types: ["quarter_down", "rest"], color: "#B8C96A" },
  { name: "רמה 2", sub: "שמיניות + שילוב בס וסנר", types: ["quarter_down", "rest", "eighths_down", "quarter_up"], color: "#7BBFB0" },
  { name: "רמה 3", sub: "+ שש-עשריות", types: ["quarter_down", "rest", "eighths_down", "quarter_up", "sixteenths_down", "eighths_up"], color: "#9BAED0" },
  {
    name: "רמה 4",
    sub: "הכל כולל שלשות",
    types: Object.keys(CARD),
    color: "#B09ACE",
  },
];

export const LEVELS = [
  { name: "רמה 1", sub: "רבע בס + שתק", types: ["quarter_down", "rest"], color: "#B8C96A" },
  { name: "רמה 2", sub: "+ שמיניות", types: ["quarter_down", "rest", "eighths_down"], color: "#7BBFB0" },
  { name: "רמה 3", sub: "שילוב בס וסנר", types: ["quarter_down", "quarter_up", "rest"], color: "#9BAED0" },
  {
    name: "רמה 4",
    sub: "הכל",
    types: ["quarter_down", "quarter_up", "eighths_down", "eighths_up", "rest"],
    color: "#B09ACE",
  },
];

export const BAR_LENGTH = 4;

// Random bar from the level's pool. A bar of only rests is rejected (nothing to clap).
export function randomBar(level, levels = LEVELS) {
  const pool = levels[level - 1].types;
  let bar;
  do {
    bar = Array.from({ length: BAR_LENGTH }, () => pool[Math.floor(Math.random() * pool.length)]);
  } while (bar.every((t) => t === "rest"));
  return bar;
}

// Every distinct bar the level's cards can make (an all-rest bar is left out).
function allBars(pool) {
  let bars = [[]];
  for (let i = 0; i < BAR_LENGTH; i++) bars = bars.flatMap((b) => pool.map((t) => [...b, t]));
  return bars.filter((b) => !b.every((t) => t === "rest"));
}

// A deck with no bar repeated. When the level has fewer distinct bars than
// the deck size, every bar appears once before any comes back. The first bar
// of a new deck is never the last bar of the previous one.
export function buildDeck(level, levels = LEVELS, size = 20, last = null) {
  const all = allBars(levels[level - 1].types);
  for (let i = all.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [all[i], all[j]] = [all[j], all[i]];
  }
  const deck = all.slice(0, Math.min(size, all.length));
  if (last && deck.length > 1 && sameBar(deck[0], last)) deck.push(deck.shift());
  return deck;
}

export function sameBar(a, b) {
  return a.length === b.length && a.every((t, i) => t === b[i]);
}

// Describes the bar in words, e.g. "בום > טאק > שתק > בום"
export function describeBar(bar) {
  return bar
    .map((t) => (t === "rest" ? "(שתק)" : CARD[t].sound.replace("×2", "×2")))
    .join(" > ");
}
