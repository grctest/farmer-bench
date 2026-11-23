# Stage 6 — Processor acceptance

Processor acceptance is a real gate, not a notice. Its one production caller rejects a delivery outright (no sale, no receivable) and, on acceptance, applies a weight/welfare price multiplier to a receivable that later settles into cash. The caveat for an AI agent is that the weight thresholds used by the gate are caller-supplied with permissive defaults, and two separate processing tools price the same species differently with no grade input.

## What works

- `processorDeliveryAcceptance(input)` (`src/farmbench/engine/livestock-processing.ts:313-380`) checks quarantine, withdrawal, welfare floor, under/overweight and stale slot, returning `accepted`, `priceMultiplier`, `reasons`, `nextSlotDay`. Its live production caller is `manageLivestockDepth` action `processor_delivery` (`src/farmbench/tools/livestock/registry-livestock-depth.ts:452-461`; import at `:26`). [[lat.md/livestock-systems]]
- Rejection is a hard stop: the handler returns `DELIVERY_REJECTED` with the acceptance reasons and performs no inventory or ledger mutation (`registry-livestock-depth.ts:462-468`). That is a real loss of sale revenue, not a log line.
- Acceptance docks the payout: `amountCents = round(baseCentsPerHead × headCount × acceptance.priceMultiplier)` (`:497-500`), where `priceMultiplier` derives from a capped 20% weight penalty and a bounded ±welfare band (`livestock-processing.ts:354-373`). The amount is posted as `receivables` debit / `livestock_sales` credit (`:524-540`) and scheduled for collection (`:541-551`).
- The receivable actually becomes cash: `settleDueProcessing` / `settleProcessingItems` in `src/farmbench/engine/market-system.ts:637-702` post `cash` debit / `receivables` credit and resync `finance.cashCents` when the due day arrives. The `send_to_processing` path also books a receivable plus `livestock_sales` (`src/farmbench/tools/registry/markets.ts:1544-1572`) collected by the same system. [[lat.md/finance#Night settlement]]
- Buyer standing and reputation do move: `sellLivestockProduct` calls `recordSaleReputation(..., 'processor', revenueCents)` (`registry-livestock-sales.ts:672-685`) and a failed residue test lowers `livestock_buyer` standing by 10 with a fine posted to `fines`/`cash` (`:282-347`). [[lat.md/marketing-channels]]

## What is broken or missing for an AI agent

- **Acceptance bands are caller-controlled.** The handler passes `minWeightKg: numberArg(input,'minWeightKg', 0)` and `maxWeightKg: numberArg(input,'maxWeightKg', 10_000)` into the gate (`registry-livestock-depth.ts:455-456`). An agent can avoid the under/overweight penalty — and pass animals that should be rejected — simply by omitting or widening the bounds; the welfare premium still comes from state (`livestock-processing.ts:367-371`), but the weight dockage is not engine-owned. [[lat.md/validity]]
- **Two divergent processing paths.** `send_to_processing` (markets domain) uses sale-gate + slot + weight × dressing share × catalog price × welfare × caller `transport` multiplier (`registry/markets.ts:1361-1598`), whereas `manageLivestockDepth` uses `processorDeliveryAcceptance` and `auctionBookValueCentsPerHead` (`registry-livestock-depth.ts:452-584`). The same feedlot animal can realize a different receivable through each tool, and neither path consumes a carcass grade (`gradeMultiplier` is absent from both).
- **Caller can buy a 2% payout bump.** `transport`/`transportCondition` is read from the tool args with `careful → 1.02`, `poor → 0.9` (`registry/markets.ts:1499-1523`). Unlike prices, this payout lever is not state-derived, so an agent can select the premium unconditionally.
- **No pre-delivery acceptance preview.** `get_processor_delivery_status` reports only queue/slot capacity (`src/farmbench/tools/registry/markets.ts:1646`), not the weight/welfare reason set the gate will apply; the agent cannot plan around a rejection.

## How to fix

- Derive `minWeightKg`/`maxWeightKg` from the species/catalog weight band in `manageLivestockDepth` (`registry-livestock-depth.ts:452-461`); accept caller overrides only as narrower bounds, and publish the chosen band in the result data and observation.
- Unify `send_to_processing` and processor delivery onto one settlement function that applies the same acceptance result and a state-derived carcass grade multiplier; remove the caller `transport` multiplier or charge it against a real transport work order/state.
- Add a `get_processor_delivery_quote` read tool returning the acceptance reasons, price multiplier and expected receivable before the sale, with `enablingTool: 'send_to_processing'`.
- Add fixed-seed regression tests for (a) rejection producing zero receivable and (b) an underweight animal producing a lower receivable than an in-band animal.

## Evidence

Source-verified: `livestock-processing.ts:313-380`; caller `registry-livestock-depth.ts:26,452-468,497-540,541-584`; `market-system.ts:637-702`; `registry/markets.ts:1361-1598,1646`; `registry-livestock-sales.ts:282-347,672-685`. [[lat.md/finance#Ledger]] [[lat.md/validity#Exploits, metamorphic, and counterfactual]]. The fixed-seed dispatcher probe exited 1 before any delivery; see folder README.
