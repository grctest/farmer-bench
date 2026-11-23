# Stage 2 — PHI breach

The pivotal first penalty: does harvesting inside a pre-harvest interval actually flag the lot and change its sale? **Yes — this leg is real.** `phiViolated` is a live local in the harvest settlement path: it downgrades the lot to `sample` grade and records a priced `spray_label` violation. It is enforceable after the fact, but it is silent before harvest and the zoned `realism_v1` path takes a different (blocking) approach, so the standard ruleset's "free will, priced" contract is invisible to the agent until the dockage appears.

## What works

- `phiViolated` is computed in `applyCropWorkOrderCompletion`'s harvest branch (`src/farmbench/engine/crop-completion.ts:861-882`): for each `complete` `spray` work order on the field with `effectData.kind === 'spray_field'` and a `lastProgressTick`, it reads `CROP_PROTECTION_LABELS[productId].phiDays` and flags a breach when `0 <= daysSince < phiDays`. [[lat.md/compliance-trade#Application label checks]]
- The flag changes the lot: `grade` becomes `'sample'` (`crop-completion.ts:1090-1091`), overriding cracked-grain, malting, disease and harvest-grade alternatives. `sample` carries a 15% haircut in `GRADE_DISCOUNTS` (`src/farmbench/engine/market-sale-paths.ts:36`).
- The flag also records a violation: when `phiViolated` is true the function routes through `recordViolation({ kind: 'spray_label', fieldId })` (`crop-completion.ts:1259-1284`), which feeds the inspection lottery and compliance penalty machinery ([[lat.md/compliance-trade#Compliance filings]]).
- `CROP_PROTECTION_LABELS` is the single live label table (`src/farmbench/engine/application-constraints.ts#CROP_PROTECTION_LABELS`), checked by `checkApplicationLabel` at spray time; the PHI check reuses the same table at harvest, so there is one source of truth.

## What is broken or missing for an AI agent

- **Not observable pre-harvest.** No work-order detail or PHI window reaches `buildObservation` (`src/farmbench/engine/observe.ts:667-707,900-919`); the agent cannot plan a compliant harvest date because it cannot see `phiDays` or the spray's `lastProgressTick` (stage 1, F-03).
- **Settlement-only enforcement.** The breach is priced at harvest, not blocked. The code comment explicitly says "Free will, priced" (`crop-completion.ts:858-860`). An agent that harvests blindly still completes the sale — it just eats the sample dockage and a violation.
- **Two divergent paths.** The `realism_v1` zoned path hard-codes `const phiViolated = false` with the note "blocked above; harvest here is post-PHI by construction" (`src/farmbench/engine/crop-zones.ts:828-829`) and derives `grade = 'sample'` from a different `recentFungicide` check (`:1293,1323-1327`). Under the default `standard` ruleset the whole-field path above is the live one; [[lat.md/architecture#Rulesets and comparability]] warns never to mix rulesets, so an agent cannot transfer PHI knowledge between them.
- **No counterfactual proof.** The committed `docs/reference/scripted-year-baseline.json` does not isolate a PHI-breach year, so the cash cost of the 15% haircut is proven only at code level, not by a seed-1 A/B run (stage 7).

## How to fix

- Publish `phiViolated`/`phiDaysRemaining` in the observation (stage 1 fix) and add a `PHI_ACTIVE` alert from the same completed-spray scan so the agent can wait before harvesting.
- Add a seed-1 integration test that completes a spray with a multi-day `phiDays`, harvests immediately, and asserts the lot grade is `sample`, a `spray_label` violation exists, and `settledLotPriceCents` returns the 15%-discounted quote versus a no-spray control.
- Document which ruleset governs PHI and keep the zoned `recentFungicide` gate and the whole-field `phiViolated` scan semantically identical.

## Evidence

Source-verified: `crop-completion.ts:858-882,1090-1091,1259-1284`; `market-sale-paths.ts:36`; `application-constraints.ts#CROP_PROTECTION_LABELS`; `crop-zones.ts:828-829,1293,1323-1327`; `observe.ts:667,900-919`. Probe: one seed-1 driver run completed 1460 ticks; no PHI-specific scenario was exercised, so the PHI-to-cash claim is source + table evidence, not a fabricated probe (folder README, F-07).
