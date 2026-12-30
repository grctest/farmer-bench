# Stage 4 — Live damage path

## Scope

Verify `wildlifeFieldFactor` returns exactly 1 when the optional `WildlifeFieldState`
seam is absent; when present it applies seeded pressure × per-animal-day damage reduced
by active control efficacy, capped at `MAX_WILDLIFE_DAMAGE_SHARE = 0.18`, and feeds
`agronomy.ts#fieldPestQuality` as an optional trailing factor; and that the damage
reaches persisted yield/lot quality.

## Evidence

| Claim | Source symbol | Evidence class |
|---|---|---|
| Seam-absent returns exactly 1 | `src/farmbench/engine/wildlife.ts#wildlifeFieldFactor` lines 601–603 (`if (wildlife === undefined || daysPlanted < 0) return 1`) | source-verified |
| Per-species vulnerability + pressure + threshold | `wildlifeFieldFactor` lines 607–620 | source-verified |
| Control suppression by best single efficacy | `src/farmbench/engine/wildlife.ts#wildlifeDamageRemainingForSpecies` (line 501) | source-verified |
| Cap 0.18 and 3-dp factor | `wildlifeFieldFactor` lines 621–623 | source-verified |
| Passed as trailing factor to `fieldPestQuality` | `src/farmbench/engine/agronomy.ts` line 1700 (whole field) and line 2196 (zoned) | source-verified |
| `fieldPestQuality` multiplies quality | `src/farmbench/engine/agronomy.ts#fieldPestQuality` (line 970); `withWildlife` line 1011 | source-verified |
| Reaches settled yield | `agronomy.ts` telemetry `pestQuality` line 1988 → `withStandTelemetry` (`crop-zones.ts` line 1949) → `advanceCropDay` (`phenology.ts` line 781) → `dailyQualityProduct` (line 887) → `cumulativeQuality` (line 867) → `biologicalYield` (`crop-zones.ts` line 1290, `yield.ts` line 33) | source-verified |
| Zoned parity path | `agronomy.ts` lines 2157–2272 (`zonePest`, `zonePest * zoneBlight`) | source-verified |
| Strict policy requires a control | `wildlifeFieldFactor` lines 604–605, 616–617 | source-verified |

## Trace

- **Invocation point**: `createAgronomySystem` (`agronomy.ts` line 1205) runs every
  phase (M/A/E/N) via `runTick` (`tick.ts`), passes `wildlifeFieldFactor(field,
  context.completedClock, seed)` at line 1700, and the same inside the zoned grid loop
  at line 2196.
- **Engine mutation**: `fieldPestQuality` returns a 0..1 multiplier; `withStandTelemetry`
  stores `pestQuality` in `cropStand`; the Night tick folds tick mean into
  `qualityHistory`, `dailyQuality` and `cumulativeQuality`.
- **Persisted state**: `cropStand.cumulativeQuality`, `cropStand.qualityHistory`,
  `cropStand.biologicalYieldPerAcre` (recomputed on harvested stand) and the harvested
  lot's quantity/grade at `crop-completion-harvest.ts` / `crop-completion.ts`
  (`biologicalYield(stand.yieldPotentialPerAcre, stand.cumulativeQuality)`).
- **Scheduler / Night caller**: agronomy system in the canonical 16-system order
  (`tick.ts#CANONICAL_SYSTEM_ORDER`); Night carries the per-day quality record.
- **Observation/alert**: only the noisy `wildlifeObservation.pressure` is published as
  advisory (`settlementInput: false`); `fieldFactor` leaks hidden truth (RAB-01).
- **Ledger/NAV**: none directly — the loss shows up only through yield/lot value at
  harvest settlement (no separate damage expense).
- **Invariants**: `fieldPestQuality` throws for a wildlife factor outside [0,1]
  (line 999–1005); cap keeps the factor in [0.82, 1].

## Determinism and scope checks

- Absent seam preserves bit-identical standard runs (early return 1 before any draw).
- Rabbit contributes `pressure × 0.035` whenever the stand is planted and the day is
  in 0–90; when the stand crop is not in the rabbit host list, `wildlifePressure`
  returns 0 for rabbit.
- The 0.18 cap is **per tick**; because rabbit's per-day contribution is at most
  0.035 it never reaches that cap alone, while repeated daily factors compound in
  `qualityHistory`. This is the discrepancy behind RAB-03.

## Gate result

- **Effective** — Pass (source): damage reaches persisted quality and harvest yield,
  not just scouting.
- **Observable** — Partial: noisy pressure is honest, but the exact `fieldFactor` is
  published to the agent (RAB-01).

## Findings

- RAB-01 (High): `observe-alerts.ts` line 4678 publishes the exact
  `wildlifeFieldFactor` result as `fieldFactor`/`fieldDamageFactor`.
- RAB-03 (Medium): per-tick cap vs compounded season path mismatch.
