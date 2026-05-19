const verbs = [
  'dancing', 'juggling', 'yodeling', 'snoring', 'tumbling',
  'bouncing', 'giggling', 'wobbling', 'spinning', 'flailing',
  'waddling', 'hiccuping', 'burping', 'moonwalking', 'somersaulting',
  'tiptoeing', 'prancing', 'galloping', 'slithering', 'zooming',
  'flopping', 'sneezing', 'doodling', 'gargling', 'whistling',
  'mumbling', 'stumbling', 'skipping', 'twirling', 'shimmying',
  'napping', 'surfing', 'clucking', 'dabbing', 'flexing',
  'honking', 'howling', 'jogging', 'karate-chopping', 'levitating',
  'marching', 'nibbling', 'oinking', 'pirouetting', 'quacking',
  'rolling', 'scooting', 'tickling', 'unicycling', 'vibrating',
];

const nouns = [
  'pickle', 'walrus', 'cactus', 'penguin', 'noodle',
  'potato', 'platypus', 'gopher', 'waffle', 'blobfish',
  'narwhal', 'armadillo', 'turnip', 'yeti', 'sloth',
  'llama', 'dumpling', 'iguana', 'pretzel', 'hedgehog',
  'squid', 'muffin', 'flamingo', 'toadstool', 'wombat',
  'pancake', 'chinchilla', 'avocado', 'badger', 'coconut',
  'dingo', 'enchilada', 'ferret', 'gremlin', 'hamster',
  'jellyfish', 'kumquat', 'lemur', 'moose', 'nugget',
  'ocelot', 'puffin', 'quokka', 'radish', 'starfish',
  'toucan', 'urchin', 'vulture', 'woodpecker', 'zebra',
];

export function generateRoomName() {
  const verb = verbs[Math.floor(Math.random() * verbs.length)];
  const noun = nouns[Math.floor(Math.random() * nouns.length)];
  return `${verb}-${noun}`;
}
