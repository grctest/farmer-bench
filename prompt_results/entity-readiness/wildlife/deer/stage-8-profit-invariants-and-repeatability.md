# Stage 8 - Profit, invariants and repeatability

Verdict: **Not established** for economics; **technically supported** for invariants and repeatability (source-verified). No fixed-seed run was performed.

## Evidence matrix

| Gate | Requirement | Source reality | Evidence |
|---|---|---|---|
| Invariants | Caps and record validity | `controls <= 4`, `observations <= 12`, valid ids, bounded year/day | `src/farmbench/engine/state/invariants-extra.ts` (549-577) |
| Tick durability | Invariants each tick | `runTick` -> `assertStateInvariants` | `src/farmbench/engine/tick.ts` (117); `state/invariants.ts` (121) |
| Ledger | Controls and scouting post once | `postLedgerEntry` per action with cash re-read | `wildlife.ts` (747-765); `registry/wildlife.ts` (79-95) |
| Seasonal persistence | Pressure repeats next year | Seeded by `yearIndex` phase coordinate | `wildlife.ts` (208-213) |
| Controls persist | Dated records survive the year | `installedYearIndex`/`installedDay`, efficacy bounded by persistence | `wildlife.ts` (274-296, 731-736) |
| Fixed-seed 365-day run | **Not performed** | - | - |

## Economics (source-derived arithmetic, not a profitability claim)

- Deer fence: 5,200c/acre for 78% suppression for a year, no habituation.
- Repellent: 900c/acre for 38% for 30 days with 0.009/day habituation (efficacy reaches ~0 after ~42 days, so it expires before its 30-day persistence claim in practice; at day 30 efficacy is `0.38 - 0.27 = 0.11`).
- Deer damage share is at most `0.045 x pressure` (4.5% at full pressure) against a fixed 100,000c/acre crop value = up to 4,500c/acre loss. A fence at 5,200c/acre therefore cannot pay from deer alone even at full pressure (`0.78 x 4,500 = 3,510 < 5,200`); the repellent can (`0.38 x 4,500 = 1,710 > 900`).
- The payback gate does not see this because `economicThresholdForSpecies` caps max loss at `MAX_WILDLIFE_DAMAGE_SHARE = 0.18` rather than deer's own 0.045 band, so it prices the fence against a multi-species loss that one species cannot produce.
- These bounds ignore seasonality, crop price, actual pressure and the damage cliff, so they neither establish nor refute profitability.

## Trace

Controls are ledger-charged records with no NAV asset; damage is a yield multiplier. Invariants bound the records and the seeded pressure repeats each year. The 365-day economics and terminal state remain unproven because no run was performed. The arithmetic above also shows a calibration inconsistency between the per-species damage band and the shared cap used in the threshold (DR-04).

## Findings

DR-01, DR-02, DR-03, DR-04 and DR-05 are the open items. No state-corruption or money-minting path was found in the control records.

### DR-04 - Control payback multiplies daily damage by exposure days (High)

- Severity: High (materially misleading economics). Evidence class: source-verified.
- Where: `src/farmbench/engine/wildlife.ts#wildlifeExposureDaysForSpecies` (311-319), `#economicThresholdForSpecies` (322-343), `#wildlifeTreatmentDecision` (345-409) vs `#wildlifeFieldFactor` (506-533).
- Why: the decision path computes `maxLossPct = pressure x damagePerAnimalDay x exposureDays` (deer: x120, capped at 0.18), but the damage path that actually settles quality applies `pressure x damagePerAnimalDay` per day into a GDD-weighted average (`wildlife.ts` 526, `phenology.ts#addQualitySample` 648-659). For deer the true maximum share is 0.045, not 0.18, so the fence threshold is 0.370 instead of >1 (never from deer alone) and the repellent threshold is 0.132 instead of ~0.526. The gate therefore recommends purchases that cannot repay: at the fence threshold the real preventable loss is about `100000 x 0.37 x 0.045 x 0.78 = 1,299c/acre` against a 5,200c/acre cost.
- Fix: price the threshold from the same per-day damage the settlement uses (drop the exposure-days multiplication, or make the damage path accumulate over the same window), and use the field's crop value rather than a constant when it is available.
- Positive regression: deer pressure at the fence threshold -> `netBenefitCentsPerAcre` as computed by the decision equals the quality loss the settlement would actually avoid, and the fence is only recommended when that exceeds its cost.
- Negative regression: pressure below the biological threshold -> no recommendation and no damage; the two paths agree on the preventable loss at every pressure.

## Regression scenarios

- Positive: two seasons with a fence -> the record persists, efficacy decays only by habituation (0 for the fence), pressure repeats seasonally.
- Negative: a 5th control or a 13th observation throws in the invariant.
