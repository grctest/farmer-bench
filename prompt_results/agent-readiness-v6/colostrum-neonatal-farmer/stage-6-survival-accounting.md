# Stage 6: Survival accounting — colostrum-neonatal-farmer

## Stage verdict

Partially functional (source-verified).

## Scope

Births, colostrum coverage, neonatal mortality, head/value changes, movement records and sale eligibility through weaning.

## Evidence chain

| Layer | Current source | Evidence label |
|---|---|---|
| Birth records | `recordHerdBirth` stamps dated newborns and reserve litres | source-verified |
| Coverage | `colostrumStatus` derives coverage from fed/newborns with year reset | source-verified |
| Mortality | `colostrumMortalityInputs` reaches Night sufficiency/mortality | source-verified |
| Head/value | `advanceHerdForTick` and `livestockNavValueCents` settle surviving head | source-verified |
| Movement | `appendHerdMovement` records dated losses/births | source-verified |
| Weaned accounting | `daysSinceBirth`, `weanedHead`, `weanedHeadPremiumCents` and `weanedHerdNavCents` price weaned animals | source-verified |
| Sale gates | `livestockSaleGate` and `matchingWithdrawalActive` block treated products/outlets | source-verified |
| Ledger / NAV | `scoreFarmRun`/`computeNav` value surviving productive head | source-verified |

## Positive path

A timely-fed newborn survives to `weanedHead`, enters a priced sale lot and is valued once in NAV.

## Negative / guard path

A missed colostrum window or copper withdrawal blocks the corresponding sale outlet. Prior CN-E (no weaned accounting) is **closed** in current source.

## Exact source citations

- src/farmbench/engine/livestock-nutrition.ts#recordHerdBirth#colostrumStatus#colostrumMortalityInputs
- src/farmbench/engine/livestock-tick.ts#advanceHerdForTick
- src/farmbench/engine/state/herd-state.ts#daysSinceBirth
- src/farmbench/tools/livestock/registry-livestock-sales.ts#weanedHeadPremiumCents#weanedHerdNavCents
- src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate

## Evidence labels

**source-verified** for all rows; prior CN-E lead **historical**. No **runtime-probed** claim.

## Stage-specific findings

None open at this stage.
