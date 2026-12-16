# Verification - weeding and stone removal

## Source-derived checks (performed)

- `equipment.json`: stone picker (75 hp, 2.4 m, 3 ac/h), mechanical weeder
  (75 hp, 6.1 m), row hoe (75 hp, 6.1 m); none opening.
- `application-constraints.ts`: `weedStageFromSeedbank`, `weedToolDecision`,
  `weedPassTimingOutcome`, `mechanicalSeedbankAfter`,
  `weedSeedBankEntryAfterControl`, `weedSeedBaseReturn`,
  `WEED_TOOL_ECONOMICS` (800/1,400/2,800 cents per acre), resistance stamps.
- `soil.ts`: `advanceWeedSeedbank`, `projectWeedSeedbank`.
- `soil-grading.ts`: `stoneBruiseDockagePct`, `stoneDamageProbability`,
  `stoneBruiseRiskPct`, `stoneQualityFactor`.
- `crop-operations.ts`: stone branch removes one class, adds compaction on
  wet/frozen ground, tramples young stands.
- `machinery-logistics.ts#calibrationKindsForMachine`: no entry for `weeder` or
  `stone_picker` (F-13-01).

## Positive/negative scenarios (source-derived)

- N: skip passes -> seedbank/stone consequences at harvest.
- N: pass on saturated ground -> compaction; P: dry window -> no compaction.
- N: bind non-weed implement -> capability refusal.
- N: attempt calibrate_equipment on weeder -> inapplicable (F-13-01).

## Replay / year-boundary assertions

- Seedbank/resistance/carryover bounded 0..1 by invariants and persist across day 365.

## Explicit non-re-probed statement

Runtime not re-probed; no probe authorized. No tests, lint, typecheck,
`lat check`, full checks or providers were run. Verdicts are source-verified.
