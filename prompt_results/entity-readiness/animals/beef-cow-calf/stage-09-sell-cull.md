# Stage 9 — When to wean, sell or cull, and price by quality

## Scope

Weaned calf sold near 250 kg at 150,000¢/head, or a cull cow at 140,000¢/head;
`cullClassForHerd` sets `open_cow` when open, days open > 90 or BCS ≤ 2; price
by grade/condition; every outlet enforces the same settled truth.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Weaning gate | `livestock-growth.ts#WEAN_MIN_AGE_DAYS.beef_cow_calf = 180`, `WEAN_MIN_WEIGHT_SHARE = 0.35` (→ 87.5 kg min of the 250 kg curve); `weanEligibility` refuses below those floors. `manage_livestock action=wean` → `weanFollowup` marks `herd.weanedHead`. | source-verified |
| Weaned value | `weanedHeadPremiumCents` moves value from head to a `beef-calf` lot via `process_livestock` (`weanedPremiumCents`) and `sellLivestockProduct` consumes it pro-rata. Early sale forfeits the premium; late sale keeps feeding at FCR 6. | source-verified |
| Cull class | `livestock-cohorts.ts#cullClassForHerd` (beef fallback): `openTooLong = breeding.status === 'open' && daysOpen > 90`; `poorCondition = condition <= 2`; `cull = openTooLong || poorCondition`; returns `open_cow` or `prime`. | source-verified |
| Cull price | `cullQuoteForHerd` / `liveHeadSale` compute `cullPriceCurve` from state, apply `procedureSaleMultiplier` and `welfarePremiumMultiplier`; caller cullClass can only lower (never raise) the price; caller commission/shrink ignored. | source-verified |
| Cull-cow product | `cull_livestock` / `process_livestock` mint the `cull-cow` lot from `calfCullGrade` + welfare + persisted weight; not never the raw 140,000¢ headline for a low-condition cow. | source-verified |
| Grade price | `gradeMultiplier`/`GRADE_DISCOUNTS` price A/B/C differently; `calfCullGrade` demerits <2.5 BCS / <60 welfare. | source-verified |
| Same settled truth | Final settlement (`sellLivestock`/`sellLivestockProduct`/`cull_livestock`) runs `livestockSaleGate` once and reads persisted weight/condition/welfare/procedure state, never caller marks. | source-verified |
| Open-cow outlet | `cull_livestock` is exposed and uses the shared gate; `get_cull_quote` is the state-derived pre-sale quote. | source-verified |

## Findings in this stage

- **F-08 (Low)** — `get_cull_quote` (`quotes.ts:493`) reads a caller-supplied
  `avgWeightKg`, `cullClass` and `monthsLate` directly into `cullPriceCurve`,
  while its description says the quote is state-derived and caller prices are
  ignored. Read-only (no settlement impact), but the quote can diverge from the
  herd's actual state.

## Evidence matrix

| Gate | Result | Class |
|---|---|---|
| Exposed (`wean`, `cull_livestock`, `process_livestock`, `sell_product`, `get_cull_quote`) | pass | source-verified |
| Reachable | pass | source-verified |
| Executed (handler → lot → sale) | pass | source-verified |
| Effective (wean premium, cull class, grade/condition price) | pass | source-verified |
| Observable / recoverable (quote, enabling tool, gate codes) | pass (F-08 quote drift) | source-verified |
| Settled / durable (single gate, one settlement) | pass | source-verified |
| Repeatable | not probed | — |

**Stage outcome:** source-verified as implemented; one Low quote-fidelity finding.

