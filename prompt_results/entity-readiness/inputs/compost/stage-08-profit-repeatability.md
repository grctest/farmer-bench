# Stage 08 — Profit, invariants and repeatability

**Stage verdict: technical support partially verified; economic result not
evidenced.** The state persists across a year boundary, `assertStateInvariants`
covers the amendment record, and the ledger posts once. No fixed-seed
365-day dispatcher run was executed, so neither terminal state nor profitability
is proven. Source arithmetic suggests a small, crop-and-weather-dependent return
against a 4,200¢/acre cost.

## Evidence matrix

| Gate | Result | Evidence class | Source |
|---|---|---|---|
| One application posts once (no double charge) | pass | source-verified | `applySoilAmendment` (`soil-amendments.ts:283-346`) single `postLedgerEntry`; same-day idempotent |
| Cash reconciles to ledger | pass | source-verified | `finance.cashCents = accountBalanceCents(ledger, 'cash')` (`:337-340`); `assertSummaryInvariants` |
| NAV includes the purchased lot and/or expensed cost | pass | source-verified | inventory lot at book value (`scoring.ts:852-853`); cost debited to `fertilizer` |
| Record and effect survive a year boundary | pass | source-verified + committed-artifact | `appliedYearIndex`/`durationDays`/`untilYearIndex`; `isActiveAmendment` absolute ordinal (`:200-210`); `tests/unit/engine/enh-input-market-honesty.test.ts:363-401` |
| `assertStateInvariants` validates amendments | pass | source-verified | `invariants.ts:151` → `assertCropAnimalCareState` → `invariants-extra.ts:566-580` |
| Second season repeat path | present, but the 6-record cap is never reclaimed | source-verified | append-only (`soil-amendments.ts:222-337`), no pruning (C-2) |
| Fixed-seed 365-day run reaches terminal state | **not verified** | none | runtime probe not authorized |
| Profitability / payback | **not evidenced** | source arithmetic only | see below |
| Economics reconciliation (cost vs yield/quality) | **not evidenced** | — | prompt caveat C-7 |

## Source-derived cost arithmetic

Per treated acre (catalog price, no index/discount):

- Application cost: `round(acres × 4,200)` cents → **4,200¢/acre** (+ 900¢/acre
  only when a third simultaneous same-id record is stacked).
- N credit: **18 kg/ha ≈ 16.1 lb N/ac** amortised over 365 days.
- Quality: `uptakeFactor = 1.04` multiplies the whole-field physical quality
  product (only while active and only in the whole-field path).
- Water: `waterFactor = 1 + 0.08 = 1.08` on the water-quality channel, capped at
  1 (so it only helps when the water channel is below 1).

This is an order-of-magnitude check only, not a profitability proof: 18 kg/ha
of N is a small share of a corn crop's ~200+ kg/ha demand, and a 4% quality
uplift on a stand that is otherwise healthy translates to at most a few percent
of gross revenue — comparable to the 4,200¢/acre cost. Whether the return is
positive depends on crop, yield potential, existing soil N and water stress, and
on whether the stand is whole-field or zoned (H-1). The prompt's caveat C-7
(economics not evidenced) remains open.

## End-to-end trace

- **Public tools:** `apply_soil_amendment`, `order_input`,
  `get_amendment_status`, `get_observation`, plus the tick systems.
- **Handler → engine mutation:** one balanced ledger entry; one new
  `AmendmentRecord`; inventory consumption when a full lot exists.
- **Scheduler/Night caller:** tick `runTick` → `createAgronomySystem` reads the
  record each tick for N and quality; `buildObservation` reads it for alerts.
- **Persisted state:** `FieldState.amendments`, `state.inventory`,
  `state.ledger`, `state.finance.cashCents`.
- **Ledger/NAV:** debit `fertilizer` 4,200¢/ac (cash path) or inventory book
  value; `scoreFarmRun` returns holding and forced bases (`scoring.ts`).
- **Invariants:** `assertStateInvariants` (`invariants.ts:256`) runs after each
  handler and tick; amendment rules in `invariants-extra.ts:566-580`.

## Notes

- A 365-day compost applied on day 300 persists into the next season with
  `untilYearIndex = 1`, so the repeat-season test is meaningful; a second
  application in the following season is allowed until 6 records accumulate
  (C-2).
- No cost/payback reconciliation over a fixed-seed year was run; per the prompt,
  technical support and economic viability are reported separately and no
  runtime success is claimed.
- Runtime path not probed.

