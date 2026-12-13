# Findings and fixes

Ranked by severity. Evidence class for every finding: **source- or artifact-verified** (direct reads of the committed JSON and cited source). Runtime not re-probed; no finding changes NAV or the score formula.

Summary: Critical 0 / High 0 / Medium 2 / Low 5.

## F-51-1 - Medium - 120 published lenses collapse to 62 unique arm pairs

- Files/symbols: `docs/reference/scripted-year-baseline.json` -> `lensCounterfactuals`; `src/farmbench/runner/lifecycle-drivers-environmental.ts#soilLens` (426-440), `FERTILE`/`DEPLETED` (745-760), `COUNTERFACTUAL_LENSES` (1610-1618).
- Why: grouping the 120 entries by `(carefulHash, controlHash)` yields 62 groups; 77 lenses sit in a group of size > 1 (largest groups 12, 11, 8, 8). Members of each group share identical terminal hashes, metric and delta while declaring different `seam` strings. `soilLens` only applies the patch it is given, and many lenses reuse the same `FERTILE`/`DEPLETED` patches, so the named seam is not what is priced. The published count overstates independent counterfactual coverage.
- Exact fix: give each lens a transform that isolates its named seam, or document intended equivalences and add a uniqueness assertion to `scripts/check-reference-year.ts` (e.g. fail when two lens ids produce the same `(carefulHash, controlHash)` without an explicit `equivalentTo` declaration). Re-publish the artifact with `bun run reference:year` after the change.
- Positive scenario: each lens id maps to a distinct arm pair, or declares its equivalent lens.
- Negative scenario: two genuinely different seams keep different hashes.

## F-51-2 - Medium - `README.md` lost the profit line that `reference:check` requires

- Files/symbols: `scripts/check-reference-year.ts` `proseSources` (240-257) expects `README.md` to contain `seeds 1–3: −23,045,970 / −27,508,202 / −16,597,981 cents`; `README.md` (45 lines) contains no profit text.
- Why: a full (non-partial) `bun run reference:check` would report `README.md profit figures drift from the committed artifact` even though the artifact and `lat.md/validity-evidence.md:11` are correct. The check chain (`package.json` `check` includes `reference:check`) therefore fails on a docs-only drift.
- Exact fix: restore the published line to `README.md`, or remove the `README.md` entry from `proseSources` if the product README is intentionally number-free.
- Positive scenario: `reference:check` finds the line and passes the prose gate.
- Negative scenario: a wrong profit number in README still fails.

## F-51-3 - Low - Lens evidence is not independently checkable from the artifact

- Files/symbols: `src/farmbench/runner/scenario-library.ts#publishLensCounterfactual` (962-982), `#assertLensCounterfactualDelta` (985-1018), `#runLensCounterfactual` (930).
- Why: the published entry keeps `deltaCents` and the two hashes but drops `carefulNavCents`, `controlNavCents`, `navDeltaCents`, `cashDeltaCents`. The delta sign or magnitude cannot be recomputed offline; the checker trusts `recorded.deltaCents` against a fresh run. The harness comment/prose also says the terminal hashes must differ, but the code never compares `carefulHash` to `controlHash` - the invariant holds today only because a positive delta implies unequal canonical states (`pass: metric.delta > 0`).
- Exact fix: publish the arm values (or both nav and cash deltas) in `publishLensCounterfactual`, and add `if (carefulHash === controlHash) problems.push(...)` in `assertLensCounterfactualDelta` (or a `throw` in `runLensCounterfactual`).
- Positive scenario: a tampered recorded delta is detectable without replaying the engine.
- Negative scenario: a legitimately equal arm pair is rejected loudly.

## F-51-4 - Low - `lensSeedProfitability` caches rejected promises forever

- File/symbol: `src/farmbench/runner/scenario-library.ts#lensSeedProfitable` (852-861).
- Why: the pending promise is stored before it settles and is never deleted on rejection. A transient driver failure poisons every later call in the process, including `selectLensCounterfactualSeed`.
- Exact fix: `const pending = run...; lensSeedProfitability.set(seed, pending); pending.catch(() => lensSeedProfitability.delete(seed)); return pending;`
- Positive scenario: after a transient failure, a retry re-runs the seed instead of reusing the rejection.
- Negative scenario: a successful result stays cached.

## F-51-5 - Low - Fallback seed's unprofitability is not disclosed in the lens entries

- Files/symbols: `src/farmbench/runner/scenario-library.ts#selectLensCounterfactualSeed` (863-868), `docs/reference/scripted-year-baseline.json` `lensCounterfactuals`.
- Why: all 120 entries record `seed: "3"` and `pass: true`, but nothing in that array says the seed itself is unprofitable; a consumer must cross-reference `attempts` to learn that seed 3 lost 16,597,981 cents. The fallback is silent.
- Exact fix: add `seedProfitable`/`seedProfitCents` to each published lens entry (or a top-level `lensSeed` block), and log when the fallback is taken.
- Positive scenario: a reader sees that the lens seed is a relative-delta fixture, not a viable farm.
- Negative scenario: a profitable seed keeps `seedProfitable: true`.

## F-51-6 - Low - `harvestedCropLots: 0` contradicts the grain-settlement prose

- Files/symbols: `docs/reference/scripted-year-baseline.json` `attempts[].harvestedCropLots` (0 for all seeds); `src/farmbench/runner/scripted.ts:991-1008`; `lat.md/validity-evidence.md:11` ("The script dries and delivers its grain so crop lots settle").
- Why: `harvestedCropLots` counts harvested lots matching the scripted crop rotation, and the artifact records none for any seed, while the prose says grain is dried, delivered and settled in the reference year. Either the artifact predates the settlement path or the prose describes a path not reached in the one-year run. Either way the economic anchor exercises no crop sale.
- Exact fix: reconcile the prose with the artifact, or regenerate the artifact from the current driver (`bun run reference:year`) and review the change; if no crop is harvested by design in one year, say so in `lat.md/validity-evidence.md`.
- Positive scenario: prose and artifact agree on whether crop lots settled.
- Negative scenario: a genuinely zero-harvest year still records 0 and is explained.

## F-51-7 - Low - Two mechanic scenarios are the same outcome

- Files/symbols: `docs/reference/scripted-year-baseline.json` `mechanicScenarios`; `src/farmbench/runner/scripted.ts` scenario registry (53-71).
- Why: `pulse_grain_sale` and `specialty_ip_malting_sale` share `finalHash`, `profitCents` (8,148) and `targetValueFlowCents` (46,000); the malting scenario's extra `get_malting_n_guidance` call is read-only, so 12 scenarios yield only 11 distinct outcomes. The specialty path is not independently evidenced.
- Exact fix: make the specialty scenario settle through a distinct malting premium (or document that it intentionally shares the grain-sale settlement and mark it as a duplicate in the artifact).
- Positive scenario: each scenario has a distinct terminal hash.
- Negative scenario: an intentionally equivalent scenario is labeled as such.

## Summary

| Severity | Count |
| --- | --- |
| Critical | 0 |
| High | 0 |
| Medium | 2 |
| Low | 5 |

Fix collisions: F-51-1 and F-51-2 both require a regenerated/published artifact or prose edit but touch different files; F-51-3 and F-51-5 both touch `publishLensCounterfactual` and should be applied together in one artifact regeneration. F-51-4 is isolated to the seed cache; F-51-6 and F-51-7 are artifact/prose reconciliations.
