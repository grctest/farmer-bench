# Stage 09 — When to sell, and price by quality

## Evidence matrix

| Gate | Check | Evidence class | Source symbol | Result |
|---|---|---|---|---|
| Exposed | `send_to_processing` (domain `markets`, phase `M/A/E`, gated on livestock domain) is the carcass outlet | source-verified | `tools/registry/markets.ts:1880`; `LIVESTOCK_ONLY_TOOLS` | Pass |
| Exposed | `manage_livestock action=sell` (live/cull) and `action=processor_delivery` also reachable | source-verified | `registry-livestock.ts#sellLivestock`; `registry-livestock-depth.ts:513` | Pass |
| Executed | `livestockSaleGate` → `saleGateForHerd` gates all outlets on standstill, control zone, quarantine, withdrawal, clinical sickness, traceability, deadstock | source-verified | `livestock-sale-gate.ts#livestockSaleGate`; `livestock-cohorts.ts#saleGateForHerd` | Pass |
| Executed | `cullClassForHerd('feedlot')` returns `ready` only at weight share 0.7–1.4 and health ≥60; `send_to_processing` refuses `NOT_READY` | source-verified | `livestock-cohorts.ts#cullClassForHerd`; `markets.ts` | Pass (markets path) |
| Executed | `manage_livestock action=processor_delivery` lacks the feedlot `NOT_READY` gate | source-verified | `registry-livestock-depth.ts:513-...` | **Fail — FL-02** |
| Effective | Price is by graded carcass lb at 210¢/lb, not flat | source-verified | `livestockProductLotAmounts`; `GRADE_DISCOUNTS`; `gradeMultiplier` | Pass (carcass-lb outlets) |
| Effective | Higher grade visibly earns more at the same weight | source-verified | `gradeMultiplier` 1.0 / 0.98 / 0.90 / 0.72 | Pass |
| Effective | Active withdrawal reduces/blocks price: blocks at gate | source-verified | `withdrawalTicksRemaining`; `saleGateForHerd` | Pass |
| Effective | Every outlet applies the same settled truth (grade/weight ignored from caller) | source-verified | `ignoredArgs`; `ignoredCallerArgs` | Partial (basis mismatch FL-02) |
| Settled | Carcass sale books a receivable (scheduled `processing` item); Night settles cash once | source-verified | `processorPickupFromSale`; `markets.ts`; `finance-night` | Pass |
| Settled | Processing lot sale posts cash exactly once through ledger | source-verified | `sellLivestockProduct` once-keyed | Pass |
| Exposed | Selling too early forfeits weight: live outlets value current weight; processor returns NOT_READY | source-verified | `markets.ts`; `sellLivestock` pricing | Pass |
| Exposed | Holding too long triggers a 5% late-sale haircut | source-verified | `PROCESSOR_LATE_SALE_DISCOUNT_SHARE`; `applyLateSaleDiscountCents` | Pass |

## Trace

- `send_to_processing` (markets tool) → `validateToolArgs` → workspace context
  → herd selection (by species or `herdId`) → `livestockSaleGate` →
  feedlot `cullClassForHerd` readiness → slot plan
  (`processorDeliverySlots`, capacity) → `avgWeightKg` must exist
  (`VALIDATION_ERROR` otherwise) → `beefCarcassGradeForHerd` →
  `livestockProductLotAmounts` (carcass-lb, grade) → `processorDeliveryAcceptance`
  (welfare floor 50, weight bounds, capacity) → `removeHeadAndValue` +
  `processorPickupFromSale` receivable → `postLedgerEntry` once.
- `sellLivestock` (live/cull): state-derived `cullQuoteForHerd` (cull class,
  lateness, procedure/welfare multipliers); caller price/class cannot upgrade;
  open to immature animals at current weight.
- Settlement: Night `finance` consumes scheduled `processing` items, paying
  cash once; `processorTransportSettlement` applies transport mortality.

## Verdict

**Partially functional** — gating, graded pricing, readiness and settlement
work on the documented outlet, but the alternate `processor_delivery` outlet
uses a different weight basis and omits the feedlot readiness check (FL-02).
