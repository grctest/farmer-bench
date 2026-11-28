# Stage 1 — Orientation

Design intent: `events-markets#Markets and prices` and `marketing-channels#Elevator and freight` promise that an agent can list saleable lots, read grade and the live buyer bid before selling.

**Status: works, with a stale secondary quote. (source-verified)**

`buildObservation` (`src/farmbench/engine/observe.ts`) publishes the sales slice built at `src/farmbench/engine/observe-views.ts:615-681`. Every lot with `quantity > 0` exposes `lotId`, `cropId`, `quantity`, `unit`, `grade`, `moisturePct`, `mycotoxinRiskIndex`, `crackedGrainPct`, `binMixingDockagePct`, `dockagePct`, `inspectionRecommended` (`:651-677`) and `enablingTool:'sell_spot'` (`:680`). The authoritative pre-sale price is present: `spotQuoteForLot` (`engine/markets.ts:721-791`) is called at `observe-views.ts:649` and surfaced as `spotQuoteCentsPerUnit`/`spotQuoteSource` at `:672-673`. Live chain: `buildObservation` → sales slice (`:619`) → `spotQuoteForLot` (`:649`) → `settledLotPriceCents` (`engine/market-sale-paths.ts:205-290`).

**Gap (medium, source-verified):** a second field `netQuoteCentsPerUnit` is computed at `observe-views.ts:625-630` as `basePrice × (1 - canonicalGradeDiscountRate) × elevatorStanding.priceMultiplier`. It ignores lot booked value, quality index and delivery-miss penalties that `settledLotPriceCents` applies, so it can disagree with `spotQuoteCentsPerUnit` and settled cash. Fix: delete it or rename `advisoryNetQuoteCentsPerUnit` and document that only `spotQuoteCentsPerUnit` reconciles to cash.

No runtime probe was run.
