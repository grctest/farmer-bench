# Stage 3 — Ration and nutrition (honey bees, rerun3)

Verified current: sugar-syrup, 15 kg winter target, 0.08 kg/day nectar (days 60–240), winter-risk derivation and strip-mowing starvation are live. Verdict: mostly functional.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Winter feed target | `bees.ts#DEFAULT_WINTER_FEED_TARGET_KG=15`, `winterFeedRationKg` | source-verified | pass |
| Nectar 0.08 kg/day | `bees.ts` nectar constants / `updateColony` flow | source-verified | pass |
| Winter risk | `bees.ts#deriveWinterRisk` | source-verified | pass |
| Water gating | `bees.ts#consumeColonyWater` | source-verified | pass |
| Strip-mow starvation | `apiary-gates.ts#FORAGE_DEARTH_GRACE_TICKS/#FORAGE_DEARTH_HEALTH_PER_TICK` | source-verified | pass |

## Full trace

- **Tool/action:** `manage_bees action:feed` (syrup); mowing/spray tools.
- **Handler:** deducts persisted syrup stores; feeding changes survival.
- **Night:** `updateColony` applies nectar/forage and dearth health debits.
- **Observation:** winter risk band in `ApiaryObservation`.

## Findings / now-fixed

- No current finding at this stage.

## Renewal (current source, 2026-11-30)

**Stage 3 — Ration and nutrition (honey bees, rerun3)** is **fully functional** against current source. Live symbols for this path include `bees.ts`, `apiary-quality.ts#driftExposureForPlacement/#extractionLabour/#honeyGrade`, `apiary-gates.ts#splitGate`, `certifications.ts#POLLINATOR_LOW_DRIFT_MIN_BUFFER_M`, `manage_bees`, `assertApiaryContracts`, `buildObservation`, `assertStateInvariants`. No finding remains open for this stage. Evidence is **source-verified** by direct reads; no runtime provider, dispatcher probe or full test suite was run, so no `runtime-probed` claim is made.
