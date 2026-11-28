# Findings and fixes — `spraying` custom hire

Verdict: **Partially functional**. Service `spraying` is exposed, capacity-gated, priced from state and settles once; the finding set below records the current gaps. Source-only; no runtime probe.

**Audit persona (recorded once, used for every stage).** Seed `audit-028-fixed-seed` (fixed, source-only — no dispatcher or model run was made); ruleset/difficulty `standard` (`src/farmbench/catalog/data/run-modes/modes.json`); opening scenario `standard` (`CANONICAL_OPENING_ID`, `src/farmbench/engine/state/opening-scenarios.ts:23`); horizon 365 days, yearIndex 0. Source-derived arithmetic is labelled **source-verified**; committed reports are labelled **committed-artifact** (dated evidence only); no claim in this folder is labelled **runtime-probed** because no public-dispatcher probe was authorized. No `bun test`, check chain, or live provider was run.

**Evidence labels.** `source-verified` = read from current `src/farmbench` at audit time; `committed-artifact` = prior dated report, not proof of current behavior; `runtime-probed` = executed fixed-seed probe (none in this audit); `historical` = superseded claim. A helper, constant, notice or state field without a live caller is not treated as an implemented loop.

---

## SP-01 — High: immediate hire performs an ungated chemical application

**Where.** `tools/registry/machinery.ts:2847-2909` builds `WO-CONTRACTOR-SPRAY` and calls `applySprayWorkOrder` (`engine/crop-operations.ts:970-1003`) directly. The legal mirror (`checkStandardSprayBlocks`/`applySprayLabelChecks`) and `EXPIRED_STOCK` gate exist only in the `spray_field` handler (`tools/registry-work-orders.ts:1590-1664`), and `pollinatorAllowed` is enforced in `application-constraints.ts:270,440` through that path. `ENABLING_TOOL_REQUIRED` at `machinery.ts:2858-2874` covers only missing product/rate.

**Impact.** A caller paying 900–2250¢/acre can apply a chemical the public `spray_field` tool would refuse for PHI/REI, water setback, expired stock, missing certification or pollinator hazard. Apiary protection collapses to a 0.9 efficacy factor in `crop-operations.ts:723-728` rather than the `pollinatorAllowed` gate — the defining enabling-tool capability of this prompt is dead on the immediate path.

**Fix.** Reject every non-`bookOnly` spraying hire without a booked window using `ENABLING_TOOL_REQUIRED` naming `spray_field`, or route the immediate path through the same `checkStandardSprayBlocks`/`applySprayLabelChecks`/expired-stock authority so no caller-supplied label can waive them.

- **Positive regression:** A booked spray settles only after a completed `spray_field` order bound by `bookingId` (`coop-system.ts:690-701,1109-1120`) with all label gates applied.
- **Negative regression:** An immediate spraying hire with product and rate returns `ENABLING_TOOL_REQUIRED` (or `LABEL_VIOLATION`) with cash, inventory and crop state unchanged.

**Evidence class:** source-verified.

---

## SP-Q9 — Low: published quote surface is nine weeks, not the documented eight

**Where.** `machinery.ts:727` (`contractorMarketView(state, seed, 9)`), `:1985-1992` (`weekCount = 9`); descriptions at `:711,1986`. The compact observation publishes eight weeks (`observe-views.ts:3255,3278,3311,3339`).

**Impact.** A provider reading `get_machinery_status`/`get_contractor_market` sees nine weeks while the prompt and observation specify eight; booking horizon is `currentWeek+8` (`machinery.ts:2319`), so the extra week is real but undocumented.

**Fix.** Make `weekCount` and the booking horizon consistent with the published eight-week contract, or correct docs to nine weeks.

- **Positive regression:** Both read tools publish the same documented count and a booking at the last published week is accepted.
- **Negative regression:** A start day beyond the published horizon still returns `CONTRACTOR_UNAVAILABLE` with `horizonEndWeek`.

**Evidence class:** source-verified.

---

## SP-BELOW — Medium: below-quote offered rate is rejected only on future bookings

**Where.** `machinery.ts:2388-2405` enforces integer offered rate ≥ quote in the `bookOnly` branch; the immediate branch at `:2549-2554` merely echoes a discarded lower offer and prices from the state quote.

**Impact.** The economics are safe (no cash mint, quote is authoritative), but the validation asymmetry is material agent friction and contradicts stage 7/6 guard expectations for both paths.

**Fix.** Apply the same integer/≥quote validation to `offeredImmediateRate` before the immediate booking is priced, while still ignoring above-quote offers for pricing.

- **Positive regression:** A hire at or above the quote succeeds on both the booked and immediate paths.
- **Negative regression:** A below-quote offer on either path returns `VALIDATION_ERROR` with unchanged state, cash and crew-days.

**Evidence class:** source-verified.

---

## SP-ROUND — Low: per-acre quote rounds to whole cents, not the documented `ceil(rateCents/10)`

**Where.** `engine/commercial-helpers.ts#contractorRate:16-29` uses `Math.round`; `machinery.ts:569-581` republishes it unchanged; the floor check compares the offered integer to that value.

**Impact.** Quote and floor check share one authority but differ from the published dime-rounding contract by up to 5¢/acre.

**Fix.** Implement the advertised dime rounding once in `contractorRate` (or correct the documentation); keep quote and floor on that single helper.

- **Positive regression:** Quote and floor check agree on a single published rounding rule.
- **Negative regression:** An offer one cent below the published quote is rejected.

**Evidence class:** source-verified.

---

## SP-PENALTY — Low: `ContractorBooking.cancellationPenaltyCents` is per crew-day and has no live reader

**Where.** `engine/contractor-capacity.ts:277,393` computes `cancellationPenaltyCents(rateCents, crewDays)`; handlers use `cancellationPenaltyFromCostCents(lockedCost)` (`machinery.ts:2513-2514,3121`; `coop-system.ts:487-491`).

**Impact.** The field can disagree with the authoritative 25%-of-locked-cost forfeiture if a future caller starts reading it; today it is inert.

**Fix.** Drop the field from `ContractorBooking` or recompute it from `rateCents * acres` to match `cancellationPenaltyFromCostCents`.

- **Positive regression:** Every penalty path reads one value derived from locked cost.
- **Negative regression:** A high caller offer cannot change the forfeiture on any path.

**Evidence class:** source-verified.

---

## SP-OBSSEED — Medium: compact-observation booking capacity uses hardcoded seed `farmbench`

**Where.** `observe-views.ts:3204-3211` calls `contractorWeekQuote('farmbench', ...)` and `:3228-3232` uses `options.seed`; the tool surfaces use the run seed (`machinery.ts:719,1989-1992`).

**Impact.** For any non-`farmbench` seed the observation's `remainingCapacityPct`/`bookingsRemainingCapacityPct` can disagree with `get_contractor_market` and the quote the agent actually booked against, so a recovery decision is made on wrong numbers.

**Fix.** Pass `options.seed` (falling back to `farmbench`) into the `contractorWeekQuote` call at `observe-views.ts:3206`, identical to the neighbouring quote at `:3229`.

- **Positive regression:** Observation and `get_contractor_market` report identical remaining capacity for the same service/week/seed.
- **Negative regression:** With a non-default seed the old hardcoded value is absent from every observation field.

**Evidence class:** source-verified.

---

## Now-fixed items (recently resolved — not current findings)

Compact-observation contractor booking slice and 8-week quotes are now implemented (`observe-views.ts:3180-3408`, `observe.ts:2078-2146`) — the stale 'no compact observation' findings are resolved. Also resolved: Night +2/−3 and expiry forfeiture (`coop-system.ts:501-559,1171-1198`), integer-acre check (`machinery.ts:2165-2178`), adjusted market quotes (`machinery.ts:543-593`), zero owned-machine wear/fuel for hires (`machinery.ts:3000-3002,3086-3088`), due-year-aware capacity (`machinery.ts:495-522`).

No source, test, catalog, configuration or `lat.md/` file was modified during this audit.
