# Stage 5 — Traceability

Design intent: an incomplete chain should change buyer acceptance, not only emit a notice.

Current source: `traceabilityComplete` is defined at `engine/food-safety.ts:310`. It is a real gate on livestock/processed sales (`tools/livestock/registry-livestock-sales.ts:599-601`; `engine/value-added-processing.ts:426`) and is surfaced in reads (`w3-read-tools.ts:454`, `quotes.ts:575`). For grain it is only a notice field in observation (`observe-views.ts:678`); `markets-tool-sell-spot.ts` has **zero** references to `traceabilityComplete` or `lotConsumptionBlock`.

Verdict: **partial gap (F15-03, Medium).** Fix: call `lotConsumptionBlock` (`food-safety.ts:438`) in `sell_spot` before settlement, so an untraceable grain lot is blocked or fined like a livestock lot. [source-verified]
