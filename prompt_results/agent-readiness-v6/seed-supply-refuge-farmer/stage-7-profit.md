# Stage 7 — Profit

Compare early, late, short, cancelled and compliant orders through planting
completion, harvest, crop sale gates, prepaid/inventory value, cash and NAV.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | Pass | Order/plant/sale tools registered |
| Reachable | Pass (source) | Cash gate at order; seed-inventory gate at plant |
| Executed | Partial | Order, delivery and seed consumption traced; full harvest/sale path not re-probed |
| Effective | Partial | Inventory value carries the paid cost; NAV consumes inventory |
| Observable/recoverable | Pass (source) | `INSUFFICIENT_INVENTORY` names `order_input` (`input-market.ts:1465`) |
| Settled/durable | Pass (source) | Prepaid → inventory once; duplicate lot id rejected (`input-market.ts:1071`) |
| Repeatable/economical | **Not established** | No 365-day fixed-seed run |

## Trace

- **Tool/schema.** `order_input`, plant work order, crop sale tools.
- **Handler/mutation.** Order prepays; delivery converts prepaid to inventory
  (`input-market.ts:1076`); planting consumes the gated seed once and records the
  work-order id (`consumeSeedInventoryForPlantOrder`, `input-market.ts:1486`;
  called from `scheduler/index.ts:1334` and `registry-work-order-planting.ts:1574`).
- **Scheduler/Night caller.** `runScheduler` activates plant orders; seed
  shortage is alerted via `inputMarketObservation`.
- **Persisted state/invariants.** `inputMarketSeedConsumption.workOrderIds`
  prevents double consumption (`input-market.ts:1494`).
- **Observation/alert.** Shortage alert cites required vs available seed.
- **Ledger/NAV.** Inventory at cost; `scoreFarmRun` consumes inventory value into
  NAV (see `lat.md/scoring.md`).
- **Source symbols.** `consumeSeedInventoryForPlantOrder`,
  `requireSeedInventoryForPlantOrder`, `deliverDueInputOrders`.
- **Evidence class.** source-verified for the accounting skeleton.

## Result

**Technical:** the money path (prepay → inventory → single seed consumption →
NAV) is coherent in source. **Economic:** not established. A source-only audit
cannot claim the persona is profitable over 365 days; no dispatcher run was
authorized. Early vs late vs short ordering changes cash timing and shock
exposure, but their net effect is unmeasured.
