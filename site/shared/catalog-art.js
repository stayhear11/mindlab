// Each scene is decorative. The adjacent card text supplies its accessible name.
const cells = (pattern, classes) => [...pattern]
  .map(mark => '<i' + (classes[mark] ? ' class="' + classes[mark] + '"' : '') + '></i>').join('');
const tiles = values => values.map(value => '<i>' + value + '</i>').join('');

const scenes = {
  Equal: '<span class="art-equation">' + tiles(['2', '+', '3', '=', '5']) + '</span>',
  Recall: '<span class="art-recall">' +
    cells('.x..x..x.x..', { x: 'art-lit' }) + '</span>',
  Sequence: '<span class="art-sequence">' + tiles(['2', '4', '8', '?']) + '</span>',
  Deduction: '<span class="art-people"><i></i><i></i><i></i></span>',
  Mirror: '<span class="art-mirror"><span>' +
    cells('x..xx..x.', { x: 'art-shape' }) +
    '</span><b></b><span>' + cells('..xxx..x.', { x: 'art-shape' }) + '</span></span>',
  Focus: '<span class="art-focus">' +
    cells('rtdttdrtr', { r: 'art-ring', t: 'art-triangle', d: 'art-diamond' }).replace(
      '<i class="art-diamond"></i>', '<i class="art-diamond art-target"></i>') + '</span>',
  Maze: '<span class="art-maze"><i></i><b></b></span>',
  Bid: '<span class="art-bid"><i>◆</i><img src="./assets/bid-chip.webp" alt=""></span>',
  Territory: '<span class="art-territory">' +
    cells('aaa...aaab...abb....bb..', { a: 'art-mine', b: 'art-rival' }) + '</span>'
};

export function catalogArt(game) {
  return scenes[game] ?? '';
}
