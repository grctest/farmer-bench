# Stage 2 — Housing and siting (best and worst)

**Verdict:** Partially functional (source-verified; no runtime probe).

## Evidence matrix

| Gate | Detail | Source symbol | Evidence |
|---|---|---|---|
| Housing cap exists | `HERD_HOUSING_CAPS.guardian_dog = 4`; brief's "no cap entry" premise is refuted | `engine/livestock-constants.ts#HERD_HOUSING_CAPS` | source-verified |
| Buy-side cap | `HERD_CAPACITY_CAPS.guardian_dog = 4`, `WORKING_DOG_LIMIT_EXCEEDED` | `registry-livestock-sales.ts#HERD_CAPACITY_CAPS` | source-verified |
| Purchase siting | `housing: 'confined'` (default) → `yardSiting: { secured: true, sheltered: true, water: starterWaterL>0 }`; `range` → `secured: false`, `sheltered: false` | `buyLivestock` | source-verified |
| Yard siting persisted | `HerdState.yardSiting?: { secured: boolean; sheltered: boolean; water: boolean }`; validated by `assertLivestock` | `state/herd-state.ts`; `state/invariants-livestock.ts#assertLivestock` | source-verified |
| Yard recovery | `repair_yard` (12,000¢, requires confined housing or housingId) rewrites all three siting flags; `water_yard` (400¢) tops reserve 40 L and sets water true | `species-husbandry.ts#performSpeciesChore` | source-verified |
| Deterrence gate | `guardianWalkReduction` returns 0 if `secured` or `sheltered` false, or if water is false / stale (2-day water-care window) | `species-husbandry.ts#guardianWalkReduction` | source-verified |
| Welfare read | `herdWelfare` deducts care points for unsecured/unshaded/waterless yard and pushes `inadequate guard yard` | `livestock-welfare.ts#herdWelfare` | source-verified, committed-artifact |
| Observation/alert | `speciesChoreAlerts` emits `species:<id>:yard_siting` listing missing secured yard / shade-shelter / water / assignment with enabling tool | `species-husbandry.ts#speciesChoreAlerts` | source-verified, committed-artifact |
| Thermal read | **Not** wired: thermal tick uses `herd.shelterKind`, never `yardSiting.sheltered` | `livestock-tick.ts` (~lines 244–272) | source-verified |
| Invariant | `assertPredationState` bounds `guardianHerdIds` (≤4, unique, non-empty strings) and rejects walk stamps on `head: 0` | `state/invariants-livestock.ts#assertPredationState` | source-verified |

## Trace

Purchase (`buy_livestock`) → `yardSiting` is written from the purchase contract
(never a caller flag). Deterrence reads `guardianWalkReduction`: unsecured or
unshaded yard → 0; water flag true but no water-care stamp in the last 2 days →
0. `herdWelfare` reads the same flags and reports `inadequate guard yard`.
`repair_yard` / `water_yard` persist new flags through `performSpeciesChore`, so
the next `predationRisk` / `guardianWalkReduction` read sees them.

The "worst siting" (unsecured, no shelter, no water) fails closed: both deterrence
(0) and welfare (penalty) degrade, and `speciesChoreAlerts` names the enabling
chores.

## Gaps

- **GD-05 (Medium):** `yardSiting.sheltered` does not reach the heat/cold tick
  (`shelterKind` is never set by buy or `repair_yard`), so the "shade/shelter"
  intervention has no thermal effect.
- `HERD_HOUSING_CAPS` is not asserted by `assertHousingInvariants`; the cap is
  enforced only on the buy path (head could only be inflated by hand-edited state).
