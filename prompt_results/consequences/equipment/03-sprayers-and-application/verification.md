# Verification

## Fixed evidence setup

Seed 1 (repeat 2, 3), standard, "standard diversified farm", full/herd, baseline,
standard, pragmatist, 365 days (730 carryover). **Not re-probed.**

## Source checks

- `src/farmbench/catalog/data/equipment.json`: `sprayer_pull_60ft` (75 hp, 18.3 m,
  7 ac/h, in fleet), `sprayer_self_propelled` (36.6 m, 14 ac/h, 12 L/h, 400 L,
  T3, 35-day lead) present.
- `src/farmbench/engine/sprayer-hygiene.ts:180-379`: registration, residue write,
  changeover refusal, per-machine/per-field contamination, residue refusal
  constants and override-key denylist.
- `src/farmbench/engine/calibration.ts`: sprayer interval 180 days, 15% overapply,
  5% fuel uplift.
- `src/farmbench/engine/machinery-system.ts`: sprayer waste posting and once-guard.
- `src/farmbench/engine/crop-operations.ts:1277` `applySprayWorkOrder`.
- `src/farmbench/engine/spatial-nutrients-spray-health.ts:17-25`: current label/REI/
  resistance imports.

## Queries (rg)

- `checkApplicationLabel|CROP_PROTECTION_LABELS|tankMixIncompatible|firstTankMixConflict|resistanceStampAfterPass|crossFieldResistanceUplift|RESISTANCE_ACCRUAL_PER_SAME_MODE_PASS|LABEL_VIOLATION_CODE|DRIFT_MIN_WIND_MPH|reiUntilTickFromHours|resistanceFactorAfterSpray`
- `applySprayWorkOrder|sprayCoverageEfficacy|applySprayDriftComplaints|reiEntryOutcome|sprayEfficacyForField|driftSetbackDistanceM|driftDepositionFactor|workWindowGate|assessWorkWindow|sprayLegalContextWithBuffer`
- `OFF_FARM_SPREAD_SCOPE`

## Evidence summary

| Claim | Class |
|---|---|
| Catalog rows | source-verified |
| Hygiene residue/contamination state | source-verified |
| Residue refusal + override denylist | source-verified |
| Opt-in bypass | source-verified |
| Resistance accrual helpers | not found (needs confirmation) |
| Drift economic reach | unverified |

## Explicit non-re-probed

No tests, lint, typecheck, `lat check`, full checks, providers or dispatcher probe.

## Enhancement pass

Re-verified against current `src/farmbench` (runtime not re-probed; recorded
identity seed 42 / standard / "standard diversified farm" / 365 days was not
executed):

- **FB-EQ03-01 confirmed** - `recordSprayResidue` no-ops for unregistered
  machines (`sprayer-hygiene.ts:229-250`); the spray order path documents the
  skip (`registry-work-orders.ts:1859-1873`).
- **FB-EQ03-02 invalidated** - `RESISTANCE_ACCRUAL_PER_SAME_MODE_PASS`,
  `resistanceStampAfterPass`, `crossFieldResistanceUplift` and
  `RESISTANCE_SAME_MODE_TRIP` all exist (`application-constraints.ts:1794-1880`)
  and are consumed at `crop-operations.ts:208,234`.
- **FB-EQ03-03 invalidated** - `checkApplicationLabel` (`:521`),
  `CROP_PROTECTION_LABELS` (`:696`), `reiUntilTickFromHours` (`:1390`) and
  `resistanceFactorAfterSpray` (`:1805`) remain in `application-constraints.ts`;
  the spatial module imports them from there (`spatial-nutrients-spray-health.ts:16-34`).

Could not re-verify: duplicate rinsate/fine posting idempotency, end-to-end
neighbour/water drift economics, and runtime at seeds 1/2/3.

Queries used: `resistanceStampAfterPass|crossFieldResistanceUplift|RESISTANCE_ACCRUAL_PER_SAME_MODE_PASS|RESISTANCE_SAME_MODE_TRIP|resistanceFactorAfterSpray`,
`recordSprayResidue|registerSprayer|sprayChangeoverRefusal|changeoverReason`,
`export function checkApplicationLabel|export const CROP_PROTECTION_LABELS|export function reiUntilTickFromHours`,
`applySprayWorkOrder`.

Evidence classes: all enhancement claims source-verified with file:line; runtime
stays not re-probed.
