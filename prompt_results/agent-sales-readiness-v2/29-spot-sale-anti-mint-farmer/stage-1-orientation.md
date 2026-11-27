# Stage 1 — Orientation

**Status: works, with a stale secondary quote.**

`buildObservation` (`src/farmbench/engine/observe.ts:2280`) publishes the sales slice built at `src/farmbench/engine/observe-views.ts:614-682`. For every held lot with `quantity > 0` it exposes `lotId`, `cropId`, `quantity`, `unit`, `grade`, `moisturePct`, `mycotoxinRiskIndex`, `crackedGrainPct`, `binMixingDockagePct`, `dockagePct` and `inspectionRecommended` (`observe-views.ts:651-677`), plus `enablingTool:'sell_spot'` at `:679`. The agent can therefore list saleable lots and read grade before any tool call.

The authoritative pre-sale price is present: `spotQuoteForLot` (`engine/markets.ts:721-791`) is called at `observe-views.ts:648`, and its `priceCentsPerUnit`/`source` are surfaced as `spotQuoteCentsPerUnit`/`spotQuoteSource` at `:671-672`.

**Finding (low, source-verified):** a second field `netQuoteCentsPerUnit` is computed at `observe-views.ts:624-629` as `basePrice × (1 - canonicalGradeDiscountRate) × elevatorStanding.priceMultiplier`. It ignores the lot's booked value, quality index and delivery-miss penalty that `settledLotPriceCents` (`engine/market-sale-paths.ts:205-290`) applies, so it can disagree with `spotQuoteCentsPerUnit` and with settled cash. An agent reconciling against the wrong field will report a false variance. Fix: either delete `netQuoteCentsPerUnit` or mark it explicitly `advisoryPreview` and point reconciliation at `spotQuoteCentsPerUnit`.

Live-caller chain: `buildObservation` (`observe.ts:2280`) → sales slice (`observe-views.ts:619`) → `spotQuoteForLot` (`:648`) → `settledLotPriceCents` (`markets.ts:763`). No runtime probe was run; this is source-verified only.
