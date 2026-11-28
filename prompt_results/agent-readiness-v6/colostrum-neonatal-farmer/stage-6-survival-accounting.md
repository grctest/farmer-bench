# Stage 6: Survival accounting — colostrum-and-neonatal farmer

## Stage verdict

Fully functional (source-verified); prior CN-F closed.

## Scope

Births, colostrum coverage, neonatal mortality, head/value changes, movement records and sale eligibility through weaning.

## Evidence matrix

| Gate | Current source | Evidence |
|---|---|---|
| Exposed | Herd status and observation publish head/value/withdrawal | source-verified |
| Reachable | Livestock domain | source-verified |
| Executed | `advanceHerdForTick`/`herdSufficiency` run at Night | source-verified |
| Effective | `recordHerdBirth`/`colostrumMortalityInputs` and weaned-head accounting feed survival and NAV | source-verified |
| Observable | Sale eligibility and withdrawal published | source-verified |
| Settled | `postLedgerEntry`, `scoreFarmRun`, invariants live | source-verified |
| Repeatable | Unique treatment/birth records; second birth cycle bounded | source-verified |

## Positive path

Timely colostrum coverage reduces neonatal mortality, leaving more weaned heads valued in NAV and eligible for sale.

## Negative / guard path

Missed windows increase mortality; treated/copper-outcome products stay blocked at the sale gate.

## Exact source citations

- src/farmbench/engine/livestock-nutrition.ts#recordHerdBirth#colostrumMortalityInputs
- src/farmbench/engine/livestock-tick.ts#advanceHerdForTick; src/farmbench/engine/livestock-tick-helpers.ts#herdSufficiency
- src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate; src/farmbench/engine/state/invariants-livestock.ts#assertLivestock

## Evidence labels

**source-verified** throughout; no **runtime-probed** claim.
