# Stage 6 - Premium settlement

Trace the welfare multiplier through `sell_product`, `process_livestock` lot creation,
`cull_livestock`, `manage_livestock sell`, auction, `send_to_processing` and processor delivery;
distinguish the multiplier from the processor welfare floor and check outlet parity.

## Evidence matrix

| Gate | Result | Evidence |
|------|--------|----------|
| Exposed | Pass | Outlets in `marketsToolEntries` (`src/farmbench/tools/registry/markets.ts`), `animalCareToolEntries`, `manageLivestock`. |
| Reachable | Pass | Each outlet has its own prerequisites; the live-head gate runs first. |
| Executed | Pass | `welfarePremiumMultiplier` applied at `registry-livestock.ts:2739`, `registry-livestock-sales.ts:954`, `markets.ts:1861`, `livestock-processing.ts:1014`, `:1138`, `registry-livestock-depth.ts:399`. |
| Effective | Partial | Premium applies everywhere, but `farmMeetsWelfareStandard` gates only certifications (`src/farmbench/engine/certifications.ts:395`) and processor/auction depth (`registry-livestock-depth.ts:581-592`, `:871`) - not the primary outlets. |
| Observable | Pass | Published multiplier surfaced in market quotes (`markets.ts:1861`). |
| Settled | Pass | Cash vs receivable timing per outlet; inventory/head removed at settlement. |
| Repeatable | Pass | Deterministic. |

## Trace

- Tool/schema: sale actions across markets/animal-care/livestock.
- Handler: `sellLivestockProduct` (`src/farmbench/tools/livestock/registry-livestock-sales.ts`),
  `processorDeliveryAcceptance`, `processorTransportSettlement`, `processorPickupFromSale`,
  `auctionSale` (`src/farmbench/engine/livestock-processing.ts`).
- Engine mutation: herd head/value, product inventory.
- Scheduler/Night caller: pickup outcome.
- Persisted state/invariants: movements/lots.
- Observation/alert: welfare rejection reasons at processor.
- Ledger/NAV: cash or receivable.
- Source symbols: `welfarePremiumMultiplier`
  `src/farmbench/engine/livestock-welfare.ts:77`,
  `farmMeetsWelfareStandard` `src/farmbench/engine/livestock-welfare.ts:286`,
  `livestockSaleGate` `src/farmbench/engine/livestock-sale-gate.ts`.
- Evidence class: source-verified.

## Findings

- **WP-50-A (Medium)** - the minimum standard is not a gate at the primary live-head/product outlets.
- **WP-50-D (Low)** - farm-level flag and per-herd premium use different aggregations.
