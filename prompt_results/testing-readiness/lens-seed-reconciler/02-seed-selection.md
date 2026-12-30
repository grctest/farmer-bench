# Seed selection

`selectLensCounterfactualSeed` was traced against the artifact and the recomputed seed profits. Evidence: `source-verified` plus `runtime-probed` seed profitability (which drives the selector deterministically).

## Behaviour

`src/farmbench/runner/scenario-library.ts#selectLensCounterfactualSeed` (line 867) loops `LENS_COUNTERFACTUAL_SEEDS = ['2', '3', '1']` (line 826), calls `lensSeedProfitable(seed)` (line 856), and returns the first seed for which `lensSeedProfitable` resolves true:

```ts
const pending = runScriptedFarmYears(seed, 1, 'dispatcher', undefined, {
  allFields: true,
}).then((result) => result.score.profitable && result.score.profitCents > 0);
...
for (const seed of LENS_COUNTERFACTUAL_SEEDS) {
  if (await lensSeedProfitable(seed)) return seed;
}
return LENS_COUNTERFACTUAL_FALLBACK_SEED; // '3'
```

Recomputed seed profits (see [01-artifact-authority.md](01-artifact-authority.md)):

- seed 2: −23,800,623¢ → `profitable: false`
- seed 3: −6,297,669¢ → `profitable: false`
- seed 1: −13,109,562¢ → `profitable: false`

Therefore every `lensSeedProfitable` call is false and `selectLensCounterfactualSeed()` returns the fallback **`'3'`**. The artifact's own `attempts[2]` records seed 3 as `profitable: false` (`profitCents: -16,597,981` in the committed copy; `-6,297,669` on recompute).

## Verdict

The stated requirement — "selectLensCounterfactualSeed must grade only seeds that the artifact marks profitable" — **fails**. The selector deliberately falls back to seed 3 even when no seed is profitable, so all 120 graded lens pairs run on a seed the artifact marks unprofitable.

No guard or rejection code exists for this path; the fallback is unconditional. The only observable effect is that every published `lensCounterfactual.seed` is `"3"`.

## Conflicting prose

The following claims are contradicted by the artifact and the selector's real return value:

- `src/farmbench/runner/scenario-library.ts:825` — `/** Published counterfactual seeds ordered by verified profitability. */`
- `src/farmbench/runner/scenario-library.ts:866` — `/** Selects the first published seed whose scripted year actually makes money. */`
- `src/farmbench/runner/scenario-library.ts:938` — `/** Runs the full published lens counterfactual set on one profitable seed. */`
- `src/farmbench/runner/scenario-library.ts:950` — `/** Published profitable seed reused by the v6 persona lanes; never seed 1. */`
- `src/_elysia/app/src/lens-evidence.ts:120` — `'marked not profitable in the artifact; the seed selector grades only profitable seeds'`
- `src/_astro/src/components/game/lens-library.tsx:160` — "Only seeds marked profitable in the artifact are graded; a losing seed is shown disabled with the reason."

The two cited `lat.md` sections do not make that "only profitable" claim; they describe seed 3 as the unprofitable fallback. The contradictory claims live in source comments and UI copy.

