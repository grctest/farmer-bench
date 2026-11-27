# Stage 6 — Execution (price-forecast marketer farmer)

**Stage verdict: Partially functional.** All sale outlets are reachable; engine-authoritative quotes, delivery bookings, receivables and once-only settlement are present. Caller price keys are ignored on the elevator path.

**Recorded context (not probed):** seed example `1`, ruleset `standard`, horizon 365 days.

## Evidence matrix

| Public tool/action | Exact schema / aliases | Registration & availability | Handler → engine mutation | Night / settlement | Observation / recovery | Evidence class & source |
|---|---|---|---|---|---|---|
| `sell_spot` | lot id, quantity, optional `signalRef`; price keys ignored | `marketsToolEntries` `src/farmbench/tools/registry/markets.ts:216` + `markets-tool-sell-spot.ts` | `spotQuoteForLot` (`src/farmbench/engine/markets.ts:721`) and `settledLotPriceCents` (`src/farmbench/engine/market-sale-paths.ts:205`); advice tilt at :570 | cash/receivable posting, inventory removal | redirect codes for wrong products | source-verified |
| `sign_marketing_contract` | contract args | `marketsToolEntries` `src/farmbench/tools/registry/markets.ts:361` | state-valid pricingVariant, basis recorded | `settleDueForwardContracts` (`src/farmbench/engine/marketing-contracts.ts:754`) | due-window notices | source-verified |
| `schedule_delivery`, `haul_load`, `settle_elevator` | bu lots, same-day booking | `logisticsToolEntries` `src/farmbench/tools/registry/logistics.ts:892`, :1184 | `haul_load` requires same-day booking; `settle_elevator` echoes ignored price/basis/premium args | `applyDeliveryWindowMisses` (`src/farmbench/engine/market-system.ts:743`) posts standing/penalties | enablingTool `schedule_delivery` | source-verified |
| direct channels | product aliases | `market-channels.ts` | catalog-derived price, same grade gates | cash posting | gate-specific rejection codes | source-verified |

## Complete trace

The dispatcher normalizes aliases (`normalizeToolArgKeys`, `src/farmbench/tools/registry-types.ts:325`) and validates closed schemas before any handler runs. `sell_spot` derives its quote from persisted lot grade and the live market price; the only caller-supplied lever that survives is a *delivered* price advice signal, bounded to ±100 bps by `adviceSalePriceMultiplier`. Price keys are echoed as ignored on the elevator path, so a caller cannot inflate settlement. Delivery bookings are same-day and bushel-only; `applyDeliveryWindowMisses` is the live Night consequence. Forward contracts settle once through `settleDueForwardContracts` with state-derived pricing. Every outlet consumes `buyerStanding` (`src/farmbench/engine/buyer-standing.ts`), so buyer standing is shared.

## Findings raised in this stage

- No new execution defect. The stage remains Partial only because the *decision* to sell early/late is not driven by forecast accuracy (PFM-02).
