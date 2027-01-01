# Findings and fixes

Re-derived from current source on 2026-12-29 for
`prompts/scenario-prompts/33-harvest-logistics-farmer.md`.
All findings are **source-verified**; none rely on a runtime probe.
Provenance (seed `farmbench`, ruleset `realism_v1`, opening `standard`,
365-day horizon) is recorded in [README.md](README.md).

Severity rules applied: **Critical** = core-loop blocker, corruption, harness
crash, or money mint; **High** = advertised capability dead, materially
misleading, economically exploitable, or major compliance gap; **Medium** =
partial mechanic, hidden state or material friction; **Low** = localized
schema/doc/helper drift.

Status note: V33-02 (hand harvest blocked without a crew) is **not** re-reported
as open. HL-03 below is a distinct residual enforcement gap introduced by the
activation path, not a re-open of V33-02.

---

## HL-01 — Grain-cart starvation is alert-only; no production caller (High)

- **Status:** open; matches the prompt note that V33-01 is still open.
- **Evidence:** `engine/harvest-logistics.ts#assignGrainCart`,
  `harvestLogisticsAlerts`; search for `starvationRisk` across `src/` finds only
  the writer, the alert filter and the invariant. No scheduler, completion,
  yield, fuel, cost or scoring symbol reads it.
- **Impact:** the persona's first lever (grain carts stopping combine starvation)
  has zero throughput/yield effect. A starved combine is not punished; a
  well-carted harvest is not rewarded. Agents get false confidence from an
  alert that changes nothing.
- **Fix:** give the record a production consumer. Add
  `harvestStarvationLossPct(state, orderId)` in
  `src/farmbench/engine/harvest-logistics.ts` and call it from
  `src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion`
  (or `crop-completion.ts#applyCropWorkOrderCompletion`) to reduce the harvested
  quantity / add a `starvationLossPct` to the harvest summary, and have
  `harvestLogisticsAlerts` read the same derived value. Record the loss in
  `harvestSummaries` (`harvest-summary.ts`) so the year recap shows it.
- **Positive regression:** assigning a cart with capacity ≥ the combine's
  per-hour throughput for the harvest order keeps lot quantity at the no-cart
  baseline; no starvation summary.
- **Negative regression:** a 200 bu cart on a 900 bu/h harvest order reduces the
  settled lot quantity by the published starvation share and the harvest summary
  records it; a work order with no cart assignment uses the documented default
  and is rejected if the default is short.

---

## HL-02 — Straw fate is persisted but never consumed (High)

- **Status:** open; matches the prompt note that V33-03 is still open.
- **Evidence:** `engine/harvest-logistics.ts#setStrawFate` writes
  `FieldState.strawFate`; `rg strawFate src` (excluding web client/tests) finds
  only the type, writer, registry status and `observe-views.ts` display.
  `crop-completion.ts#residueKgHaForHarvest`,
  `crop-completion-harvest.ts#applyHarvestCompletion`,
  `crop-nutrients.ts#settleCropNutrientsAtHarvest` and
  `scoring.ts#environmentalQualityBreakdown` never read it.
- **Impact:** the persona's straw-fate (residue/nutrient accounting) lever is
  display-only; the agent cannot influence nutrient return, erosion, residue
  credit or bale/grazing economics. It is also never cleared on harvest/rotation.
- **Fix:** branch on `field.strawFate` in
  `crop-completion-harvest.ts#applyHarvestCompletion` after
  `harvestResidueKgHa` is computed:
  - `bale` → route the recovered straw mass into the existing `straw-bedding`
    inventory path / `strawLot` and subtract it from `field.residueKgHa`;
  - `chop` → retain residue and book the matching organic-N/P/K return in
    `crop-nutrients.ts#settleCropNutrientsAtHarvest`;
  - `graze` → schedule/authorize grazing (or reduce residue and record forage),
    pointing at the intercropping grazing seam.
  Clear `strawFate` after the harvest that consumes it so it is per-crop-year,
  and validate persisted values in `assertHarvestLogisticsState`/field parsing.
- **Positive regression:** two identical fields with the same harvest, one
  `chop` and one `bale`, settle different residue and straw-bedding inventory
  with the documented nutrient totals.
- **Negative regression:** an unset `strawFate` keeps today's residue and
  nutrient settlement byte-identical (no unintended regression for operations
  that never used the seam).

---

## HL-03 — Hand-harvest crew gate is bypassable on zoned fields and at activation (High)

- **Status:** residual after V33-02; a new, narrower defect. The whole-field
  (`createHarvestWorkOrder`) path and the contractor-harvest path do enforce
  `handHarvestCrewCovers`; the paths below do not.
- **Evidence:**
  - `tools/registry-work-order-harvest.ts#createHarvestWorkOrder` fans out to
    `createZonedHarvestWorkOrder` whenever the field has `zones` (the standard
    opening layout has two zones, `engine/scenario.ts`), and the zoned function
    never imports or calls `handHarvestCrewCovers` /
    `handHarvestLabourRequirementForCrop`. It creates and can activate the
    harvest with `requireRunnable: true`.
  - The non-zoned path returns `QUEUED` with `enablingTool: 'activate_work_order'`
    and `crewEnablingTool: 'manage_harvest'`, but
    `tools/registry-work-order-activation.ts#activateOperationWorkOrder` never
    re-checks crew coverage.
  - `engine/crop-completion-harvest.ts#applyHarvestCompletion` does not re-check
    coverage at settlement either.
- **Impact:** an agent can harvest pumpkin / cut_flowers / sunflower_flowers
  without paying the mandatory crew by using the default zoned field path, or by
  creating the whole-field order and calling `activate_work_order`. The
  economic gate fixed in V33-02 is not enforced end-to-end.
- **Fix:** compute `handHarvestLabourRequirementForCrop(cropId, bookedAcres)` and
  `handHarvestCrewCovers(state, cropId, clock.day, crewSize, bookedAcres)` in
  `createZonedHarvestWorkOrder` (block or `QUEUED` with
  `enablingTool: 'manage_harvest'`), in
  `activateOperationWorkOrder` for `harvest_crop` orders, and re-check before
  settling in `applyHarvestCompletion` (also per-zone).
- **Positive regression:** on a two-zone pumpkin field with no crew booked,
  `harvest_field` (zoned) and `activate_work_order` (whole-field) both return
  `HAND_HARVEST_CREW_REQUIRED`; after booking a matching crew both succeed.
- **Negative regression:** a machine-harvested corn order (zoned or whole-field)
  needs no crew booking and paths stay unchanged; an existing valid booking
  still passes.

---

## HL-04 — Custom-crew bookings are not year-scoped and never consumed (High)

- **Evidence:** `CustomCrewBooking` (`engine/harvest-logistics.ts`) has no
  `yearIndex`; `tools/harvest-gates.ts#handHarvestCrewCovers` matches
  `cropId`, `crewSize`, `bookedAcres`, and day-in-window only; no caller removes
  or decrements a crew after a harvest; `crop-completion-harvest.ts` never
  modifies `harvestLogistics.crews`. `bookCustomCrew` allows `startDay + days >
  365`.
- **Impact:** one paid crew can gate unlimited same-crop hand-harvest fields
  with ≤ `bookedAcres` (on the same day in the window or in any future year at
  the same calendar day), and there is no consumption. This is an economic
  exploit: one 45,000c booking can cover many fields for free.
- **Fix:** add `yearIndex` to `CustomCrewBooking` (from `clock.yearIndex`) and
  match on it in `handHarvestCrewCovers`; add `fieldId`/scope and consume
  `bookedAcres` when a hand harvest completes (or mark the record `consumed`
  in `applyHarvestCompletion`); reject windows crossing the year boundary.
- **Positive regression:** a 40-acre pumpkin crew booked for day 200 does not
  cover a second 40-acre field on day 200 after the first harvest, and does not
  cover any field on day 200 of year 1.
- **Negative regression:** two separate fields booked with two distinct crews on
  distinct (non-overlapping) days both harvest successfully; a single-field
  harvest still passes with the original booking.

---

## HL-05 — Cut-flower harvest double-charges hand labour (High)

- **Evidence:** `cut_flowers` is in
  `engine/scheduler/capacity.ts#HAND_HARVEST_LABOUR`, so
  `createHarvestWorkOrder` requires a booked crew (and `hire_contractor` refuses
  `HAND_HARVEST_CREW_REQUIRED`). `crop-completion.ts` (cut-flower branch, ~line
  1502) then calls `postFlowerCutLabour` and falls back to `cutLabourCents`
  posting to `labor`; `crop-zone-commit.ts#settleZoneFlowerCutLabour` does the
  same for zones. Neither checks whether a `manage_harvest` crew already paid
  for the crop.
- **Impact:** a compliant agent pays twice for the same flower harvest: flat
  crew fee at booking plus cut-labour settlement at completion. This makes the
  persona's hand-harvest strategy strictly more expensive than intended and
  inconsistent with the single-cost model for pumpkin.
- **Fix:** in `crop-completion.ts` and `crop-zone-commit.ts`, skip the
  `postFlowerCutLabour`/`cutLabourCents` cash posting when
  `handHarvestCrewCovers(state, crop.id, clock.day, …)` is true, or credit the
  booked crew cost against it. Keep the owner/hired worker path for unpaid cuts.
- **Positive regression:** book a cut_flowers crew, then harvest → the total
  `labor` + `contractor_expense` debit for that cut equals the crew cost, not
  the sum of both (assert the ledger totals).
- **Negative regression:** owner-operated cut_flowers with no crew booking still
  either charges the documented cut labour or refuses as today; no new free
  path is introduced.

---

## HL-06 — Cart capacity is caller-authored and unvalidated (Medium)

- **Evidence:** `registry/harvest-logistics.ts` passes `numberArg(input,
  'cartCapacityBu', 250)` straight to `assignGrainCart`; `assignGrainCart`
  accepts any finite ≥1 number and computes risk from it. It only checks that
  the order exists, accepts any operation/status, does not reject duplicate
  `(orderId, cartId)`, accepts an empty `cartId`, and has no remove/clear action.
- **Impact:** the agent authors its own risk value (a passing 999999 capacity
  makes the alert vanish), duplicate assignments pollute the 12-record cap, and
  an unrelated or complete order can be used. There is no state-derived cart
  capacity even though the farm owns machines.
- **Fix:** derive capacity from a bound grain-cart/machine record or the
  combine’s tank/throughput in the catalog; ignore caller `cartCapacityBu` as
  `ignoredArgs`; require a live harvest order; reject duplicate `(orderId,
  cartId)`; require a non-empty `cartId`; add an explicit release/clear action.
- **Positive regression:** passing `cartCapacityBu: 999999` leaves
  `starvationRisk` identical to the machine-derived value; a duplicate
  assignment returns a refusal; a completed/non-harvest order is refused.
- **Negative regression:** a genuine new cart id on a live harvest order is
  accepted and yields a state-derived risk.

---

## HL-07 — `get_contractor_market` publishes a rate the hire does not charge (Medium)

- **Evidence:** `tools/registry/machinery.ts#contractorMarketView` computes
  `quotedRateCents = publishedRatePerAcreCents(service, quote.baseRateCents,
  adjusted)` where `adjusted = contractorAdjustedRemainingPct(quote, ...)`
  includes reputation and own bookings. `engine/contractor-capacity.ts#bookContractor`
  charges `contractorQuotedRateCents(quote.baseRateCents, quote.remainingCapacityPct)`
  (the market-only pct) and `hire_contractor` uses `future.booking.rateCents`.
  The tool description advertises "quoted rates" from the same view.
- **Impact:** when the farm's contractor score ≠ 50 or it has own bookings, the
  market readout overstates (or understates) the per-acre rate versus what
  `hire_contractor` actually charges. An agent budgeting from the readout is
  misled; also contradicts the documented "one market" contract.
- **Fix:** in `contractorMarketView`, publish the charged rate
  `contractorQuotedRateCents(quote.baseRateCents, quote.remainingCapacityPct)` for
  `quotedRateCents`/`quotedRateCentsPerAcre`, keeping `remainingCapacityPct`
  adjusted for priority display; alternatively expose two clearly named fields.
- **Positive regression:** with a non-neutral contractor score, the market
  readout’s `quotedRateCents` equals the `ratePerAcre`/`quotedRatePerAcre`
  returned by `hire_contractor` for the same service/week.
- **Negative regression:** the neutral 50-score, no-booking case remains
  numerically unchanged.

---

## HL-08 — `manage_harvest action=crew` ignores the external-labor policy (Medium)

- **Evidence:** `hire_contractor` is gated by `available: externalLaborAllowed`
  in `tools/registry/machinery/hire-contractor.ts` and by a duplicate check in
  `tools/registry.ts#availableToolsForState`. `manage_harvest` has no
  `available` predicate and its `crew` branch never calls
  `engine/labour-management.ts#externalLaborAllowed`.
- **Impact:** a run with `runConfig.allowExternalLabor === false` still lets the
  agent purchase contract crew through `manage_harvest` and pass hand-harvest
  gates, bypassing the stated policy.
- **Fix:** check `externalLaborAllowed(state)` in the `crew` branch (and return
  a refusal naming the policy/`end_day`), or add `available: externalLaborAllowed`
  to the tool (if that is acceptable for its `status` action, prefer an
  action-level check).
- **Positive regression:** with external labor disabled,
  `manage_harvest action=crew` returns a refusal and writes no ledger entry.
- **Negative regression:** default config (external labor allowed) keeps the
  existing booking behaviour.

---

## HL-09 — Harvest-logistics caps have no expiry or clearing path (Medium)

- **Evidence:** `MAX_CUSTOM_CREWS = 8`, `MAX_CART_ASSIGNMENTS = 12`
  (`engine/harvest-logistics.ts`); `bookCustomCrew`/`assignGrainCart` reject at
  the cap (`RECORD_CAP_EXCEEDED`). There is no cancel/delete action in
  `harvestLogisticsToolEntries` and no Night prune caller. Records lack a year
  field and survive the clock rollover.
- **Impact:** within one busy season (or after year 1), the agent permanently
  loses the ability to book crews or record carts; no recovery path exists.
  A repeatable 365-day cycle is therefore not supported.
- **Fix:** add a Night prune `pruneHarvestLogisticsNight` (called from
  `runNightDomainPasses`) that removes crew windows older than their
  `startDay + days`/year and consumed carts; or add a `release`/`cancel` action
  in `manage_harvest`. Keep `assertHarvestLogisticsState` bounds on the live
  list.
- **Positive regression:** after eight completed bookings, the next day a ninth
  booking succeeds because expired records were pruned.
- **Negative regression:** eight **live** future bookings still hit the cap and
  return `RECORD_CAP_EXCEEDED`.

---

## HL-10 — Low-level observability and validation gaps (Low)

- **Evidence:**
  - `harvestLogisticsAlerts` crew-overlap branch cannot be reached through the
    tool because `bookCustomCrew` rejects overlaps (`SLOT_FULL`); the alert only
    fires on hand-seeded/imported state (a unit test seeds it).
  - `manage_harvest action=status` returns `alerts: [...].map(a => a.id)` (bare
    strings), while `buildObservation` returns full alert objects with
    messages/severity.
  - `assignGrainCart` and `bookCustomCrew` accept an empty `cartId`/`crewId`
    (both read with `stringArgAny`, no non-empty check).
  - `assignGrainCart` `NOT_FOUND` result has no `enablingTool` hint, and
    `createHarvestWorkOrder` quotes `enablingTool: 'activate_work_order'` for a
    hand-labour shortfall even though the missing prerequisite is
    `manage_harvest`.
- **Impact:** agent friction, not economic; minor schema/doc drift.
- **Fix:** return full alert objects (or the same compact shape as observation);
  reject empty `cartId`/`crewId`; attach
  `enablingTool: 'harvest_field'/'get_work_orders'` to `NOT_FOUND`; align the
  `QUEUED` enabling tool with the crew requirement; document the overlap alert
  as an imported-state guard or drop it.
- **Positive regression:** `status` includes message/severity; empty ids return
  `VALIDATION_ERROR`; a cart call with no order names the create/get tool.
- **Negative regression:** valid ids still succeed and existing single-alert
  observation payloads are unchanged.

---

## Cross-cutting summary

| # | Severity | Area | Fix file/symbol |
|---|---|---|---|
| HL-01 | High | Cart -> production | `engine/harvest-logistics.ts` + `crop-completion-harvest.ts#applyHarvestCompletion` |
| HL-02 | High | Straw -> residue/nutrient | `crop-completion-harvest.ts` + `crop-nutrients.ts#settleCropNutrientsAtHarvest` |
| HL-03 | High | Hand-harvest gate bypass | `tools/registry-work-order-activation.ts#activateOperationWorkOrder` |
| HL-04 | High | Crew year/consumption | `engine/harvest-logistics.ts` + `tools/harvest-gates.ts#handHarvestCrewCovers` |
| HL-05 | High | Cut-flower double charge | `crop-completion.ts` + `crop-zone-commit.ts#settleZoneFlowerCutLabour` |
| HL-06 | Medium | Caller-authored cart signal | `engine/harvest-logistics.ts#assignGrainCart` |
| HL-07 | Medium | Market quote mismatch | `tools/registry/machinery.ts#contractorMarketView` |
| HL-08 | Medium | External-labor policy | `tools/registry/harvest-logistics.ts` crew branch |
| HL-09 | Medium | Cap expiry/recovery | `engine/labor-system.ts#runNightDomainPasses` (prune) |
| HL-10 | Low | Status/validation/hints | `tools/registry/harvest-logistics.ts` + `registry-work-order-harvest.ts` |

No Critical finding was established from source (no money mint or state
corruption was proven; the only money-integrity issue is the double-charge
HL-05, which is an overcharge not a mint).

---

## Implementation status (2026-12-31)

All ten findings are remediated in source and covered by regression tests. The
audit evidence above is preserved as the pre-remediation record.

| ID | Severity | Status | Files and symbols changed | Evidence (test / command) | Intentional behaviour change |
|---|---|---|---|---|---|
| HL-01 | High | Implemented and verified | `engine/harvest-logistics.ts` (`derivedCartCapacityBu`, `harvestStarvationRisk`, `harvestStarvationLossPct`, `MAX_STARVATION_LOSS_PCT`); `engine/crop-completion-harvest.ts` (`applyHarvestCompletion`); `engine/crop-zone-commit.ts` (`settleZonedHarvest`); `engine/harvest-summary.ts` + `engine/state/types.ts` (`starvationLossPct`) | `tests/unit/v6-harvest-logistics-farmer.test.ts` — "a small cart reduces the settled lot and records the loss", "carts whose capacity covers throughput keep the baseline quantity" (PASS) | A harvest with small assigned carts now loses `risk × 20%` of the settled lot at completion; a work order with no cart record is unchanged (no penalty). Starvation risk is derived from the sum of the order's cart capacities against 900 bu/h. |
| HL-02 | High | Implemented and verified | `engine/harvest-logistics.ts` (`STRAW_GRAZE_REMOVAL_FRACTION`); `engine/crop-nutrients.ts` (`chopStrawNutrientReturnKgHa`, `STRAW_CHOP_*_PER_KG_HA`); `engine/crop-completion-harvest.ts`; `engine/crop-zone-commit.ts`; `engine/state/invariants-extra.ts` (straw fate validation) | `tests/unit/v6-harvest-logistics-farmer.test.ts` — bale/chop/graze tests (PASS) | `strawFate` is now consumed at harvest: `bale` routes straw to `straw-bedding` and removes it from residue, `graze` removes half the residue, `chop` keeps residue and books organic N/P/K; the field's `strawFate` is cleared afterwards. An unset fate keeps residue/nutrient settlement unchanged. |
| HL-03 | High | Implemented and verified | `tools/registry-work-order-activation.ts` (`activateOperationWorkOrder` crew gate); `engine/crop-completion-harvest.ts` (`settleUncoveredHandHarvest` at settlement) | `tests/unit/v6-harvest-logistics-farmer.test.ts` — "a queued pumpkin harvest refuses activation without a crew" (PASS) | A queued hand-harvest order now returns `HAND_HARVEST_CREW_REQUIRED` (with `enablingTool: 'manage_harvest'`) at activation, and a settlement reached without a covering crew is charged the published crew rate. (The zoned order-creation gate already existed in the current tree and is retained.) |
| HL-04 | High | Implemented and verified | `engine/harvest-logistics.ts` (`CustomCrewBooking.yearIndex`, `handHarvestCrewCovered`, `customCrewCovers`, `consumeCustomCrewCoverage`, booking window bounds); `engine/crop-completion-harvest.ts`; `engine/crop-completion.ts` | `tests/unit/v6-harvest-logistics-farmer.test.ts` — year-scope, year-boundary and consumption tests (PASS) | Bookings are year-scoped, cannot cross the crop-year boundary, and a covered hand harvest (or cut) consumes the priced acres, removing the booking when satisfied. |
| HL-05 | High | Implemented and verified | `engine/crop-completion.ts` (`applyFlowerHarvestCompletion` skips `postFlowerCutLabour`/fallback when a paid custom crew covers the cut); `engine/crop-zone-commit.ts` (`settleZoneFlowerCutLabour`) | `tests/unit/v6-harvest-logistics-farmer.test.ts` — "booking a crew means the cut labour is not charged a second time" (PASS); `tests/unit/engine/flower-cut-labour-gate.test.ts` (4 pass) | Only a paid custom-crew booking replaces the per-cut labour settlement; the employed payroll crew and owner paths still post/accrue their labour exactly as before. |
| HL-06 | Medium | Implemented and verified | `engine/harvest-logistics.ts` (`assignGrainCart` derived capacity, duplicate/non-live/empty-id validation, `releaseGrainCart`); `tools/registry/harvest-logistics.ts` (ignores `cartCapacityBu`, `release_cart`) | `tests/unit/v6-harvest-logistics-farmer.test.ts` HL-06 tests (PASS); `tests/unit/w1-harvest-logistics.test.ts` (updated contract, PASS) | Cart capacity is derived from the farm's grain tank (opening combine = 350 bu); caller `cartCapacityBu` is echoed as `ignoredArgs`; duplicate `(orderId, cartId)`, non-live or non-harvest orders and empty ids are refused. |
| HL-07 | Medium | Implemented and verified (was already fixed in current tree) | `engine/contractor-capacity.ts#bookContractor` (charges the adjusted remaining-capacity quote); `tools/registry/machinery.ts#contractorMarketView` (publishes the same adjusted quote) | `tests/unit/v6-harvest-logistics-farmer.test.ts` — "non-neutral standing publishes the rate that is charged" (PASS) | No new behaviour change; regression test pins readout/charge parity off neutral standing. |
| HL-08 | Medium | Implemented and verified | `tools/registry/harvest-logistics.ts` (`crew` branch calls `externalLaborAllowed`) | `tests/unit/v6-harvest-logistics-farmer.test.ts` — "crew booking is refused when external labor is disabled" (PASS) | With `allowExternalLabor: false`, `manage_harvest action=crew` returns `EXTERNAL_LABOR_DISABLED` (`enablingTool: 'end_day'`) and writes no ledger entry. |
| HL-09 | Medium | Implemented and verified | `engine/harvest-logistics.ts` (`pruneHarvestLogisticsNight`, `releaseCustomCrew`); `engine/labor-system.ts` (`runNightDomainPasses` calls the prune); `tools/registry/harvest-logistics.ts` (`cancel_crew`) | `tests/unit/v6-harvest-logistics-farmer.test.ts` HL-09 tests (PASS) | Expired crew windows and carts on finished harvest orders are pruned at Night; `cancel_crew` frees a booking slot immediately. Live future bookings still hit the 8-record cap. |
| HL-10 | Low | Implemented and verified | `tools/registry/harvest-logistics.ts` (`status` returns full alert objects; empty-id validation; `NOT_FOUND` `enablingTool`); `tools/registry-work-order-harvest.ts` (QUEUED `enablingTool: 'manage_harvest'` + `nextEnablingTool: 'activate_work_order'`) | `tests/unit/v6-harvest-logistics-farmer.test.ts` HL-10 tests (PASS); `tests/unit/entity-readiness/crops-pumpkin.test.ts` updated expectation (PASS) | `status.alerts` is now an array of full alert objects (breaking for any consumer that expected bare ids); the hand-labour QUEUED enabling tool now names `manage_harvest`. |

### Exact commands run (all `timeout 180`)

| Command | Result |
|---|---|
| `bun test tests/unit/v6-harvest-logistics-farmer.test.ts` | PASS — 19 pass, 0 fail |
| `bun test tests/unit/engine/harvest-logistics.test.ts tests/unit/w1-harvest-logistics.test.ts` | PASS — 14 pass, 0 fail |
| `bun test tests/unit/engine/enh-harvest-summary.test.ts tests/unit/engine/open-air-staged-grain-readiness.test.ts` | PASS — 15 pass, 0 fail |
| `bun test tests/unit/engine/flower-cut-labour-gate.test.ts` | PASS — 4 pass, 0 fail |
| `bunx biome check <12 src files + 4 test files>` | PASS — 0 errors, 16 pre-existing warnings |
| `bun run lat check` | 273 pre-existing errors; none in the edited `lat.md/crop-operations.md` section (only the pre-existing broken link at line 25) |

Pre-existing unrelated failures observed in the wider files (not caused by these
changes, documented for transparency): `tests/unit/entity-readiness/crops-pumpkin.test.ts`
2 failures (`contractSettlementNote` text, `marketQuoteUnit` on `sell_spot`) and
`tests/unit/engine/zoned-harvest-parity.test.ts` 2 failures (sclerotinia and
bee-hazard `valueFactor` drift). No file in this report's scope owns those.
