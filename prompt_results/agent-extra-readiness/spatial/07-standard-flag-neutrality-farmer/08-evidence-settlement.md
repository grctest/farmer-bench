# Stage 8 — Evidence and settlement (fixed-seed 365-day year)

Question: does a fixed-seed 365-day year produce observable evidence that explicit flags are
hash-neutral, or is the mechanic cosmetic?

## Verdict

**Observable but unproven.** The platform can emit hash/NAV evidence, and the agent can read the
resolved config, but there is no committed 365-day artifact or gate that demonstrates
explicit-vs-implicit neutrality — and the flags themselves are cosmetic (hashed, inert).

## What works (source-verified)

- `src/farmbench/runner/scripted.ts#ScriptedRunResult` (lines 142–165) publishes `finalHash`,
  `navCents` and a full `score` for a scripted year, and `runScriptedFarmYears` drives a whole
  season through `createRun` + `endPhase` (`scripted.ts:177–204`, 321+). So a `--seed 1` year does
  produce an observable terminal hash and NAV.
- `src/farmbench/engine/facade.ts#snapshot` / `#stateHash` (lines 431–445) and tool envelopes
  carry per-phase `stateHash`; a fixed-seed run can be replayed and compared tick by tick.
- `get_run_config` (`tools/registry/foundation.ts:203–210, 903–912`) makes the resolved ruleset,
  spatial and livestock fields observable to the agent before it acts.
- `tests/unit/consequence-single-mode-determinism.test.ts:85–110` pins that replaying a seed
  yields the same config/hash chain and that the default spatial stamp is exactly
  `{ cellM: 1, zonesEnabled: true, gridEnabled: true }` — a committed single-mode artifact.
- `src/farmbench/engine/spatial/grid-tick.ts#gridLiveChecksum` and `snapshotFieldGrid`
  (`spatial-realism.md#Grid snapshots`) preserve grid truth across phase/session boundaries, so
  a real physics change would be visible as a hash delta.

## What is broken or missing

- **No committed test/artifact drives an explicit spatial override through a 365-day season and
  compares hash/NAV to the implicit leg.** Grep for `spatial` in `tests/` finds only
  `w1-run-config-detail.test.ts` (pure resolver assertions),
  `consequence-single-mode-determinism.test.ts` (default stamp), and
  `parallel-rollup-cache.test.ts` (fixture config) — nothing for override neutrality or for
  `gridEnabled: false` gating.
- **No publication gate checks cross-attempt hash equality.** Publication rests on V1–V9 evidence
  (`lat.md/design-decisions.md#Evidence over claims`) and rankability by outcomes; the only
  ruleset guard (`mixedRulesetRejection`) is uncalled. So the "hash comparability as publication
  gate" promise in `lat.md/architecture.md#Rulesets and comparability` is not enforced against
  this seam.
- The flags are cosmetic in the sense that matters: they change the hash (via `runConfig`) but
  never change field zones, grid rasters, settlement or NAV (Stage 5). A 365-day probe would show
  two different `finalHash` values with identical NAV — the exact "different hash, identical NAV"
  result earlier audits flagged, not evidence of neutrality.
- Provenance misreport: `season/attempt.ts:421–423` and `runner/results.ts:602` take `spatialCellM`
  from the override stamp, so the artifact can claim 5 m while the run used 1 m.

## Fix

- Add a fixed-seed (`--seed 1`) scripted-year comparison artifact: implicit defaults vs
  `spatial: SPATIAL_DEFAULTS` → assert equal `finalHash` and equal `navCents` across 1,460 ticks.
- Add a second leg with `gridEnabled: false` / `cellM: 5` that asserts either a coded rejection or
  a real physics change (never a hash-only drift with identical NAV).
- Add a validity-evidence section / gate that compares replay hash chains across attempts sharing
  seed/catalog/config, and wire `mixedRulesetRejection` into `buildLeaderboard`.
- Make `spatialCellM` provenance read `field.gridRef.cellM`.

## Evidence

**source-verified** — `scripted.ts#ScriptedRunResult`, `facade.ts#snapshot`/`#stateHash`,
`get_run_config` chain, test inventory, `season/attempt.ts`, `runner/results.ts`. Runtime behavior
was **not** re-probed (no dispatcher probe and no tests were run, per operator instruction);
neutrality and the drift are derived from source/symbol chains.
