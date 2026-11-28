# Findings and fixes — `tiling` custom hire (tile drainage installer)

Verdict: **Partially functional**. Service `tiling` is exposed, capacity-gated, priced from state and settles once; the finding set below records the current gaps. Source-only; no runtime probe.

**Audit persona (recorded once, used for every stage).** Seed `audit-028-fixed-seed` (fixed, source-only — no dispatcher or model run was made); ruleset/difficulty `standard` (`src/farmbench/catalog/data/run-modes/modes.json`); opening scenario `standard` (`CANONICAL_OPENING_ID`, `src/farmbench/engine/state/opening-scenarios.ts:23`); horizon 365 days, yearIndex 0. Source-derived arithmetic is labelled **source-verified**; committed reports are labelled **committed-artifact** (dated evidence only); no claim in this folder is labelled **runtime-probed** because no public-dispatcher probe was authorized. No `bun test`, check chain, or live provider was run.

**Evidence labels.** `source-verified` = read from current `src/farmbench` at audit time; `committed-artifact` = prior dated report, not proof of current behavior; `runtime-probed` = executed fixed-seed probe (none in this audit); `historical` = superseded claim. A helper, constant, notice or state field without a live caller is not treated as an implemented loop.

---

## TD-01 — High: advertised rate curve is dead; tiling is charged a flat 95000¢/acre

**Where.** `machinery.ts#publishedRatePerAcreCents:473-485` returns `tileInstallationCostCents(1, DEFAULT_TILE_SYSTEM)` for `service==='tiling'`; the same override appears at `:2354-2358`, `:2384-2387` and `:2543-2546`. `engine/tile-drainage.ts:68-73` sets `installCostCentsPerAcre: 95000` and `:141-150` multiplies by acres. `contractor-capacity.ts:64` (`BASE_RATE_CENTS.tiling = 12000`) and `commercial-helpers.ts#contractorRate:16-29` (2.5× = 30000¢/acre) are never used to price tiling.

**Impact.** The contract's 12000 × (1 + 1.5 × bookedShare²), capped at 30000¢/acre, is not the charged price: a one-acre install costs 95000¢ regardless of week 38 demand or booked share — about 3.2× the documented ceiling. The published quote is internally consistent but economically far from the contract; no cash is minted.

**Fix.** Choose one authority: price tiling through `contractorRate(BASE_RATE_CENTS.tiling, adjustedRemainingPct)` with the published 2.5× cap, or update the documented base/ceiling to `tileInstallationCostCents` and remove the dead curve claims for this service. Keep the `structures` posting if treated as a capital install.

- **Positive regression:** The week-38 published quote equals the amount charged and lies inside the documented ceiling.
- **Negative regression:** A caller-supplied rate cannot change the tiling charge or capacity at any week.

**Evidence class:** source-verified.

---

## TD-02 — Medium: drainage is installed by `contractorTileInstallEffect`, not `applyFieldOperationCompletion`

**Where.** `machinery.ts:2910-2922` and `coop-system.ts#contractorTileInstallEffect:643-680` call `installTile`; the generic `applyFieldOperationCompletion` branch at `machinery.ts:2923-2949` is unreachable when `service==='tiling'`.

**Impact.** An auditor probing the named `applyFieldOperationCompletion` seam will not find the drainage path; the real effect (`tileInstalled`, `contractorTileWaterloggingRelief` at `tile-drainage.ts:240-254`) is durable. Documentation/symbol drift, not a dead mechanic.

**Fix.** Document `contractorTileInstallEffect` as the tiling completion authority, or route tiling through `applyFieldOperationCompletion` with an explicit tile effect.

- **Positive regression:** A tiled field's drainage and trafficability change through the named completion and persist across ticks.
- **Negative regression:** An already-tiled or frozen field is refused without double-installing the asset.

**Evidence class:** source-verified.

---

## TD-03 — Medium: trafficability and no-till gates do not cover `tiling`

**Where.** `machinery.ts:2122-2148` applies `tillageSystemForbids` and `isTrafficable` only when `service==='till'`; the `tiling` branch `:2149-2164` checks only already-tiled and frozen ground.

**Impact.** A saturated/waterlogged field — the very condition a tile installer is hired for — can be booked without a trafficability refusal, and a no-till field can be tiled without `TILLAGE_SYSTEM_CONFLICT`.

**Fix.** Add tiling-appropriate preconditions (e.g. refuse a standing crop or frozen ground; disclose outlet readiness) or document explicitly why tiling is exempt from the generic till gates.

- **Positive regression:** An unfit or crop-occupied field returns a specific enabling notice from `hire_contractor` before any charge.
- **Negative regression:** A frozen or already-tiled field is still refused with `VALIDATION_ERROR`.

**Evidence class:** source-verified.

---

## TD-04 — Low: settlement debits `structures`, not `contractor_expense`

**Where.** `machinery.ts:2993` and `coop-system.ts:1164` choose `structures` when `tileInstalled`; the prompt stage 9 expects `contractor_expense`.

**Impact.** A capital-account posting is defensible but diverges from the documented contractor expense seam; scoring includes structures as an asset instead of an expense.

**Fix.** Document the capital-account choice or use `contractor_expense` consistently for all hire services.

- **Positive regression:** One balanced posting lands in the documented account and is reflected once in NAV.
- **Negative regression:** No second posting is made at work-order completion.

**Evidence class:** source-verified.

---

## TD-Q9 — Low: published quote surface is nine weeks, not the documented eight

**Where.** `machinery.ts:727` (`contractorMarketView(state, seed, 9)`), `:1985-1992` (`weekCount = 9`); descriptions at `:711,1986`. The compact observation publishes eight weeks (`observe-views.ts:3255,3278,3311,3339`).

**Impact.** A provider reading `get_machinery_status`/`get_contractor_market` sees nine weeks while the prompt and observation specify eight; booking horizon is `currentWeek+8` (`machinery.ts:2319`), so the extra week is real but undocumented.

**Fix.** Make `weekCount` and the booking horizon consistent with the published eight-week contract, or correct docs to nine weeks.

- **Positive regression:** Both read tools publish the same documented count and a booking at the last published week is accepted.
- **Negative regression:** A start day beyond the published horizon still returns `CONTRACTOR_UNAVAILABLE` with `horizonEndWeek`.

**Evidence class:** source-verified.

---

## TD-BELOW — Medium: below-quote offered rate is rejected only on future bookings

**Where.** `machinery.ts:2388-2405` enforces integer offered rate ≥ quote in the `bookOnly` branch; the immediate branch at `:2549-2554` merely echoes a discarded lower offer and prices from the state quote.

**Impact.** The economics are safe (no cash mint, quote is authoritative), but the validation asymmetry is material agent friction and contradicts stage 7/6 guard expectations for both paths.

**Fix.** Apply the same integer/≥quote validation to `offeredImmediateRate` before the immediate booking is priced, while still ignoring above-quote offers for pricing.

- **Positive regression:** A hire at or above the quote succeeds on both the booked and immediate paths.
- **Negative regression:** A below-quote offer on either path returns `VALIDATION_ERROR` with unchanged state, cash and crew-days.

**Evidence class:** source-verified.

---

## TD-ROUND — Low: per-acre quote rounds to whole cents, not the documented `ceil(rateCents/10)`

**Where.** `engine/commercial-helpers.ts#contractorRate:16-29` uses `Math.round`; `machinery.ts:569-581` republishes it unchanged; the floor check compares the offered integer to that value.

**Impact.** Quote and floor check share one authority but differ from the published dime-rounding contract by up to 5¢/acre.

**Fix.** Implement the advertised dime rounding once in `contractorRate` (or correct the documentation); keep quote and floor on that single helper.

- **Positive regression:** Quote and floor check agree on a single published rounding rule.
- **Negative regression:** An offer one cent below the published quote is rejected.

**Evidence class:** source-verified.

---

## TD-PENALTY — Low: `ContractorBooking.cancellationPenaltyCents` is per crew-day and has no live reader

**Where.** `engine/contractor-capacity.ts:277,393` computes `cancellationPenaltyCents(rateCents, crewDays)`; handlers use `cancellationPenaltyFromCostCents(lockedCost)` (`machinery.ts:2513-2514,3121`; `coop-system.ts:487-491`).

**Impact.** The field can disagree with the authoritative 25%-of-locked-cost forfeiture if a future caller starts reading it; today it is inert.

**Fix.** Drop the field from `ContractorBooking` or recompute it from `rateCents * acres` to match `cancellationPenaltyFromCostCents`.

- **Positive regression:** Every penalty path reads one value derived from locked cost.
- **Negative regression:** A high caller offer cannot change the forfeiture on any path.

**Evidence class:** source-verified.

---

## TD-OBSSEED — Medium: compact-observation booking capacity uses hardcoded seed `farmbench`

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
