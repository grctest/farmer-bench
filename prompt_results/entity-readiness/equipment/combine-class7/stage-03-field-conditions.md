# Stage 3 - Best and worst field conditions

Verdict: **Partially functional** (C7-02, C7-03).

## Claim under test

Wear is `min(5, hours x wearFactor x 0.1 x weatherMultiplier)` with cold wear 2 vs warm 0.5; mud >= 0.85
x2.5, frozen below 2 C x1.6, forced x1.5; grounding stops work; fuel debits 32 L/h from 500 L; rock
ingestion costs 25,000c and 2 downtime days.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Wear formula | `src/farmbench/engine/machinery.ts#applyMachineWear` (301-341) | source-verified |
| Weather multipliers | `#weatherWearMultiplier` (218-242); constants 198-214 | source-verified |
| Cold wear factor | `src/farmbench/engine/machinery-system.ts` 454-455 (`freezing ? COLD_WEAR_MULTIPLIER : 0.5`); `COLD_WEAR_MULTIPLIER` = 4 (`machinery.ts` 206) | source-verified |
| Grounding | `#machineGrounded` (758-761), `#GROUNDED_CONDITION` (689) | source-verified |
| 32 L/h / 500 L | catalog row; `machinery-system.ts#fuelRateLPerHour` (775-794); `#machineFuelBurnL` (1621-1652) | source-verified |
| Rock ingestion 25,000c + 2 days | `src/farmbench/engine/harvest.ts#ROCK_INGESTION_DAMAGE_CENTS` (501), `#ROCK_INGESTION_DOWNTIME_DAYS` (503), `#rockIngestionOutcome` (517-530); applied `crop-completion-harvest.ts` 858, 1423 | source-verified |

## Findings

### C7-02 (Low) - cold wear factor 4, not the brief's 2
`COLD_WEAR_MULTIPLIER` = 4 (`machinery.ts` 206) vs 0.5 warm. Fix: reconcile/document.
Positive regression: freezing pass matches the constant. Negative regression: warm wear stays 0.5.

### C7-03 (Medium) - no 6-exposure/year cap on cold soak
`machinery-system.ts#applyMachineColdExposure` (2606-2700) only discounts later exposures; the
brief's cap is not enforced. Fix: cap or document. Positive regression: the 7th exposure posts
nothing. Negative regression: the first six post up to 8% each.

## Notes

Full 500 L tank at 32 L/h is ~15.6 h. Rock damage is a real cash/downtime consequence gated by the persisted rock-trap seam.
