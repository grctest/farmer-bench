# Stage 6 — Execution (price-forecast marketer farmer)

Stage verdict: **Fully functional by source.** Evidence: **source-verified**.

## Scope
`sell_spot`, `sign_marketing_contract`, `schedule_delivery`, `haul_load`, `settle_elevator`, direct channels: graded-lot quotes, caller-price rejection, delivery bookings/windows, receivables, collections, missed-window penalties, once-only settlement.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | Sale/delivery/contract actions registered once in markets/logistics/contracts registries. | source-verified |
| Reachable | Graded lots and delivery windows required; enabling tools on rejection. | source-verified |
| Executed | `spotQuoteForLot:721` → `settledLotPriceCents:205` is the authority at every outlet. | source-verified |
| Effective | Advice price effect bounded by `ADVICE_SALE_PRICE_CAP_BPS:68` (consumed `markets-tool-sell-spot.ts:570`); caller price cannot lift realization. | source-verified |
| Observable/recoverable | Market/status reads disclose quote, grade and buyer standing; non-destructive rejection. | source-verified |
| Settled/durable | Receivables/cash post once; `applyDeliveryWindowMisses:743`; `assertStateInvariants:115`. | source-verified |
| Repeatable/economical | Collection posts once; no runtime probe. | source-verified (not runtime-probed) |

## Complete trace
- **Tool/action/schema:** `sell_spot`, `sign_marketing_contract`, `schedule_delivery`, `haul_load`, `settle_elevator`, direct-channel sales.
- **Registration/availability:** `markets.ts#marketsToolEntries:223`, `logistics.ts`, contracts entries; `TOOL_REGISTRY:579`.
- **Handler:** market/logistics/contract sale handlers.
- **Engine mutation:** `markets.ts#spotQuoteForLot:721`, `#sellSpotLot:794`; `market-sale-paths.ts#settledLotPriceCents:205`; `market-system.ts#applyDeliveryWindowMisses:325,743`; `marketing-contracts.ts#settleDueForwardContracts:754`.
- **Scheduler/Night caller:** Night delivery-window and contract settlement.
- **Persisted state/invariants:** receivables/cash/inventory; `assertStateInvariants:115`.
- **Observation/alert:** `observe.ts:2702`.
- **Ledger/NAV:** `postLedgerEntry:141`; `scoreFarmRun:968`.
- **Exact symbols:** as listed; `market-advice.ts:68,438`; `markets-tool-sell-spot.ts:570`.

## Positive path
Sell a graded lot at the quoted price; assert one cash posting and inventory removal.

## Negative / guard path
Pass a caller price above the authoritative quote; assert rejection/override to rule price. Caller-price rejection is fixed and re-verified.

## Findings raised in this stage
None. PFM-02 concerns forecast accuracy, not execution integrity.

## Evidence caveat
Source-only at HEAD `b170effb`; runtime **not re-probed**. Persona params as in README.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional — no still-open finding in `findings-and-fixes.md` maps to this stage. Current relevant symbols: `src/farmbench/engine/info-sensors.ts#publishedSensorNoiseMultiplier`, `src/farmbench/engine/info-sensors.ts#duplicateActiveSensor`, `src/farmbench/engine/info-subscriptions.ts#pruneExpiredSubscriptions`, `src/farmbench/engine/market-system.ts#depositFuturesMargin`. Historical stage analysis above is retained; no runtime probe was run.
