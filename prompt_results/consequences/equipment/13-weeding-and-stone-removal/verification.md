# Verification

## Run identity

Seed 1 (repeats 2, 3); ruleset `standard`; standard diversified farm; observability
`full`; livestock detail `herd`; perturbation `baseline`; difficulty `standard`;
stance `pragmatist`; 365 days (730 for multi-season seedbank).
**Runtime not re-probed.**

## Source-derived checks

| Check | Result | Evidence |
|---|---|---|
| Three catalog ids exist with the audited kinds/capabilities | pass | `equipment.json` stone_picker/mechanical_weeder/row_hoe rows |
| Opening field has seeded stone load | pass | `scenario.ts:713` |
| Acquired field has seeded stone load | pass | `land-auctions.ts:73` |
| Stone pick removes one class, tramples young stand | pass | `crop-operations.ts:2030-2088` |
| Stone pick prices wet/frozen compaction + notice | pass | `:2041-2088` |
| Weed pass prices tool decision, timing injury, resistance | pass | `:1661-1800` |
| Weed pass calibration stamp | **fail** | F3 |
| Zoned weed applies decision/injury/resistance | **fail** | F2 |
| Zoned stone pick tramples young stand | **fail** | F2 |
| Zoned mulch applies compaction | **fail** | F2 |
| Species-level seed return reaches state | **fail** | F1 |
| Seedbank persists and is bounded 0..1 | pass | `soil.ts#advanceWeedSeedbank`; `invariants.ts#assertFieldChemicalState` |
| Resistance carries across fields via shared machine | pass | `application-constraints.ts#crossFieldResistanceUplift` |
| Harvest stone dockage and repair from stone load | pass | `crop-completion-harvest.ts:268-322` |

## Authorized probes

None.

## Replay and year-boundary assertions

Source persistence and idempotency are asserted. Not executed: a 730-day
seedbank cycle, a zoned weed replay, or a shared-equipment resistance replay.
Recommended before ranking.

## Non-re-probed statements

All runtime behavior is **not re-probed**. No tests, lint, typecheck,
`lat check`, full checks or providers were run.

## Queries used

`stone_picker|mechanical_weeder|row_hoe`, `stoneLoad`,
`initialStoneLoadForTexture`, `weedSeedbank|advanceWeedSeedbank|projectWeedSeedbank`,
`weedSeedBankEntryAfterControl|weedSeedReturnShare|BLOCKING_WEED_SPECIES`,
`weedToolDecision|weedPassTimingOutcome|resistanceStampAfterPass|crossFieldResistanceUplift`,
`applyProportionalFieldEffect|zoneFactor`, `calibrationKindsForMachine|cultivator_depth`,
`WEED_PASS_INJURY|hoeInjuryRisk`.
