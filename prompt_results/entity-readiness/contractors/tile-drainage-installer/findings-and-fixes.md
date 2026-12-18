# Findings and fixes — `tiling` (Tile drainage installation)

15 findings: **2 High, 4 Medium, 9 Low**. No Critical finding (no core-loop blocker, state corruption, harness crash or money mint was found). Every fix names the exact file/symbol; every regression pair has a positive and a negative scenario. Evidence classes as in the stage documents; no runtime probe was performed.

---

## High

### TDI-H1 — A booked tiling can charge the full locked cost with no drainage effect, and still awards +2 standing

**Evidence (source-verified).** `src/farmbench/engine/tile-drainage.ts#contractorTileInstallEffect` returns `null` when `field.drainage.tileInstalled === true` or `field.soil.temperatureC <= 0`. `src/farmbench/engine/coop-system.ts#contractorBookingFieldEffect` ignores that signal (`contractorTileInstallEffect(...)?.state ?? state`). `#settleDueContractorBookings` only special-cases `item.productId === 'till'` for tillage/trafficability and `combine_harvest` for maturity; for `tiling` it computes `installed = tiledField?.drainage?.tileInstalled === true`, posts the full `costCents` to `structures` (or `contractor_expense`), removes the booking and calls `adjustReputation(..., +2, 'contractor booking honoured')` even when no new tile was installed.

**Impact.** The locked cost (up to 30,000¢/acre × acres) is lost with no service. Reachable when (a) the field freezes between booking and the due week, (b) the field is tiled by a second non-overlapping booking, or (c) the agent uses `install_tile` before settlement. The +2 standing is also unearned.

**Fix.** In `src/farmbench/engine/coop-system.ts#settleDueContractorBookings`, resolve the tiling effect once before the ledger step (e.g. make `contractorBookingFieldEffect` return `{state, applied}` or install in the settlement branch): if `contractorTileInstallEffect` returns `null`, defer exactly like `deferAwaitingEnablement` (bump `dueDay`, increment `contractor_booking_deferrals:<id>`, emit `CONTRACTOR_BOOKING_DEFERRED` naming `manage_water_ops`/thaw/`repair_tile`), and after three deferrals settle a forfeiture with a specific notice. Only call `adjustReputation(+2)` when a tile effect applied (or the service is recorded-only).

**Positive regression.** Given a `contractor_booking` for `tiling` on a field whose `soil.temperatureC` is 0 at the due Night: expect the booking still scheduled with `dueDay + 1`, no `structures`/`contractor_expense` debit, no cash change, contractor score unchanged, and a deferral notice.
**Negative regression.** Given the same booking on a thawed untiled field: expect `tileInstalled === true`, exactly one `structures` debit equal to `amountCents`, cash reduced once, `+2` once, booking removed; running settlement again does nothing.

---

### TDI-H2 — The tiling price authority is split: 95,000¢/acre is published while 12,000–30,000¢/acre is charged

**Evidence (source-verified + committed-artifact).** `src/farmbench/tools/registry/machinery.ts#publishedRatePerAcreCents` returns `tileInstallationCostCents(1, DEFAULT_TILE_SYSTEM)` = `DEFAULT_TILE_SYSTEM.installCostCentsPerAcre` = 95,000 for `tiling`, regardless of capacity or standing (even at 0 % remaining, where other services publish 0). `src/farmbench/tools/registry/machinery/hire-contractor.ts#tilingRatePerAcre` charges `contractorRate(BASE_RATE_CENTS.tiling = 12_000, adjusted)` ≤ 30,000. `src/farmbench/tools/registry/field-work.ts#install_tile` charges the 95,000 catalog cost with no crew pool, machine or external-labour gate. The acceptance test `tests/unit/entity-readiness/contractors-tile-drainage-installer.test.ts` (its `TDI-H3` group) asserts the immediate hire cost equals `tileInstallationCostCents(field.acres)` (95,000¢/acre) and the market quote equals 95,000.

**Impact.** An agent reading `get_machinery_status`/`get_contractor_market` is quoted 3–8× the charged price; or, if 95,000 is the intended price, the hire undercharges by 3–8× and `install_tile` is a different price for the identical persisted asset. Either way the service economics are not single-sourced, and the committed test and the current handler cannot both be right.

**Fix.** Pick one authority. If the capacity curve is the contractor price: change `machinery.ts#publishedRatePerAcreCents` to `adjustedRemainingPct > 0 ? contractorQuotedRateCents(baseRateCents, adjustedRemainingPct) : 0` for `tiling`, and update the TDI-H3 assertion. If 95,000 is the contractor price: price the hire from `tileInstallationCostCents(acres, DEFAULT_TILE_SYSTEM)` (optionally through the capacity factor), update `BASE_RATE_CENTS.tiling`/the source register, and gate `install_tile` behind owned tile equipment so the two authorities stay distinct.

**Positive regression.** For one week/standing, `get_machinery_status` tiling `quotedRateCentsPerAcre` equals the `ratePerAcre` returned by `hire_contractor` (single assertion).
**Negative regression.** At 0 % remaining the tiling quote is 0/`CONTRACTOR_UNAVAILABLE`, not 95,000; a caller-supplied lower rate never lowers the charge.

---

## Medium

### TDI-M1 — Immediate tiling hires never draw the crew pool down

**Evidence (source-verified).** `hire-contractor.ts` immediate branch (no `startDay`/`bookOnly`) installs the tile, posts the ledger and appends a completed order; it adds no `contractor_booking` item. `#bookedCrewDaysForWeek` counts only `state.scheduled` `contractor_booking` items, so every subsequent hire in the same week sees the original pool and the same adjusted rate.

**Impact.** The 12-crew-day scarcity is bypassed by repeated immediate hires: e.g. three 40-acre hires = 12 crew-days against a 10-crew-day pool all succeed at the same price. The rate curve also never responds to the farm's own consumption.

**Fix.** Persist immediate consumption: either append a settled `contractor_booking` record (e.g. `settled: true`, excluded from settlement but counted by `#bookedCrewDaysForWeek`), or stamp `weekIndex`/`crewDays` on the completed order and include completed contractor orders in `#bookedCrewDaysForWeek`.

**Positive regression.** Against a pool of 10 crew-days, a third immediate 4-crew-day tiling in the same week is refused `CONTRACTOR_UNAVAILABLE`.
**Negative regression.** An immediate hire in week N does not reduce the week N+1 pool.

### TDI-M2 — Capacity hints can exceed the physically free crew-days and ignore the farm's own bookings

**Evidence (source-verified).** `machinery.ts#contractorMarketView` publishes `availableCrewDays = floor(adjusted/100 × pool)` using the reputation-adjusted remaining %, not `contractorAvailableCrewDays` (which caps at physical free). `hire-contractor.ts#nextAvailableWeekForService`, `contractor-capacity.ts#bookContractor`'s `nextAvailableWeek`, and `observe-views.ts` `tilingNext = nextWeekWithCapacityFor(tilingWeeks, 0, 1, { contractorScore })` re-derive from reputation-adjusted capacity without the farm's bookings (the observation rows already carry bookings but the hint re-reads the raw quote).

**Impact.** Worked example: pool 12, 6 crew-days booked, standing 100 → adjusted 60 % → shelf says 7 crew-days free, while `bookContractor` caps at 6 and refuses a 7-crew-day (70-acre) request. The observation hint can name a week the farm has already filled.

**Fix.** Use `contractorAvailableCrewDays(quote, context)` for every published `availableCrewDays`; for next-week strips select the first row whose capped `availableCrewDays >= requestedCrewDays` instead of calling `nextWeekWithCapacityFor(..., { contractorScore })`; thread the farm's `bookedCrewDays`.

**Positive regression.** Standing 100, pool 12, 6 booked: published available is 6 and a 7-crew request is refused; the next-week hint skips that week.
**Negative regression.** Standing 50, no bookings: available equals the raw remaining share of the pool.

### TDI-M3 — The nightly blowout roll applies a probability documented “per wet season”

**Evidence (source-verified).** `tile-drainage.ts#tileBlowoutProbability` is documented as a "Blowout probability per wet season"; `src/farmbench/engine/agronomy-field-weather.ts#settleFieldWeatherAndSoil` rolls it every Night (storm variant) with a constant 1 % base plus slope term even when it is dry. Opening conditions (F-001, class B slope 3 %, condition 1): 1.8 %/night dry, ~4.1 % on a 10 mm rain day → ~6.6 expected hits/year before repair downtime, each costing `40 ac × 95,000 × 8 % = 304,000¢`.

**Impact.** Expected blowout-repair cost (~2,000,000¢/year at prompt repair, more with rain) exceeds the 480,000–1,200,000¢ installation; the durable drainage benefit is repeatedly destroyed. This is a unit/calibration error, not a broken mechanic.

**Fix.** Decide the period and encode it: either roll once per year/wet season with an exposure share, or convert the per-season probability to a nightly hazard (`1 − (1 − pSeason)^(1/365)`) and recalibrate `tileBlowoutProbability`; remove or rain-scale the constant dry-night base. Publish a named `TILE_BLOWOUT_PERIOD_DAYS` constant.

**Positive regression.** Source-derived expected blowouts/year under median weather ≤ 1 and expected repair ≤ a small share of install.
**Negative regression.** A 120 mm storm day still yields a higher probability than a dry day, and a blown tile still throttles drainage and offers a repair.

### TDI-M4 — The durable tile asset is never counted in NAV

**Evidence (source-verified).** Both success paths debit the ledger account `structures` (`hire-contractor.ts` line 1217; `coop-system.ts` line 1420). `src/farmbench/engine/scoring.ts#collectRawSums` prices the `structures` NAV bucket from `state.structures`, registered infrastructure and manure facilities — never from the ledger `structures` balance. The tile lives in `field.drainage`. Net scored effect of a tiling job is therefore −cash, with no asset offset, in both holding and forced bases.

**Impact.** A durable multi-year improvement is fully expensed in the scored NAV even though the ledger calls it an asset; the tile has no resale/liquidation value and no depreciation basis. It also means the economics of stage 12 are structurally negative.

**Fix.** Either (a) post the tile outlay to `contractor_expense` to match the stated audit intent, or (b) add a NAV bucket `fieldTileNavValueCents` (in `scoring.ts#collectRawSums` inside `structures`) that values each persisted tile system from its catalog basis, condition and effective/design coefficient, and include it in both bases and the audit-bucket serialization.

**Positive regression.** NAV after a tiling hire equals NAV before − cash + tile asset value (capitalized option) or − expense (expensed option); the two bases agree on the bucket.
**Negative regression.** A blown-out tile reduces the asset bucket but never mints cash; a second tiling on the same field is refused.

---

## Low

### TDI-L1 — The published booking horizon is 8 weeks while the acceptance test pins 9, and next-year bookings can bypass the horizon

**Evidence (source-verified + committed-artifact).** `get_contractor_market` sets `weekCount = 8`; `bookContractor` scans `Array.from({length: 8})`; the horizon guard is `startWeek > currentWeek + 7`. The acceptance test expects `get_contractor_market.weekCount === 9` and 9 nested weeks. Because `startDay < clock.day` is treated as next year while the guard compares week-of-year only, a next-year booking ~40 weeks away is accepted.

**Fix.** Introduce one `CONTRACTOR_QUOTE_WEEKS` constant used by the market view, booking scan and horizon guard (or update the test/doc if 8 is intended); compare the absolute ordinal `(dueYearIndex×365 + startDay)` against `now + 8×7` for the horizon.
**Positive regression.** `get_contractor_market` weeks length equals the constant, and a next-year booking beyond the horizon is refused with the horizon reason.
**Negative regression.** A booking inside the horizon still succeeds and persists.

### TDI-L2 — Three 25 % cancellation authorities and a dimensionally ambiguous penalty helper

**Evidence (source-verified).** `contractor-capacity.ts#CONTRACTOR_CANCELLATION_PCT = 0.25`, `coop-system.ts#CONTRACTOR_BOOKING_CANCELLATION_PCT = 0.25`, `task-assignments.ts#CONTRACTOR_SPEC_CANCELLATION_PCT = 0.25`. `contractor-capacity.ts#cancellationPenaltyCents(rateCents, crewDays)` multiplies rate × crew days × 25 %; it is only correct when called as `(lockedCostCents, 1)` through `cancellationPenaltyFromCostCents`.

**Fix.** One constant in `contractor-capacity.ts`, re-exported by the others; change the helper to `cancellationPenaltyCents(lockedCostCents: number)` (or rename the two-argument form and keep one caller).
**Positive regression.** Every call site returns exactly 25 % of `item.amountCents`.
**Negative regression.** It is impossible to pass a per-acre rate and crew days without a type error.

### TDI-L3 — Documentation/helper drift in the capacity model

**Evidence (source-verified).** `lat.md/machinery-labor.md` says `applyContractorBookings` "posts the bookings"; it is a pure capacity calculation (`contractor-capacity.ts#applyContractorBookings`) with no posting. `bookContractor` declares an `acres` option that is never read. The same doc says `PEAK_WEEK` is 6 for till/plant/drill while `PEAK_WEEK.till = 5`.

**Fix.** Update `lat.md/machinery-labor.md` to describe the pure drawdown; remove the unused `acres` option from `bookContractor`; align the till peak doc/value.
**Positive regression.** Doc statement matches the function's purity; typecheck has no unused option.
**Negative regression.** No behavioural change in any booking.

### TDI-L4 — `hire_contractor` description omits tiling from the real-field-effect list

**Evidence (source-verified).** `hire-contractor.ts` description says "real field effect for harvest/spray/till" although tiling installs drainage; it also describes the service as a `till` operation.

**Fix.** Amend the description in `hire-contractor.ts` to include tiling's tile-installation effect (and that the recorded order is a completed hire, not a tillage pass).
**Positive regression.** The exported schema description names `tiling` and tile installation.
**Negative regression.** No code behaviour changes.

### TDI-L5 — `get_drainage_status` names the wrong enabling tool for a healthy tiled field

**Evidence (source-verified).** `src/farmbench/tools/registry/infrastructure.ts` line 1033 returns `enablingTool: 'manage_water'` (the livestock stock-water tool), while the outlet actions live on `manage_water_ops`.

**Fix.** Return `'manage_water_ops'` with a suggested `action: 'outlet'`/`'block'|'unblock'` and `'repair_tile'` where appropriate.
**Positive regression.** The hint resolves through `validateRegisteredToolReference` and the named tool can perform the action.
**Negative regression.** Drainage state and probability math are unchanged.

### TDI-L6 — Contractor capacity readouts disagree and `contractorSource` is not consulted by booking

**Evidence (source-verified).** `contractorSource` is derived from the competitor arena (`foundation.ts#sharedMarketReport`, `competitor-arena.ts#competitorArenaSummary`) but `bookContractor`/`contractorPoolCrewDays` never read the arena. `get_competitors` multiplies remaining capacity by `contractorSharePct` when `npc_arena`; `get_shared_market` does not. Booked crew-days are computed four ways: split across the booking window (`hire-contractor.ts#bookedCrewDaysForWeek`), by `dueDay` week (`foundation.ts`), by `item.weekIndex` with full quantity per week (`foundation.ts` service strip), and per booking (`observe-views.ts`).

**Fix.** One shared `bookedCrewDaysForServiceWeek(state, service, weekIndex, yearIndex)` used by all four; either apply the arena share in `bookContractor` or document `contractorSource` as informational; align `get_shared_market` and `get_competitors`.
**Positive regression.** For identical state, the four readouts publish the same remainingCapacityPct.
**Negative regression.** An arena share can never create crew-days in a booking.

### TDI-L7 — Terminal `complete` work orders count as ongoing night work

**Evidence (source-verified).** `src/farmbench/engine/community.ts#causalComplaintSignals` excludes `status !== 'cancelled' && status !== 'completed'`; `WORK_ORDER_STATUSES` contains `'complete'`, so any completed till/harvest/mow order permanently emits a `noise` complaint signal, which `recordNeighbourComplaint` turns into a neighbour complaint with standing consequences. The immediate tiling hire appends a `till` order with status `complete`.

**Fix.** Change the exclusion to `order.status !== 'complete'` (and keep `'cancelled'`).
**Positive regression.** A completed till order produces no noise signal.
**Negative regression.** An active/queued till order still produces one.

### TDI-L8 — Booked tiling records no work order and the immediate `till` order is not tillage-settled

**Evidence (source-verified).** `settleDueContractorBookings` removes the item and posts a notice without appending an order. The immediate path appends `operation: 'till'` with no `effectData` and never calls `applyFieldOperationCompletion`; the drainage effect is applied by `installTile` outside the work-order settlement.

**Fix.** Add a `tile_install` effect kind (or `effectData.kind: 'tile_install'`) and append one completed order in both paths, applying `installTile` idempotently from the completion handler (or a dedicated `applyTileInstallCompletion`), so the operations log and downstream readers see an honest terminal record.
**Positive regression.** A booked tiling settlement appends exactly one complete order with the tile effect and a readable operations-log entry.
**Negative regression.** Replaying the same settlement adds no second order and no second drainage write.

### TDI-L9 — Dead drainage sub-seams

**Evidence (source-verified).** A contractor install creates drainage with `wetSpotFraction: 0`, so `wetSpotPondingDays` returns 0 and `pondDepthMmForField` is always 0 for tiled fields; `lastTileInspectionDay/Year` is written by repair but never read; `tileBlowoutProbability`'s `yearsSinceInstall` is never supplied by the live caller (no install year is stored).

**Fix.** Seed `wetSpotFraction` from soil/design at install; read `lastTileInspection*` in blowout/maintenance decisions; persist an install year and pass `yearsSinceInstall` to the blowout curve.
**Positive regression.** A tiled heavy-soil field after runoff can report a positive pond depth, and an older tile has a higher blowout probability than a new one at equal condition.
**Negative regression.** An undrained field's values are unchanged.

---

## Summary

| Severity | Count | IDs |
|---|---|---|
| Critical | 0 | — |
| High | 2 | TDI-H1, TDI-H2 |
| Medium | 4 | TDI-M1, TDI-M2, TDI-M3, TDI-M4 |
| Low | 9 | TDI-L1 … TDI-L9 |
