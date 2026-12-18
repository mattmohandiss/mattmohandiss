// evidence/zoo-identity/complete.json → scores.{theta0,theta10,int8}.pairs
// Source, alternative, disagreements, then [source matches, alternative matches].
export const stages = ['Initial', 'After 10 steps', 'INT8 control'];
type Matches = [number, number];
const pairs: [number, number, number, Matches, Matches, Matches][] = [
  [1, 2, 2509, [1040, 390], [1171, 410], [2464, 15]],
  [1, 3, 2507, [1058, 415], [1171, 430], [2463, 12]],
  [2, 1, 2509, [1029, 381], [1151, 403], [2464, 19]],
  [2, 3, 2464, [1021, 386], [1117, 411], [2424, 18]],
  [3, 1, 2507, [1121, 364], [1247, 376], [2458, 23]],
  [3, 2, 2464, [1081, 361], [1200, 374], [2417, 19]],
];

export function comparison(source = 0, alternative = 0) {
  const rows = pairs.filter(([a, b]) => !source || (a === source && b === alternative));
  const results = stages.map((stage, i) => {
    const shares = [0, 0, 0];
    for (const [, , n, ...matches] of rows) {
      const [own, other] = matches[i];
      [own, other, n - own - other].forEach((count, j) => {
        shares[j] += 100 * count / n / rows.length;
      });
    }
    return { stage, shares, preference: (shares[0] - shares[1]).toFixed(2) };
  });
  const denominator = source
    ? `ResNets ${source} and ${alternative} disagreed on ${rows[0][2].toLocaleString('en-US')} of 10,000 test images.`
    : 'Each pair disagreed on 2,464–2,509 of 10,000 test images. All six directions count equally.';
  return { results, denominator };
}
