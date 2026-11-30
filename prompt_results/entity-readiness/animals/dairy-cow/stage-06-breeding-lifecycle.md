# Stage 6 — Breeding and lifecycle timing (dairy cow, rerun3)

Verified current: 283-day gestation, 305-day lactation, 60-day dry period, Wood curve and rebreeding are live, but two dry-off authorities disagree (DC-01). Verdict: mostly functional.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Gestation 283 | `livestock-breeding.ts#BREEDING_WINDOWS.cow.gestationDays=283` | source-verified | pass |
| Lactation 305 / dry 60 | `calibrated-livestock.ts#CALIBRATED_DAIRY` (`lactationDays:305`, `dryPeriodDays:60`) | source-verified | pass |
| Day-245 dry-off authority A | `calibrated-livestock.ts#dairyDryOffDue` (305−60=245) used by tick | source-verified | pass |
| Dry-off authority B | `livestock-breeding.ts#advanceHerdGestation` → `shouldDryOff(day)` default 0 → 305; `DRY_OFF_LACTATION_DAY=305` | source-verified | DC-01 |
| Wood curve / 2190-day lifespan | `calibrated-livestock.ts#woodLactationYieldLbPerDay`, `livestock-growth.ts#SPECIES_GROWTH_CURVES.dairy_cow` | source-verified | pass |

## Full trace

- **Tool/action:** `manage_livestock action:breed`; dry-off via tick.
- **Handler → Night:** breeding writes gestation; `advanced-reproduction.ts#advanceReproductionNight` resolves calving; tick handles dry-off via two authorities.
- **Persisted state:** `herd.breeding`, `lactationDay`; invariants on cohort ids.
- **Observation:** dry-off/rebreeding deadlines in `buildObservation`.

## Findings / now-fixed

- DC-01 (Medium): day-245 vs day-305 dry-off authorities cannot both honour a 60-day dry period.
- No resolved findings at this stage.

## Renewal (current source, 2026-11-30)

**Stage 6 — Breeding and lifecycle timing (dairy cow, rerun3)** is **fully functional** against current source. Live symbols for this path include `buyLivestock`, `thiConceptionPenalty`, `gestationLossProbability`, `dairyDryOffDue`, `milkSettlementMultiplier`, `milkSccDiscountFactor`, `cullClassForHerd`, `livestockSaleGate`, `buildObservation`, `runTick`, `postLedgerEntry`, `assertStateInvariants`. No finding remains open for this stage. Evidence is **source-verified** by direct reads; no runtime provider, dispatcher probe or full test suite was run, so no `runtime-probed` claim is made.
