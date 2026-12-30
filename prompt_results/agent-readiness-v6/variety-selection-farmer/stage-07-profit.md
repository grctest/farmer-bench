# 7. Profit

**Scope:** reconcile seed premium, deposit/refund, refusal or short fill, establishment,
class/stone/compaction effects, yield, grade and market settlement; repeat an order-to-harvest path
and cross a year boundary; separate technical support from economic viability.

**Evidence baseline:** `source-verified`; seed none; ruleset `realism_v1`; horizon 365 days; no
dispatcher probe.

## Evidence matrix

| Check | Exact symbol | Evidence class | Result |
|---|---|---|---|
| Seed premium priced from catalog/engine variety | `inputs.ts` 226–250 via `applyPremiumMultiplier`; `varietySeedCostCentsPerAcre` | source-verified | Pass |
| Variety-encoded SKU survives to inventory | `seedProductIdForVariety` → `scheduled.productId` → delivered lot `.productId` | source-verified | Pass |
| Deposit / restocking fee | `SEED_ORDER_DEPOSIT_PCT=0.1`; `seedOrderDepositCents`; cancel refunds `amount − 10%` | source-verified | Pass |
| Refusal / short fill is charged only for the fill | `placeInputOrder` `costCents` on `fulfillable`; `PARTIAL_FILL` | source-verified | Pass |
| Refusal leaves no ledger/inventory side effect | `placeInputOrder` refuses before ledger; `cancelInputOrder` refunds | source-verified | Pass |
| Establishment / planting fitness | `crop-completion.ts` planting date factor, carryover, seed quality, population | source-verified | Pass |
| Variety yield factor applied | `yieldPotential * (effectData.varietyYieldFactor ?? 1)` (1066) | source-verified | Pass |
| Soil class / compaction / stone / lime affect yield or quality | `soilClassYieldMultiplier` (yield), `soilGradingQualityFactor` (quality), `stoneDamageProbability` (harvest loss) | source-verified | Pass |
| Grade and payable price from persisted state | `spotQuoteForLot` / `settledLotPriceCents` / `elevator`/specialty settlement | source-verified | Pass |
| Specialty premium reaches cash only on conforming persisted evidence | `settle_specialty_contract` + `specialtyIdentityGates` | source-verified | Pass |
| Ledger posts once per event | `postLedgerEntry`; work-order/seed consumption idempotency | source-verified | Pass |
| NAV reconciliation includes growing crop / inventory / prepaid | `computeNav` (1141), `SCORING_POLICY_HASH` | source-verified | Pass |
| Second cycle / year boundary | day rollover handled by `deliverDueInputOrders`, `remainingSeasonGddForDay`, new-year variety availability (day-based) | source-verified | Pass (source-only) |
| Persona profitability in a fixed-seed 365-day run | not executed | — | Not verifiable |

## Complete trace

### Public tool surface

| Tool | Order / domain / phase | Schema | Handler | Availability |
|---|---|---|---|---|
| `plant_field` | 11 / field_work / `*` | closed; seed SKU/lot/variety | `createPlantingWorkOrder` | phase `*`, Night blocked |
| `harvest_field` | 18 / field_work / `*` | closed read/write schema | `registry-work-order-harvest.ts` | phase `*` |
| `sell_spot` / `settle_elevator` / `settle_specialty_contract` | markets / `*` or `M/A/E` | closed schemas | `markets.ts`, `markets-specialty.ts` | phase |
| `get_nav_breakdown` | 6.6 / observe / `*` | read schema | `observability.ts` | always |
| `order_input` / `cancel_input_order` | inputs / `M/A/E` | closed | `inputs.ts` | phase |

### Engine + observation

- Revenue side: `applyCropWorkOrderCompletion` creates a stand and harvest lot; harvest computes
  `harvestedYield` from persisted `cropStand` (variety + soil-class yield potential, variety stress
  weights, daily quality product). The sale paths use `spotQuoteForLot` to build the authoritative
  payable price; `settledLotPriceCents` is the floor of booked value and quote. Specialty
  settlement applies the programme premium only after the identity gates pass.
- Cost side: seed unit price × fulfilled quantity (premium/discount, standing multiplier, bulk
  discount, saved-seed share), establishment operations, and any stewardship fine (F-VS-04) post to
  `seed`, `cash`, `inventory`, `prepaid_expenses`, `marketing`, `losses`/`fines`.
- Cash/NAV: `postLedgerEntry` maintains double-entry balances; `computeNav` values inventory, growing
  crops (holding vs forced liquidation haircuts), prepaid, machinery, and structures.
- Year boundary: `deliverDueInputOrders` catches up missed morning deliveries with a revised-ETA
  notice; `remainingSeasonGddForDay` resets on the new year via `clock.day`; `varietyOrderAvailability`
  is day-based (no explicit year guard).

### Persisted state / invariants

- `WorkOrderState.effectData`, `field.cropStand`, harvested `InventoryLotState`, `ledger`,
  `finance.cashCents`, `scheduled`, `extendedSystems.inputMarketSeedConsumption`.
- `assertStateInvariants` normalises and validates on every dispatcher commit; `parsePersistedScore`
  reconciles `profitCents` to opening/terminal NAV.

### Observation / alert

- `buildObservation` reports field crop stand, work orders, alerts, deadlines, notable notices and
  postings, including `pendingInputs` and `varietyId`.
- `get_input_market` reports pending in-transit cash and seed shortages (enabling `order_input`).
- `get_nav_breakdown` exposes the NAV buckets for reconciliation.

## Technical support vs economic viability

- **Technical support (source-verified):** the variety path is wired end-to-end — seed order →
  variety-encoded inventory → variety-aware planting → persisted `cropStand.varietyId`/yield factor →
  harvest grade/yield → sale settlement. But two provider-surface inputs are rejected
  (F-VS-01, F-VS-02) and a caller-attested refuge path exists (F-VS-03), so a fully compliant
  variant of the persona is not proven at the public boundary.
- **Economic viability (not verified):** no fixed-seed run was executed. Source arithmetic shows
  `yieldPotential` scales by `soilClassYieldMultiplier × varietyYieldFactor × seedQuality ×
  populationFactor × plantingFitness`, and `soilGradingQualityFactor` (compaction/stone/lime) scales
  the quality basis. Whether a variety-fit farm is profitable under seed 1 is **not claimed**.
  Generic reference profitability (if any) does not establish this persona.

## Stage verdict

**Mechanics source-verified; persona economics not re-probed.** The order-to-harvest money chain is
real and state-authoritative, but the public-boundary defects above prevent a claim that the full
365-day persona loop is proven. No runtime probe was performed.
