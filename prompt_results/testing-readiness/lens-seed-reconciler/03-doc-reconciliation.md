# Doc reconciliation

Every claim named by the prompt was checked against `docs/reference/scripted-year-baseline.json`, the current `lat.md/` paragraphs, and the recomputed seasons. Evidence: `source-verified`, `artifact-derived`, and `runtime-probed`.

## Claim-by-claim

| Source claim | Verdict | Witness |
|---|---|---|
| `lat.md/validity-evidence.md#Counterfactual lens harness`: 120 lenses all recorded on seed 3 | **true** | artifact `lensCounterfactuals` length 120, all `seed: "3"` |
| same: selector tries 2, 3, 1 and uses seed 3 when none clears the floor; artifact reports all three unprofitable | **true** to the artifact | source lines 826/867; artifact `attempts[0..2].profitable == false` |
| same: `runLensCounterfactual` "asserts a strictly positive NAV-or-cash delta and differing terminal hashes" | **false as written** | `runLensCounterfactual` sets `pass: metric.delta > 0` and returns; it never throws. `assertLensCounterfactualDelta` (script only) checks `pass`/delta/hashes against the record, not hash inequality |
| `lat.md/scoring.md#NAV and counterfactual evidence`: 120 entries, seed 3 fallback, all three attempts `profitable: false` | **true** | artifact `lensCounterfactuals` and `attempts` |
| `lat.md/scoring.md#NAV and counterfactual evidence`: a lens passes when delta is positive | **true** | `runLensCounterfactual` line 928 (`pass: metric.delta > 0`) and `lensMetric` |
| `lat.md/scoring.md#Rankability and validity gates`: a cited seed-3 NAV figure | **not present in current prose** | the only per-seed NAV/profit figures are in `lat.md/validity-evidence.md#Baselines`; artifact seed 3 is terminal 18,512,657¢ / opening 35,110,638¢ / profit −16,597,981¢ |
| `lat.md/validity.md#Publication gates`: publication gates decide whether a run may publish | **true but incomplete for lenses** | V5 (`evaluateValidityGates`) checks only attempt-derived `ReferencePolicyEvidence`; lens counterfactuals are not a gate input |
| `lat.md/validity-evidence.md#Baselines`: profits −23,045,970 / −27,508,202 / −16,597,981 | **matches artifact, stale vs replay** | recomputed: −13,109,562 / −23,800,623 / −6,297,669 (see [01-artifact-authority.md](01-artifact-authority.md)) |

## Which claim is wrong, and what settles it

The claim that **"only profitable seeds are graded"** (repeated in source comments and the lens-evidence UI) is wrong. The artifact settles it:

- `attempts[0]` (seed 1): `profitable: false`, `profitCents: -23,045,970`
- `attempts[1]` (seed 2): `profitable: false`, `profitCents: -27,508,202`
- `attempts[2]` (seed 3): `profitable: false`, `profitCents: -16,597,981`

The code settles it too: `selectLensCounterfactualSeed` returns `LENS_COUNTERFACTUAL_FALLBACK_SEED = '3'` after all three calls to `lensSeedProfitable` fail. All 120 lens entries are therefore relative-delta counterfactuals on an unprofitable seed, not evidence that profitable seeds were selected.

Conversely, the two cited `lat.md` sections (`validity-evidence#Counterfactual lens harness` and `scoring#NAV and counterfactual evidence`) already describe that fallback and the unprofitable artifact correctly. The "published docs disagree" premise is not true for those two sections in the current tree; the disagreement is between them and the stale source comments/UI copy. The prompt's own citation of a seed-3 NAV figure under `scoring#Rankability and validity gates` also does not resolve: no such figure appears in that section.

## Stale numbers vs the current engine

The committed artifact and the prose figures match each other, but neither matches a fresh replay:

- artifact seed 3 terminal NAV 18,512,657¢ → recomputed 15,880,831¢;
- artifact seed 2 outcome `completed` → recomputed `bankrupt`;
- all three opening NAVs 35,110,638¢ → recomputed 22,178,500¢;
- all three final hashes differ.

That divergence is the artifact-drift finding in [findings-and-fixes.md](findings-and-fixes.md), not a doc-prose mismatch.

