// Frases famosas sobre perfumes
export const PERFUME_QUOTES = [
  {
    quote: "Perfume é a forma mais intensa de memória.",
    author: "Jean Paul Guerlain"
  },
  {
    quote: "Um perfume é como uma peça de roupa, uma mensagem, uma maneira de se apresentar.",
    author: "Paloma Picasso"
  },
  {
    quote: "Perfume é a arte que faz a memória falar.",
    author: "Kilian Hennessy"
  },
  {
    quote: "Onde você deve usar perfume? Onde quer que deseje ser beijada.",
    author: "Coco Chanel"
  },
  {
    quote: "O perfume de uma mulher diz mais sobre ela do que sua caligrafia.",
    author: "Christian Dior"
  },
  {
    quote: "Perfume é o acessório invisível que completa a identidade de uma mulher.",
    author: "Hubert de Givenchy"
  },
  {
    quote: "O perfume é a forma mais forte de reminiscência.",
    author: "Vladimir Nabokov"
  },
  {
    quote: "Não há nada mais memorável do que um cheiro.",
    author: "Diane Ackerman"
  },
  {
    quote: "Um perfume deve ser como música: harmonioso, com notas altas e baixas.",
    author: "Serge Lutens"
  },
  {
    quote: "O cheiro e a memória são parceiros viscerais.",
    author: "Tom Robbins"
  }
];

// Get a random quote (not Guerlain's for non-home pages)
export const getRandomQuote = (excludeGuerlain = true) => {
  const quotes = excludeGuerlain 
    ? PERFUME_QUOTES.filter(q => q.author !== "Jean Paul Guerlain")
    : PERFUME_QUOTES;
  return quotes[Math.floor(Math.random() * quotes.length)];
};

// Get Guerlain quote specifically
export const getGuerlainQuote = () => PERFUME_QUOTES[0];
