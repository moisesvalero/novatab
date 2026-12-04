import { writable } from "svelte/store";

export const CURATED_QUOTES = [
  {
    text: "La simplicidad es la máxima sofisticación.",
    author: "Leonardo da Vinci",
  },
  { text: "Hacer menos cosas, pero hacerlas mejor.", author: "Dieter Rams" },
  {
    text: "El futuro pertenece a quienes creen en la belleza de sus sueños.",
    author: "Eleanor Roosevelt",
  },
  {
    text: "La creatividad es la inteligencia divirtiéndose.",
    author: "Albert Einstein",
  },
  {
    text: "El único modo de hacer un gran trabajo es amar lo que haces.",
    author: "Steve Jobs",
  },
  {
    text: "No cuentes los días, haz que los días cuenten.",
    author: "Muhammad Ali",
  },
  { text: "El momento perfecto es ahora.", author: "Proverbio Zen" },
  {
    text: "La claridad precede a la maestría.",
    author: "Robin Sharma",
  },
  {
    text: "Pequeños pasos cada día conducen a grandes resultados.",
    author: "Proverbio popular",
  },
  {
    text: "El enfoque consiste en decir que no a cien buenas ideas.",
    author: "Steve Jobs",
  },
  {
    text: "La disciplina es elegir entre lo que quieres ahora y lo que más quieres.",
    author: "Abraham Lincoln",
  },
  {
    text: "Lo perfecto es enemigo de lo bueno.",
    author: "Voltaire",
  },
];

export function getDailyQuoteIndex(total, date = new Date()) {
  const daySeed =
    date.getFullYear() * 10000 + (date.getMonth() + 1) * 100 + date.getDate();
  return daySeed % total;
}

function createQuotesStore() {
  const initialIndex = getDailyQuoteIndex(CURATED_QUOTES.length);

  const { subscribe, update } = writable({
    index: initialIndex,
    quote: CURATED_QUOTES[initialIndex],
  });

  return {
    subscribe,
    nextQuote: () => {
      update((curr) => {
        const nextIdx = (curr.index + 1) % CURATED_QUOTES.length;
        return { index: nextIdx, quote: CURATED_QUOTES[nextIdx] };
      });
    },
  };
}

export const quotesStore = createQuotesStore();
