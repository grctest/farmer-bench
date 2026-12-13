# Gate 2 — Immediate and stateful

The first effect of each trigger changes persisted grade, condition, hold, withdrawal, standing, contract, ticket or inventory state that a buyer gate reads. Evidence class: **source-verified**; runtime not re-probed.

## Trace tuples

### S-HOLD (quarantined lot)

| Tuple field | Value |
|---|---|
| Public tool / schema | `manage_livestock` `feedSafetyAction: hold`, `inventoryLotId` (handler key `lotId` alias) |
| Registration predicate | livestock domain tool group, herd-gated (`hasDomain(state,'livestock')`) |
| Handler | `src/farmbench/tools/livestock/registry-livestock-followups.ts` feed-safety branch |
| Engine mutation | `inventory[index] = { ...lot, quarantined: true, hazardAssay: feedSafetyAssay(lot) }` |
| Scheduler/Night caller | none (agent action) |
| Persisted state | `InventoryLotState.quarantined` |
| Observation / alert | `get_food_safety_status` (`w3-read-tools.ts`), `lotGradeHoldQuarantineBlock` |
| Recovery action | `manage_livestock` `feedSafetyAction: release` (same handler) |
| Buyer / disposal gate | `lotConsumptionBlock` → `lotGradeHoldQuarantineBlock` (food-safety.ts:553-570) |
| Ledger / NAV settlement | none at hold; the lot stays in inventory NAV |
| Exact symbol | `lotGradeHoldQuarantineBlock`, `src/farmbench/engine/food-safety.ts` |
| Evidence | source-verified |

The first effect is a persisted lot field, and `sell_spot` reads it through `lotConsumptionBlock` (markets-tool-sell-spot.ts:417-436). `settle_elevator` does **not** read it (finding F07-02), so the state is meaningful but not consumed at every outlet.

### S-WITHDRAW (treated herd)

| Tuple field | Value |
|---|---|
| Public tool / schema | `manage_livestock` `treat` (livestock tool group) |
| Handler | `recordTreatment` via the husbandry/follow-up layers |
| Engine mutation | treatment row with `startedTick`, `withdrawalTicks` |
| Scheduler/Night caller | `advanceHerdForTick` advances the clock, not the withdrawal |
| Persisted state | `HerdState.treatments[]` |
| Observation / alert | herd detail `withdrawal` via `herdWithdrawalClocks`; alerts with `manage_livestock action:treat` enabling tool |
| Recovery action | wait out `withdrawalTicksRemaining` |
| Buyer / disposal gate | `withdrawalTicksRemaining` → `saleGateForHerd` inside `livestockSaleGate`; `lotWithdrawalProbe`/`matchingWithdrawalActive` for product lots |
| Ledger / NAV | no immediate posting for the withdrawal itself |
| Exact symbol | `src/farmbench/engine/livestock-health.ts#withdrawalTicksRemaining`, `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` |
| Evidence | source-verified |

### S-MISS (missed delivery window)

| Tuple field | Value |
|---|---|
| Public tool / schema | `schedule_delivery`; the miss is applied at Night by `applyDeliveryWindowMisses` |
| Handler | `src/farmbench/engine/market-system.ts#applyDeliveryWindowMisses` |
| Engine mutation | `programsState.funds['delivery_miss:<buyer>']` increases; buyer standing drops |
| Persisted state | funds bushel key + `marketSalePaths.counterpartyStanding` |
| Observation / alert | deadline wall / contract delivery deadline (`namedDeadlines`) |
| Recovery action | deliver; a later successful sale clears the miss fund key (`settle_elevator` 2024-2026) |
| Buyer / disposal gate | `getBuyerStanding` reads the key and prices `DELIVERY_MISS_PENALTY_CENTS_PER_BU` (8 c/bu) |
| Ledger / NAV | penalty is taken out of the sale price, not a separate fine |
| Exact symbol | `src/farmbench/engine/buyer-standing.ts#getBuyerStanding`, `src/farmbench/engine/market-system.ts#DELIVERY_MISS_PENALTY_CENTS_PER_BU` |
| Evidence | source-verified |

### S-LIEN (pledged lot)

| Tuple field | Value |
|---|---|
| Public tool / schema | `pledge_collateral` (`collateralId`, optional `loanId`) |
| Handler | `src/farmbench/tools/registry/finance-credit.ts` order 21.8 |
| Engine mutation | `programsState.applications += 'collateral_pledge:<id>'`; funds `collateral_value:<id>` |
| Persisted state | applications marker survives snapshots |
| Observation / alert | borrower base / lien status readouts |
| Recovery action | `pay_off_lien` posts a payoff artifact, then `release_lien` adds the release marker |
| Buyer / disposal gate | `lienSaleGuard` / `lienSaleStatusForLot` in spot, elevator, direct, machinery, structures, leases, specialty, manure, perennial, contracts |
| Ledger / NAV | no posting at pledge; release posts the payoff |
| Exact symbol | `src/farmbench/engine/lender.ts#lienSaleGuard`, `#lienSaleStatusForLot` |
| Evidence | source-verified |

## Refusals that are stateful only in their absence of mutation

`assertLotSaleable` (severe moisture / bushel-only), `buyerStandingBlock` (suspension) and the withdrawal/quarantine branches of `livestockSaleGate` return before any ledger or inventory write. That is the correct fail-closed shape: the persisted state is unchanged, which the handlers prove by returning the original `state` object (logistics.ts:1486-1490, 1556-1565; markets-tool-sell-spot.ts:207-216, 327-336, 426-435).

## Verdict

Gate 2 passes for every sampled chain: each trigger's first effect is a persisted field (hold, quarantine, withdrawal, funds key, pledge marker, standing) that a named gate reads. Caveat: two outlets do not read the hold field (F07-02, F07-03).
