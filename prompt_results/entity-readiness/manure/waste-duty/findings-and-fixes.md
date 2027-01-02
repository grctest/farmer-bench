# Findings and fixes

Re-derived on 2026-12-29 from the current tree for `prompts/plan-prompt/manure-06-waste-duty.md`.

Method: static source verification. Evidence class `source-verified` only — runtime behaviour was not re-probed.

Ranked: **Critical** (core-loop blocker, state corruption, harness crash or money mint), **High** (advertised capability dead, materially misleading, economically exploitable or major compliance gap), **Medium** (partial mechanic, hidden state or material agent friction), **Low** (localized schema/document/helper drift).

---

## WD-01 — Critical — Spill liability is charged twice and repeats uncapped every Night

- **Where:** `src/farmbench/engine/automation.ts#advanceWasteInspectionNight` (lines ~470-560) + `src/farmbench/engine/waste-system.ts#advanceWasteNightTick` (lines ~536-600).
- **What:** Every Night, `runNightAutomations` (`automation.ts:576`) runs `advanceWasteInspectionNight`, which computes `outcome.liabilityCents = pollutionLiabilityCents({ spillSize, riderActive: false })` and calls `payOrAccrue(..., 'fines', fineCents)` with no once-key and no per-spill/per-tick stamp. In the same Night, `finance-system.ts:190` → `covenantsNight` (`finance/lending-night.ts:237`) runs `advanceWasteNightTick`, which also accrues the same spill through `wasteNightLiabilityAccrualCents` (capped at `WASTE_NIGHT_LIABILITY_CAP_CENTS` per tick, tracked in `programsState.funds['waste_liability_posted:{id}']`). Result: the first Night double-charges, and every subsequent uncontained Night charges the full `spillSize × 500` again forever.
- **Fix:** delete the cash charge from `advanceWasteInspectionNight` and leave only its notice (waste-system owns the liability), or make it read/write the same `wasteLiabilityPostedKey`/`wasteLiabilityStamp` marker and pass `pollutionRiderFor(state)`. Do not charge `outcome.liabilityCents` unchecked.
- **Positive regression:** one reportable spill of quantity 10 → after one Night tick, cumulative `fines` debit equals `min(5000, 50_000)` once (5,000 c), not twice; after N uncontained Nights, cumulative ≤ 5,000 c.
- **Negative regression:** with the spill contained via `contain_spill`, subsequent Night ticks add zero `fines` entries; a non-reportable spill (`quantity < 1`) adds none.

## WD-02 — High — `NOTICE_TO_COMPLY` deadline has no producer

- **Where:** `src/farmbench/engine/waste-system.ts#advanceWasteNightTick` (fine sweep at ~622-673) and `NOTICE_TO_COMPLY_DAYS` (`:45`).
- **What:** `advanceWasteNightTick` looks for a notice with `code === 'NOTICE_TO_COMPLY'` and charges `NOTICE_TO_COMPLY_DAILY_FINE_CENTS` after `noticeToComplyDeadline`. No code path in `src/` ever creates such a notice (only the two unit tests inject one). Therefore the 14-day deadline and its daily fine are unreachable for an agent. (`file_report` also has no `notice_to_comply` branch, so even a notice's `enablingTool: 'file_report'` would not clear it.)
- **Fix:** add a producer, e.g. in `advanceWasteNightTick` (or `compliance.ts#sweepComplianceFilings`): when a reportable spill or missed duty exists without a hearing, emit one `NOTICE_TO_COMPLY` notice (dated, with `enablingTool`) and add a `file_report` branch that marks it complied. Then the existing fine sweep has a live source.
- **Positive regression:** a state with an open reportable spill produces a `NOTICE_TO_COMPLY` notice; after 14 days past it, a night posts `NOTICE_TO_COMPLY_DAILY_FINE_CENTS`; after filing/compliance the fine stops.
- **Negative regression:** no notice → no `NOTICE_FINE`; a notice within the 14-day window → no fine.

## WD-03 — High — Pollution-rider cap is reused per spill, and the automation path ignores it

- **Where:** `src/farmbench/engine/waste-system.ts#pollutionLiabilityCents` (~929-944), `#pollutionRiderFor` (~963), `src/farmbench/engine/automation.ts#advanceWasteInspectionNight`.
- **What:** `pollutionLiabilityCents` computes `Math.max(0, penalty - cap)` with no consumed-cap state. A single premium therefore absorbs the full cap on every spill. `advanceWasteInspectionNight` never reads the rider (`riderActive` omitted → false), so the live automation notice/charge ignores the purchased cover entirely. This is the prompt's noted WD-01 caveat.
- **Fix:** persist remaining cover (e.g. `extendedSystems.pollutionRider.remainingCapCents`) and decrement it when a spill is netted; return the used/remaining cap. Read `pollutionRiderFor(state)` in `advanceWasteInspectionNight` (or let WD-01's single owner do it).
- **Positive regression:** activate a 10,000 c rider, produce two 10,000 c spills → first is absorbed, second is charged (cover consumed once).
- **Negative regression:** an inactive rider (`POLLUTION_RIDER_DEFAULT_CAP_CENTS = 0`) never reduces liability; the premium is posted once on `activate_pollution_rider`.

## WD-04 — High — `waste duty` is not a registered entity

- **Where:** `src/farmbench/engine/manure-storage.ts#MANURE_STORAGE_KINDS` (`:87`), `src/farmbench/engine/waste-system.ts#WASTE_DUTY_REGULATIONS` (`:814`), `src/farmbench/engine/manure-application.ts#MANURE_PROFILE_BANDS` (`:38`).
- **What:** The prompt expects `MANURE_STORAGE_KINDS`/`WASTE_DUTY_REGULATIONS`/`MANURE_PROFILE_BANDS` to "load `waste duty`". None does: `MANURE_STORAGE_KINDS` is pit/lagoon/stockpile; `MANURE_PROFILE_BANDS` has four species profiles; `WASTE_DUTY_REGULATIONS` has 11 keys, none named `waste_duty`. There is no registration tool, no duty capacity and no duty mass record. The actual entity is the static 11-duty `WASTE_DUTY_KINDS` table plus the optional `extendedSystems.waste` record.
- **Fix:** either (a) add an explicit waste-duty record (kind, capacity, last collection) and a `register` path exposed through `manage_manure`/`get_waste_status`, or (b) retarget the prompt entity map / `lat.md` to the existing `WASTE_DUTY_KINDS` + `extendedSystems.waste` seam so the described "facility" is not expected.
- **Positive regression:** if (a), a registered waste-duty record is returned by `get_waste_status` and bounded by a cap; otherwise, a doc/link check resolves the prompt's entity identity to `WASTE_DUTY_KINDS`.
- **Negative regression:** an unknown duty kind is rejected with `VALIDATION_ERROR` and `allowed: [...WASTE_DUTY_KINDS]` (already true for `collect_waste`).

## WD-05 — Medium — Provider schema parity gaps in waste tools

- **Where:** `src/farmbench/tools/registry/operations.ts` (`get_waste_status` ~79, `collect_waste` ~231, `contain_spill` ~402); fallback tables in `src/farmbench/tools/input-schema-fallbacks.ts`.
- **What:** The generated provider schema omits handler-accepted optional arguments: `collect_waste` advertises `collected` but not `duty`/`dutyKind`; `contain_spill` advertises `spillId` but not `dutyKind`/`duty_kind`; `get_waste_status` advertises `day` (from the recorded common key) while the handler returns `VALIDATION_ERROR: {field:'day', reason:'day is read from current farm state'}`.
- **Fix:** add hand-written closed `inputSchema`s (or explicit per-tool fallback entries) for the waste tools matching their handlers, and drop `day` from `get_waste_status`.
- **Positive regression:** a schema-valid `collect_waste { collected: true, duty: 'manure_storage' }` and `contain_spill { spillId, dutyKind: 'used_oil' }` pass validation; `get_waste_status { collectionDay: 3 }` passes.
- **Negative regression:** `get_waste_status { day: 3 }` is rejected at the boundary with `VALIDATION_ERROR` and state unchanged; unknown duty is rejected with the allowed list.

## WD-06 — Medium — "Insufficient spreader capacity" is not modelled

- **Where:** `src/farmbench/tools/registry/manure.ts#applyManure` (~217), `src/farmbench/engine/manure-storage.ts#applyFinishedCompost` (~979).
- **What:** No spreader capacity/availability gate exists on the manure application paths; `apply_manure` returns `laborMachineryAndSpreadingCost: 'not_modeled'`. The prompt asks to enumerate an "insufficient spreader capacity" failure; there is none to reject. Spreader capacity exists only for lime work orders (`registry-work-order-lime.ts`).
- **Fix:** add a spreader capacity check (e.g. a published kg/hour or loads-per-day budget derived from saved spreader equipment) that returns a specific code + enabling tool before touching soil nutrients/records, or document the deliberate omission in `lat.md`.
- **Positive regression:** an application above the spreader budget is refused before `applyNutrients`, state unchanged.
- **Negative regression:** an application within the budget still applies once with the computed efficacy.

## WD-07 — Medium — Dead-stock overdue notice is gated on predation state

- **Where:** `src/farmbench/engine/predation.ts` (~1024-1064) `if (herd.predation === undefined) continue;`, and `src/farmbench/engine/waste-system.ts:688-708`.
- **What:** The `DEAD_STOCK_OVERDUE` notice loop skips any herd without a `predation` record (e.g. a herd never exposed to the predation pass), so a death past the 24–72 h window produces no dedicated notice until the random 3-of-11 inspection sample includes `dead_stock` (22,000 c).
- **Fix:** run the dead-stock gate for every herd with death movements, using `deadStockDeadlineHours(deadStockConditionSeverity(...))` from persisted health, not the predation-only loop.
- **Positive regression:** a herd without a `predation` record with an undisposed death older than the deadline emits `DEAD_STOCK_OVERDUE` with `enablingTool`.
- **Negative regression:** a herd with a matching `dispose` task emits no overdue notice; disposing clears it.

## WD-08 — Medium — Duplicate `WASTE_INSPECTION` notices

- **Where:** `src/farmbench/engine/waste-system.ts` inspection block (~679-745) and `src/farmbench/engine/automation.ts#advanceWasteInspectionNight` (~550-560).
- **What:** When both systems fire on the same Night, both build `NOTICE-WASTE-INSPECTION-${yearIndex}-${day}`; `uniqueNoticeId` turns the second into a suffixed duplicate id, so the observation carries two inspection notices for the same day.
- **Fix:** give the two paths distinct, non-overlapping codes (e.g. `WASTE_INSPECTION` from waste-system only; automation emits a `WASTE_AUTOMATION_CHECK` or suppresses when a notice id exists) or dedupe by a shared per-day stamp.
- **Positive regression:** one Night with an uncontained spill yields one `WASTE_INSPECTION` notice.
- **Negative regression:** a clean Night yields none.

## WD-09 — Low — Documented helpers with no live caller

- **Where:** `src/farmbench/engine/waste-system.ts#nextCollectionDay` (`:148`), `#wasteDutyTotalCents` (`:477`), `#expiredProductApplied` (`:408`).
- **What:** These are exported and re-exported (`public/engine.ts`, `public/engine-operations.ts`) but have no caller under `src/`. A helper without a live caller is not an implemented loop.
- **Fix:** wire them to a live surface (e.g. `nextCollectionDay` into `get_waste_status` schedule projection; `wasteDutyTotalCents` into an `apply/cost` quote; `expiredProductApplied` into an input-expiry check) or remove the re-export and mark them advisory in `lat.md`.
- **Positive regression:** if wired, the named read/tool returns the derived value and any failing case produces a specific code.
- **Negative regression:** the helper cannot change settlement/cash by itself; no state write occurs from a read.

## WD-10 — Low — Waste state is lazily created

- **Where:** `src/farmbench/engine/waste-system.ts:487` (`extendedSystems?.waste` early return), `tools/registry/operations.ts` `collect_waste`/`record_spill`, `engine/water-operations.ts:1067`, `engine/crop-haul.ts:146,171`.
- **What:** A fresh run has no `extendedSystems.waste`; both Night writers no-op and `get_waste_status` has no `lastCollectionDay` until the agent calls `record_spill`/`collect_waste` or a burst/haul spill creates it.
- **Fix (document or seed):** create an empty waste record at run opening (or document that the first collection establishes the schedule).
- **Positive regression:** a fresh run's `get_waste_status` returns a documented default due day with `collectionDaySource: 'published_interval'` (already true) and `extendedSystems.waste` is initialized if intended.
- **Negative regression:** uninitialised state does not throw and the Night tick is a no-op.

---

## Notes

- Prior report contents were replaced: this run re-derives findings from the current tree only.
- Runtime probes (fixed-seed dispatcher runs) were not performed in this pass, so no finding is claimed as runtime-probed.
- Cross-checked against the prompt's current implementation notes: `advanceWasteNightTick` live from `finance-system.ts`, `pollutionRiderPremiumCents`/`activatePollutionRider` live, `manureStorageSafe`/`manureReconciliation` live, and WD-01's rider-cap caveat are all confirmed from source.

---

## Implementation status (2027-01-02)

Every finding below was re-checked against the current tree, fixed at the root cause where still open, and verified with targeted tests. New regression coverage lives in `tests/unit/entity-readiness/waste-duty.test.ts` (9 named tests, all passing) plus the updated `tests/unit/waste-spill-liability-accrual.test.ts`.

| ID | Severity | Status | Files / symbols changed | Evidence |
|---|---|---|---|---|
| WD-01 | Critical | Implemented and verified (fixed in tree before this pass) | `src/farmbench/engine/automation.ts` no longer has `advanceWasteInspectionNight`; the only Night liability writer is `src/farmbench/engine/waste-system.ts#advanceWasteNightTick` using `wasteLiabilityPostedKey`/`wasteLiabilityStamp` and `wasteNightLiabilityAccrualCents` | `waste-duty.test.ts` "WD-01 a spill penalty posts once and never repeats on later nights" (10-unit spill = 5,000c once, second Night 0c, one `SPILL_PENALTY` notice); `waste-spill-liability-accrual.test.ts` (2 pass) |
| WD-02 | High | Implemented and verified | `src/farmbench/engine/waste-system.ts#advanceWasteNightTick` emits a dated `NOTICE_TO_COMPLY` once per crop year for a missed duty (producer was added in-tree by the concurrent stockpile work) and the fine sweep is now year-aware and skips complied notices via `noticeToComplyComplyKey`; `src/farmbench/tools/registry/compliance.ts#file_report` adds `report_type=notice_to_comply` filing (optional `noticeId`) | `waste-duty.test.ts` "WD-02 an overdue notice-to-comply fines once and file_report stops it" (notice issued, day-16 `NOTICE_FINE` 500c, `file_report` OK, day-17 no fine) |
| WD-03 | High | Implemented and verified | `src/farmbench/engine/waste-system.ts` `ExtendedSystemsState.pollutionRider.remainingCapCents`, `wasteLiabilityCoverKey`, `activatePollutionRider` (initialises remaining cap), `pollutionRiderFor` (returns `remainingCapCents`), `advanceWasteNightTick` consumes cover once per spill and persists the remaining cap; preview reads (`operations.ts`, inspection block) use the remaining cap | `waste-duty.test.ts` "WD-03 one rider cap is consumed once across spills" (10,000c cap; spill A 10,000c absorbed, spill B 10,000c charged; remaining cap 0; cover keys stamped) |
| WD-04 | High | Implemented and verified (doc retarget + state exposure) | New `src/farmbench/engine/waste-system.ts#wasteDutySummary` publishes the `waste_duty` identity, 11/12-duty catalogue, 500c spill base, cadence/deadline constants, state-derived default duty, due date and open spills; wired into `src/farmbench/tools/registry/operations.ts#get_waste_status`, `src/farmbench/tools/registry/manure-storage.ts#manage_manure status`, `src/farmbench/tools/registry/compliance.ts#get_mmp_status` and `src/farmbench/engine/observe.ts#manureReadinessObservation`; `lat.md/environmental-systems.md` retargets the entity identity to `WASTE_DUTY_KINDS` + `extendedSystems.waste` (a published duty catalogue, not a storage facility kind) | `waste-duty.test.ts` "WD-04 every read surface exposes the waste duty identity from state" (`get_waste_status`, `manage_manure status`, `get_mmp_status`, `get_observation` all expose the identity/duties) |
| WD-05 | Medium | Implemented and verified | `src/farmbench/tools/input-schema-fallbacks.ts` `TOOL_ARG_KEYS_BY_NAME`: `collect_waste` now records `duty`/`dutyKind`, `contain_spill` records `dutyKind`/`duty_kind`, `file_report` records `noticeId`/`notice_id`; `get_waste_status` already omits the rejected `day` from its generated read schema | `waste-duty.test.ts` "WD-05 waste tool schemas admit duty selectors" (`collect_waste {duty:'manure_storage'}` OK, `contain_spill {dutyKind:'used_oil'}` OK, `get_waste_status {day:3}` → `VALIDATION_ERROR`) |
| WD-06 | Medium | Implemented and verified (fixed in tree before this pass) | `src/farmbench/tools/registry/manure.ts#hasManureSpreader` gate returning `INSUFFICIENT_CAPACITY` on `apply_manure`; `MANURE_SPREAD_COST_CENTS_PER_ACRE` posts the spread cost; `applyFinishedCompost` shares the same spreader gate | Existing `LAG-05` and `PIT-04` regressions in `tests/unit/entity-readiness/manure-lagoon.test.ts` and `manure-pit.test.ts` (both pass) |
| WD-07 | Medium | Implemented and verified (fixed in tree before this pass) | `src/farmbench/engine/predation.ts#advancePredationNight` runs the dead-stock gate over every herd after the predation loop (no `herd.predation !== undefined` gate on the notice) | `waste-duty.test.ts` "WD-07 a herd without predation state still raises DEAD_STOCK_OVERDUE" |
| WD-08 | Medium | Implemented and verified (fixed in tree before this pass) | Only `waste-system.ts#advanceWasteNightTick` emits `WASTE_INSPECTION`; the automation inspection path was removed | `waste-duty.test.ts` "WD-08 one Night emits a single WASTE_INSPECTION notice" |
| WD-09 | Low | Implemented and verified | `nextCollectionDay` and `wasteDutyTotalCents` wired into `get_waste_status` data (`nextCollectionDay`, `dutyCatalogueTotalCents`) and `wasteDutySummary`; `expiredProductApplied` wired into `src/farmbench/engine/nutrient-timing.ts#isFertilizerProductExpired` | `waste-duty.test.ts` "WD-09 collection and expiry helpers are wired to live reads" |
| WD-10 | Low | Implemented and verified (fixed in tree before this pass) | `src/farmbench/engine/scenario.ts#buildStartingState` seeds `extendedSystems.waste = { spills: [] }` so a fresh farm's Night waste tick is live | `waste-duty.test.ts` "WD-10 a fresh run has a seeded waste seam" |
| ORCH-01 | High | Implemented and verified (orchestrator finding) | `src/farmbench/engine/waste-system.ts#advanceWasteNightTick` records the duty charged by the missed-pickup block (`missedPickupDutyCharged`) and the inspection loop skips charging the same duty kind in the same Night | `manure-lagoon.test.ts -t "full lagoon defaults"` passes; full `manure-lagoon.test.ts` 16 pass / 0 fail (one 8,000c charge per missed pickup) |

### Verification commands and results

- `bun test tests/unit/entity-readiness/waste-duty.test.ts` → **9 pass / 0 fail**
- `bun test tests/unit/waste-spill-liability-accrual.test.ts` → **2 pass / 0 fail**
- `bun test tests/unit/entity-readiness/manure-lagoon.test.ts` → **16 pass / 0 fail**
- `bun test tests/unit/entity-readiness/manure-pit.test.ts tests/unit/entity-readiness/manure-management-plan.test.ts tests/unit/engine/compost-windrow-readiness.test.ts` → **37 pass / 0 fail**
- `bun test tests/unit/waste-collection-year-aware.test.ts tests/unit/final-pest-manure-waste.test.ts` → pass (when run together with `manure-fixes-settlement.test.ts`, that file has 2 pre-existing `INVARIANT_VIOLATION` failures caused by concurrent tree changes in unrelated herd housing invariants, reproduced without this report's paths)
- `bunx biome check <touched files>` → 0 errors, 5 pre-existing warnings
- `bun run types` → started; see `verification.md` for status (environment-limited / concurrent-tree noise if it did not finish)

### Intentional behaviour changes

- `file_report` now accepts `report_type=notice_to_comply` (optional `noticeId`/`notice_id`) and marks the notice complied; a complied notice stops the daily overdue fine and allows a new notice to be issued for a later missed duty in the same crop year.
- The notice-to-comply fine sweep is year-aware (absolute crop-day ordinal), so a notice issued near the year boundary still fines after its 14-day deadline.
- A pollution rider's cover is consumed once per spill (`wasteLiabilityCoverKey`) instead of re-subtracting the full cap on every spill; `pollutionRiderFor` now reports `remainingCapCents`.
- A missed waste pickup and the nightly inspection pass can no longer charge the same duty kind twice in one Night.
- `collect_waste` schema now advertises `duty`/`dutyKind`, `contain_spill` advertises `dutyKind`/`duty_kind`; `get_waste_status` no longer advertises the rejected `day`.
- `get_waste_status`, `manage_manure status`, `get_mmp_status` and observation now include the `wasteDuty` summary (and `get_waste_status` also returns `nextCollectionDay` and `dutyCatalogueTotalCents`).

### Reference/golden artifacts

These behaviour changes alter read payloads (`get_waste_status`, `manage_manure status`, `get_mmp_status`, observation `manureReadiness`/`waste`) and fine/cover settlement. Any golden/reference artifact capturing those payloads or a year with spill/notice activity is stale relative to this tree: `docs/reference/tools/operations.json` and `docs/reference/scripted-year-baseline.json` in particular were not regenerated (per instructions). Comparisons should be re-baselined before treating them as regressions.
