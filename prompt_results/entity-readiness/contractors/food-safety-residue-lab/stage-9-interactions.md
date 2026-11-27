# Stage 9 — Interaction with fields, herds, machines and staff

**Stage verdict: Fully functional (within scope).** Residue testing touches herd treatments, milk/meat/honey lots and sale channels; it has no hidden dependency on labour or machine capacity. Treating an animal updates the withdrawal clock, and every livestock sale outlet funnels through one authoritative gate.

## Evidence matrix

| Claim | Evidence class | Source | Result |
|---|---|---|---|
| Residue testing touches herd treatment, lots, sale channels | source-verified | `matchingWithdrawalActive` reads `state.livestock` (`food-safety.ts:70-90`); `residueTestAcrossLots` reads `state.inventory` (`:220-269`); sale tools in markets groups | PASS |
| No hidden labour/machine dependency for a test | source-verified | no lab work order, no `capacityResourcesForState` use in residue path; `sell_product` has no operator/machine arg | PASS |
| Treating an animal updates the withdrawal clock | source-verified | `recordTreatment` (`livestock-health.ts:37-62`), `applyTreatment` (`livestock-husbandry.ts:859-1023`), tool `manage_livestock action:treat` (`registry-livestock-husbandry.ts:971-1090`) | PASS |
| Every sale outlet sees the same residue/lineage status | source-verified (with FSL-02/07 caveats) | `livestock-sale-gate.ts` single gate; `honeyTradeBlocked`, `neighbourSaleBlock`, `finishedGoodSaleBlock` called from all outlets | PASS (module wiring) |
| No cross-enterprise divergence across tick | source-verified | `runTick` canonical order (`tick.ts:26-43`), `assertSameSystemSet` (`:113-127`) | PASS |

## Full trace

- **Public tool/action + exact schema.** `manage_livestock action:treat`, `run_herd_diagnostic`, `manage_bees action:treat`, `sell_product`, `sell_spot`, `sell_direct`, `sell_to_neighbour`, `send_to_processing`, `sell_bulk_lot`. Schemas generated; `withdrawalTicks` key present (`input-schema-fallbacks.ts:328`), `product`/`herdId`/`lotId` present.
- **Registration / availability predicate.** Livestock entries at `registry.ts:179`, apiary at `:183`, markets at `:149`, community at `:182`; `manage_livestock` requires livestock domain via `available`/`prerequisite` (tool def).
- **Handler.** `manageLivestock` (`tools/livestock/registry-livestock.ts`) dispatches `treat`; `manageLivestockHusbandry` for treatment precision; sale handlers as stage 2.
- **Engine mutation.** Treatment writes `herd.treatments` (`livestock-health.ts:37-62`); apiary writes `honeyWithdrawalUntilTick`; sales move inventory/cash/ledger.
- **Scheduler/Night caller.** Livestock system runs each tick (`tick.ts:32`, `systems.ts`); no lab system. `runNightDomainPasses` advances owner-only night domains per `agent-readiness.md`; residue is not one of them.
- **Persisted state + invariants.** `HerdState.treatments`, `InventoryLotState` origins/lots, apiary withdrawal; invariants as earlier stages.
- **Observation/alert.** Withdrawal alerts (`observe-alerts.ts:1278-1281`), herd status readouts with `withdrawalTicksRemaining` (`registry/foundation.ts:282-321`), `get_food_safety_status`.
- **Ledger/NAV settlement.** Treatment/vet fees derive cash from ledger (`CHANGELOG.md:23`); sales settle cash; fine as stage 4.
- **Evidence class:** all **source-verified**; no runtime probe. Module-level wiring passes; FSL-02/FSL-07 remain gate-level defects.

## Findings

- None unique to this stage; cross-references FSL-02, FSL-07.
