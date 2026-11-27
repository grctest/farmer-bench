# Stage 4 — Discounts

**Question:** are weight/quality discounts driven by heat or rain delay, and do they reach cash?

**Source-verified mechanics:**
- `src/farmbench/engine/livestock-health.ts:353-355` — `penaltyPct` is 15 for `WELFARE_REFUSAL`, else `10 + round(weatherSeverity×10)`, so a forced 28 mm rain or 35 °C day applies a 20% cut; a moderate 8–28 mm day applies 10–20% by severity.
- `src/farmbench/engine/livestock.ts:647-650` — the cut is applied once, to the scheduled item's `amountCents`, before settlement.
- `src/farmbench/engine/market-system.ts:884-895` — `settleProcessingItems` posts exactly that reduced `amountCents` to `cash`/`receivables`; no caller can override it.
- Sale-side quality pricing is separate and state-derived: `sellLivestockProduct` ignores caller `grade`, `netPriceMultiplier`, `tankTempC` etc. (`registry-livestock-sales.ts:365-385`) and uses catalog/component authority (`:975-990`). Weight grading for processing uses `PROCESSOR_WELFARE_MINIMUM` and herd health at `livestock.ts:623-634`.

**Assessment:** Weather-driven discounts are real and land in cash at settlement. They are applied to the *scheduled receivable*, not to a sale-time caller argument, so they cannot be negotiated away. A heat/rain "quality discount" in the strict weight-grade sense is not separately modeled — the mechanism is a payment penalty plus rescheduling.

**Fix (LOW):** document in `lat.md/marketing-channels.md` that weather sale loss is a pickup penalty on the receivable rather than a grade haircut, so agents do not look for a grade field that does not exist.
