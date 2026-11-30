# Findings and fixes — `combine_harvest` (Custom combine harvest)

Verdict: **Partially functional** — every finding below was re-derived from current source; none relies on a prior report for its status.

**Audit persona (fixed for every stage).** Seed `audit-rerun3-b014` (source-only: no public-dispatcher or model run was authorised); ruleset `standard` (`CANONICAL` ruleset id); opening scenario `CANONICAL_OPENING_ID` (standard opening, yearIndex 0); horizon 365 days with week 30 in March. Source-derived arithmetic is **source-verified**; prior dated reports are **committed-artifact**; no claim in this folder is **runtime-probed** because no fixed-seed dispatcher probe was authorised. `bun test`, the full check chain and live model providers were not run. A helper, constant, notice or state field with no live caller is not an implemented loop.

**Evidence labels.** `source-verified` = direct read of current `src/farmbench` at re-run time; `committed-artifact` = dated prior report, evidence of a claim but not proof of today's behaviour; `runtime-probed` = executed fixed-seed probe (none in this re-run); `historical` = superseded claim.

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

## Now-fixed items (verified resolved — removed from the active finding set)

- **Synthetic harvest maturity gate and real completion** — `hire-contractor.ts:756-904` refuses non-mature stands (`CROP_NOT_MATURE`) and builds `WO-CONTRACTOR-HARVEST` → `applyCropWorkOrderCompletion` with header scope and combine settings. Evidence: `source-verified`.
- **Future booking maturity deferral** — `coop-system.ts:1059-1106` defers immature harvest bookings with a specific notice and no charge. Evidence: `source-verified`.
- **Compact observation contractor slice** — `observe-views.ts:2920-2995,3146-3192` publishes quotes, bookings, score and enabling tools. Evidence: `source-verified`.
- **Night +2/−3 and expiry forfeiture** — `coop-system.ts:501-559,886-1200` applies honour/forfeit exactly once with idempotency keys. Evidence: `source-verified`.
- **Whole-field integer acres and zero owned-machine wear/fuel** — `hire-contractor.ts:300-323`, `:1127-1129`, `:1212-1214`. Evidence: `source-verified`.

No source, test, catalog, configuration, prompt, golden artifact or `lat.md/` file was modified during this re-run.
