export const projects = [
  {
    id: 'holm',
    title: 'Hølm',
    intro: 'A pixel-art wilderness with a mind of its own.',
    detail: 'What happens if I dig a trench across a creek? In Hølm, I generate a watershed from a seed, then simulate moving water on the GPU. The terrain uses 25 cm cells, the water uses 50 cm cells, and the renderer draws finer details like foam and grass. Digging wakes up the simulation around the cut.',
    image: '/holm.webp',
  },
  {
    id: 'ottonic',
    title: 'Ottonic',
    intro: 'Helping AI assistants read mechanical designs.',
    url: 'https://github.com/ottonic',
  },
  {
    id: 'networks',
    title: 'Tiny networks',
    intro: 'Can a language model write another neural network?',
    detail: 'I train language models to write 21 numbers: the weights and biases of a tiny classifier. I check the resulting network on all 1,000 possible inputs. A 7B model solved all ten held-out threshold problems across two runs, but failed when the rule structure changed. I’m investigating how much the order of those numbers matters.',
  },
  {
    id: 'atlas',
    title: 'Codebase Atlas',
    intro: 'A map for getting your bearings in unfamiliar code.',
    detail: 'A Rust service indexes relationships in the background. The first view groups connections by folder, so you can follow one dependency at a time, all the way down to individual function calls.',
  },
  {
    id: 'tabs',
    title: 'Firefox Tabs MCP',
    intro: 'Finding that one tab I left open on another device.',
    url: 'https://github.com/mattmohandiss/firefox-tabs-mcp',
  },
  {
    id: 'nix',
    title: 'My NixOS setup',
    intro: 'My desktop and development tools, written down as code.',
    url: 'https://github.com/mattmohandiss/nixos-config',
  },
  {
    id: 'world',
    title: 'WorldSim',
    intro: 'Voxel landscapes that change with the light.',
    url: 'https://github.com/mattmohandiss/worldSim',
  },
  {
    id: 'games',
    title: 'Beyond the hits',
    intro: 'Recommending games beyond the usual bestsellers.',
    detail: 'I compared eight ways to recommend video games. Reranking a shortlist using game descriptions raised the top-ten hit rate from 21.34% to 22.35% over a popularity baseline. The bigger difference was in what people got to see: the recommendations spanned 55.79% of the catalog, up from 1.07%.',
  },
  {
    id: 'sheep',
    title: 'Sheep',
    intro: 'How a flock responds to a sheepdog, one sheep at a time.',
    url: 'https://github.com/mattmohandiss/sheep',
  },
  {
    id: 'too-fast',
    title: 'Too Fast 2',
    intro: 'A puzzle game about shapes and colors. Play in your browser.',
    url: 'https://mattmohandiss.github.io/Too-Fast-2/',
  },
];
