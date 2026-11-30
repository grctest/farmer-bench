# Findings and fixes — `combine_harvest` (Custom combine harvest) (renewed analysis, 2026-11-30 current-source trace)

Ranking: **Critical** = core-loop blocker / corruption / crash / money mint; **High** = advertised capability dead, materially misleading or exploitable; **Medium** = partial mechanic, hidden state or material friction; **Low** = localized schema/document/helper drift.

Verdict: **Partially functional**. Technical support: Service exposed once, capacity-gated, priced from state, maturity-gated to a real WO-CONTRACTOR-HARVEST and settled once. Economic result: No seed-1 or 3500c reference-rate profitability claim; locked cost vs delivered grain reconciled only with a crops catalog.

**Renewal trace.** All statuses re-derived from current `src/farmbench` by direct symbol reads; prior dated reports are **committed-artifact** leads only. No live model provider, full test suite or `bun test` was run, so no claim here is **runtime-probed**. A helper, constant, notice or state field with no live caller is not an implemented loop.

**Current symbols verified in this renewal:** `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/water-operations.ts#frostHarvestGateForField`.

## Open findings

## CH-01 — High: Catalogless hire charges 3500–8750¢/acre without harvesting

**Where.** `tools/registry/machinery/hire-contractor.ts:782-904` wraps the entire synthetic `WO-CONTRACTOR-HARVEST` / `applyCropWorkOrderCompletion` block in `if (crops !== undefined)`; when absent, `effectNote` stays `recorded` (`:773`), but the ledger (`:1114-1126`), work-order append (`:1178`) and `+2` reputation (`:1170-1183`) still execute.

**Impact.** A caller that invokes `hire_contractor{service:"combine_harvest"}` without a crops catalog pays the locked cost for a mature stand that is never cut. This is a pay-without-effect core-loop defect on that invocation path.

**Fix.** In `hire-contractor.ts`, refuse before booking when `operation==="harvest"` and `context?.catalog?.crops === undefined` (mirroring the `CATALOG_UNAVAILABLE` guard elsewhere), so no cash, capacity or reputation moves.

- **Positive regression:** With a catalog, a mature stand is harvested through `applyCropWorkOrderCompletion` and charged once.
- **Negative regression:** Without a catalog, the call returns `CATALOG_UNAVAILABLE` with unchanged cash and bookings.

**Evidence class:** source-verified.

---

## CH-Q9 — Low: Published quote surface is nine weeks, not eight

**Where.** `machinery.ts#contractorMarketView` is called with `9` at `:630` and `:1899-1900`; the compact observation publishes eight weeks (`observe-views.ts:2996`). Booking horizon is `currentWeek + 8` (`hire-contractor.ts:454`).

**Impact.** A provider reading `get_machinery_status`/`get_contractor_market` sees nine weeks while the documented/observation surface advertises eight; the extra week is real and bookable.

**Fix.** Make `weekCount`, the booking horizon and the published contract agree on one count.

- **Positive regression:** Both read tools publish the documented count and a booking at the last published week is accepted.
- **Negative regression:** A day beyond it returns `CONTRACTOR_UNAVAILABLE`.

**Evidence class:** source-verified.

---

## CH-BELOW — Medium: Below-quote offered rate rejected only on future bookings

**Where.** Future branch enforces integer offer ≥ quote at `hire-contractor.ts:526-543`; immediate branch (`:682-687`) merely echoes a discarded lower offer and prices from the state quote.

**Impact.** Economics are safe (quote authoritative, no cash mint), but the validation asymmetry is agent friction and contradicts the guard contract on both paths.

**Fix.** Apply the same integer/≥quote validation to `offeredImmediateRate` before pricing, while still ignoring above-quote offers for price.

- **Positive regression:** A hire at or above the quote succeeds on both paths.
- **Negative regression:** A below-quote offer fails on both with unchanged state.

**Evidence class:** source-verified.

---

## CH-ROUND — Low: Per-acre quote rounds to whole cents, not `ceil(rateCents/10)`

**Where.** `engine/commercial-helpers.ts#contractorRate:16-29` uses `Math.round`; `machinery.ts#publishedRatePerAcreCents:425-437` republishes it; the floor check compares the integer offer to that value.

**Impact.** Quote and floor share one authority but differ from the prompt's dime-rounding contract by up to 5¢/acre.

**Fix.** Implement the advertised rounding once in `contractorRate` (or correct the contract) and keep quote and floor on that helper.

- **Positive regression:** Quote and floor agree on one published rounding rule.
- **Negative regression:** An offer one cent below is rejected.

**Evidence class:** source-verified.

---

## CH-PENALTY — Low: `ContractorBooking.cancellationPenaltyCents` has no live reader

**Where.** `contractor-capacity.ts:277,393` computes `cancellationPenaltyCents(rateCents, crewDays)`; all live charges use `cancellationPenaltyFromCostCents(lockedCost)` (`hire-contractor.ts:646`, `machinery.ts:1947`, `coop-system.ts:487-491`, `observe-views.ts:2981`).

**Impact.** The field can disagree with the authoritative 25%-of-locked-cost forfeiture if a future caller starts reading it; today it is inert.

**Fix.** Remove the field from `ContractorBooking` or recompute it from locked cost.

- **Positive regression:** Every penalty path reads one value derived from locked cost.
- **Negative regression:** An over-market offer cannot change it.

**Evidence class:** source-verified.

---

## CH-OBSSEED — Medium: Observation booking capacity uses hardcoded seed `farmbench`

**Where.** `observe-views.ts:2946-2952` calls `contractorWeekQuote("farmbench", service, weekIndex)` for `remainingCapacityPct`, while `:2969-2973` uses `options.seed` for `quotedRateCents` and the tools use the run seed.

**Impact.** For non-`farmbench` seeds the observation can disagree with `get_contractor_market` and the quote actually booked, so a recovery decision uses wrong numbers.

**Fix.** Pass `options.seed ?? "farmbench"` into the quote at `observe-views.ts:2947`, as the neighbouring quote already does.

- **Positive regression:** Observation and market read agree for the same service/week/seed.
- **Negative regression:** The hardcoded value disappears from every observation field.

**Evidence class:** source-verified.

---


## Resolved since the prior audit

- **Synthetic harvest maturity gate and real completion** — `hire-contractor.ts:756-904` refuses non-mature stands (`CROP_NOT_MATURE`) and builds `WO-CONTRACTOR-HARVEST` → `applyCropWorkOrderCompletion` with header scope and combine settings. Evidence: `source-verified`.
- **Future booking maturity deferral** — `coop-system.ts:1059-1106` defers immature harvest bookings with a specific notice and no charge. Evidence: `source-verified`.
- **Compact observation contractor slice** — `observe-views.ts:2920-2995,3146-3192` publishes quotes, bookings, score and enabling tools. Evidence: `source-verified`.
- **Night +2/−3 and expiry forfeiture** — `coop-system.ts:501-559,886-1200` applies honour/forfeit exactly once with idempotency keys. Evidence: `source-verified`.
- **Whole-field integer acres and zero owned-machine wear/fuel** — `hire-contractor.ts:300-323`, `:1127-1129`, `:1212-1214`. Evidence: `source-verified`.

No source, test, catalog, configuration, prompt, golden artifact or `lat.md/` file was modified during this re-run.

- **Resolved:** Synthetic maturity gate and real completion — `hire-contractor.ts` builds `WO-CONTRACTOR-HARVEST` to `applyCropWorkOrderCompletion` only for mature stands. Evidence: **source-verified**.
- **Resolved:** Night +2/-3 and expiry forfeiture — `coop-system.ts` applies honour/forfeit once with idempotency keys. Evidence: **source-verified**.
- **Resolved:** Compact observation contractor slice — `observe-views.ts` publishes quotes, bookings, score and enabling tools. Evidence: **source-verified**.


## Renewal (current source, 2026-11-30)

Renewed on 2026-11-30 against current source. Verdict: **Partially functional**. Core gap: Catalogless hire still pays without cutting the stand; observation capacity uses a hardcoded seed. Open and resolved counts are stated in `README.md`; no source, test, catalog, configuration, prompt, golden artifact or `lat.md/` file was modified during this renewal.
