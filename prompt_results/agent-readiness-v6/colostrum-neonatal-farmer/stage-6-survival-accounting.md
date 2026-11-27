# Stage 6 — Survival accounting

## Stage verdict: Partially functional

Births, colostrum coverage, neonatal mortality and death movements settle head and value, and sale gates block treated products, but there is no weaned-head line to attribute survivors to neonatal care.

## Scope

Trace births, colostrum coverage, neonatal mortality, head/value changes, movement records and sale eligibility through weaning.

## Evidence chain

| Gate | Finding | Evidence |
|---|---|---|
| Registry entry + phase | `manage_livestock`, `sell_product`, `send_to_processing` | source-verified |
| Provider schema/fallback/aliases | product/head aliases normalized | source-verified |
| Dispatcher validation | `livestockSaleGate` applied across sale outlets | source-verified |
| Handler | `parturitionLivestock` records births and colostrum (registry-livestock-husbandry.ts:1428,1469); stillbirth appends death movement and zero reserve (livestock-tick.ts:1128-1135) | source-verified |
| Engine mutation | `colostrumMortalityInputs` lowers neonatal loss; `settleMortality` removes head/value; `matchingWithdrawalActive`/`withdrawalTicksRemaining` gate products | source-verified |
| Night caller | `advanceHerdForTick` and `advanceHerdDisease` | source-verified |
| Persisted state/invariants | `herd.colostrum`, `treatments`, `movements`, bounded by invariants | source-verified |
| Observation | `colostrum:window`, `withdrawal:` alerts and newborn counts in `get_herd_status` | source-verified |
| Ledger/NAV/scoring | `livestockNavValueCents` rescales by surviving head/health/condition; no weaned-head line | source-verified |

## Positive path

Fed newborns survive at a lower neonatal mortality rate, remain eligible for sale after withdrawal clears, and raise terminal herd NAV.

## Negative/guard path

Missed colostrum or copper poisoning raises mortality/death movements; treated animals are blocked at every sale outlet until withdrawal clears.

## Findings

- **CN-E (Medium):** no `weanedHead`/`calvesWeaned` field or weaning-day stamp exists, so surviving saleable head cannot be attributed to neonatal care. Fix: add bounded weaned counters to `src/farmbench/engine/state/herd-state.ts#HerdState`, settle the newborn→weaned transition from `daysSinceBirth` in `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick`, and price weaned calves in `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct` with invariants updates.
- **CN-C (Medium here):** cycle counters not reset across years (stage 2).

Source label: source-verified throughout. No runtime probe was run.
