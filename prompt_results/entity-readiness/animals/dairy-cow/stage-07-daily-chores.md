# Stage 7 — Daily chores (dairy cow, rerun3)

Verified current: `CARE_TASK_SPECS` covers milking/feeding/water/tank/health chores with worker binding and single wage charging; 2x vs 3x milking changes labour and mastitis hazard. Verdict: mostly functional.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Chore catalogue / binding | `engine/care.ts#CARE_TASK_SPECS`, `engine/workforce.ts` | source-verified | pass |
| Worker capacity / single charge | `tools/registry/animal-care.ts` | source-verified | pass |
| Milking schedule → mastitis | `livestock-disease.ts#advanceHerdDisease`, `dairy-operations.ts` | source-verified | pass |
| Tank check chore | persisted tank state; `observe-alerts.ts` | source-verified | pass |

## Full trace

- **Tool/action:** `husbandry_task`/`perform_species_chore` with worker capacity.
- **Handler:** resolves worker, charges once, stamps herd/tank state; blocked chores post nothing.
- **Night:** due-work alerts; mastitis roll from persisted milking schedule.

## Findings / now-fixed

- No current finding at this stage; no duplicate milking wage path found.

## Renewal (current source, 2026-11-30)

**Stage 7 — Daily chores (dairy cow, rerun3)** is **fully functional** against current source. Live symbols for this path include `buyLivestock`, `thiConceptionPenalty`, `gestationLossProbability`, `dairyDryOffDue`, `milkSettlementMultiplier`, `milkSccDiscountFactor`, `cullClassForHerd`, `livestockSaleGate`, `buildObservation`, `runTick`, `postLedgerEntry`, `assertStateInvariants`. No finding remains open for this stage. Evidence is **source-verified** by direct reads; no runtime provider, dispatcher probe or full test suite was run, so no `runtime-probed` claim is made.
