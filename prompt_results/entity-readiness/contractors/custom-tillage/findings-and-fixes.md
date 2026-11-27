# Findings and fixes — `till` custom hire

All findings are **source-verified** from current `src/` at the cited file:line. No dispatcher probe was run; no runtime success is claimed. `committed-artifact` labels only support design intent, never current status.

Counts: **Critical 0 · High 5 · Medium 8 · Low 4** (17 total).

One verdict: **Partially functional**. Technical support: **Partially functional**. Economic viability: **Not verifiable**.

| ID | Severity | Title |
|---|---|---|
| CT-01 | High | No-till / strip-till refusal bypassed on the contractor hire path |
| CT-02 | High | Honoured future bookings never earn `+2` standing |
| CT-03 | High | Trafficability / frozen-ground gate bypassed on the contractor hire path |
| CT-04 | High | `tiling` drainage installation is executed as a `till` field pass |
| CT-05 | Medium | `nextAvailableWeek` / 9-week scan does not test crew-day fit or trafficability |
| CT-06 | Medium | `hire_contractor` exported schema has no required service or field |
| CT-07 | Medium | `cancel_contractor_booking` `booking_id` alias is not provider-expressible |
| CT-08 | Low | `CONTRACTOR_RATE_CEILING_MULTIPLE` is unused; dead cancellation-penalty field |
| CT-09 | Medium | Reputation factor can inflate bookable crew-days above the physical pool |
| CT-10 | Medium | 9-week horizon not enforced; `startDay` accepts any day 1..365 |
| CT-11 | Medium | Observation omits booking field/crew-days/rate and next-action alerts |
| CT-12 | Medium | 8-week quote surface absent from `buildObservation` |
| CT-13 | Low | `get_contractor_market` publishes raw quotes while settlement uses adjusted rate |
| CT-14 | Medium | Booked acres are not persisted; completion applies the whole field's acres |
| CT-15 | Low | `contractorSource` lives on `get_competitors`, not `get_shared_market` |
| CT-16 | High | Non-integer `acres` is accepted, producing fractional cash or a harness fault |
| CT-17 | Low | Owned-machine wear and fuel charged to a hired crew |

---

## CT-01 — High — No-till / strip-till refusal bypassed

- **Reality (source-verified):** The work-order tool refuses `till` on `no_till`/`strip_till` fields with `TILLAGE_SYSTEM_CONFLICT` (`src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder` :203-213; `src/farmbench/engine/tillage-policy.ts#TILLAGE_FORBIDDEN_OPERATIONS` :75-83), but `hire_contractor` builds a synthetic complete `till` order and calls `applyFieldOperationCompletion` directly (`src/farmbench/tools/registry/machinery.ts#hire_contractor` :1283-1309). That handler scales by `tillagePolicyFor(field)` but never refuses (`src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion` :1091-1180), so residue/compaction/soil change and cash/`+2` post on a no-till field. The bookOnly Night path has the same gap (`src/farmbench/engine/coop-system.ts#contractorBookingFieldEffect` :389-397). `assertTillageState` only checks pending orders (`src/farmbench/engine/state/invariants-extra.ts` :1432-1445), so the completed order is not caught.
- **Fix:** In `machinery.ts#hire_contractor`, immediately after field lookup (:994-1000) call `tillageSystemForbids(field, 'till')` and return `{ code: 'TILLAGE_SYSTEM_CONFLICT', data: { fieldId, tillageSystem, reason: tillageConflictReason(field,'till'), enablingTool: 'set_tillage_system' } }` before any booking/ledger mutation; import both symbols from `engine/tillage-policy.ts`. In `coop-system.ts#contractorBookingFieldEffect` (:389) apply the same guard and, when refused, skip the field effect and emit a `CONTRACTOR_TILLAGE_CONFLICT` notice instead of charging. Keep work-order behavior unchanged.
- **Positive regression:** `tillageSystem:'no_till'` + `hire_contractor service:'till'` → `TILLAGE_SYSTEM_CONFLICT`, state hash unchanged, no ledger posting, no residue/compaction change, score unchanged. Conventional field → till completes and effects persist.
- **Negative regression:** With the fix removed, the no-till hire posts `contractor_expense` and changes `field.residueKgHa`/`compaction`; the test must fail.

## CT-02 — High — Honoured future bookings never earn `+2` standing

- **Reality (source-verified):** Immediate hire calls `adjustReputation(COUNTERPARTY.contractor, +2, 'contractor job honoured')` (`machinery.ts#hire_contractor` :1392-1406). Night settlement of a `contractor_booking` posts cash and field effect but contains no `adjustReputation` (`src/farmbench/engine/coop-system.ts#settleDueContractorBookings` :402-515), so the spec'd booking path—the one with the 25% term—never improves standing. Expiry also gives no penalty or standing change (:425-447).
- **Fix:** In `coop-system.ts#settleDueContractorBookings`, after the successful posting (:480-500), set `next = adjustReputation(next, COUNTERPARTY.contractor, 2, 'contractor job honoured', clock)` (guard with the existing `NOTICE-CONTRACTOR-BOOKING-${item.id}` idempotency key) and import `adjustReputation`/`COUNTERPARTY` from `engine/reputation.ts`.
- **Positive regression:** Book a `till` window, advance to due day with cash → notice `CONTRACTOR_BOOKING_SETTLED`, score +2 exactly once, next `get_contractor_market` quote reflects the higher score.
- **Negative regression:** Cancel before due → score −3 and 25% penalty, no +2; expire → notice `CONTRACTOR_BOOKING_EXPIRED`, no score change.

## CT-03 — High — Trafficability / frozen-ground gate bypassed

- **Reality (source-verified):** `get_machinery_status` computes `freezing` and trafficability-adjacent weather for display only (`machinery.ts` :192-204). The immediate hire (:1283-1309) and Night booking effect (`coop-system.ts#contractorBookingFieldEffect` :389-397) call `applyFieldOperationCompletion` without consulting `src/farmbench/engine/soil.ts#isTrafficable` or `#soilTrafficabilityReason`; the work-order scheduler path does gate on trafficability. A paid hire on frozen/untrafficable ground still changes residue/compaction and posts cash.
- **Fix:** At both contractor completion boundaries, resolve weather via `weatherForRunDay` and check `isTrafficable(field.soil, weather)`; on failure return `FIELD_NOT_TRAFFICABLE` (immediate) with `enablingTool: 'rest_until_fit'` / `set_drainage_outlet`, or defer the Night booking with `CONTRACTOR_BOOKING_DEFERRED` and a fit-day notice. Reuse `soil.ts#soilTrafficabilityReason` in the message; do not charge or mutate fields on refusal.
- **Positive regression:** Frozen day (`tMinC`/`tMaxC` below 2 °C) → `FIELD_NOT_TRAFFICABLE`, no charge/field change; fit day → pass completes.
- **Negative regression:** With the guard removed, frozen-field hire still posts `contractor_expense` and stamps `lastTillageDay`; test must fail.

## CT-04 — High — `tiling` drainage executed as a `till` pass

- **Reality (source-verified):** `opMap` maps `tiling: 'till'` (`machinery.ts` :1224-1235) and `contractorBookingWorkOrder` maps `service === 'till' || service === 'tiling'` to `till` (`coop-system.ts` :287-295). Both routes call `applyFieldOperationCompletion`, so a 12000¢/acre drainage hire performs residue/compaction tillage instead of tile work; the prompt and `lat.md` require the two services stay distinct.
- **Fix:** Change `machinery.ts#hire_contractor` `opMap.tiling` to a drainage operation (e.g. `repair_tile`) routed through `src/farmbench/engine/crop-operations.ts#applyTileRepairCompletion` / `src/farmbench/engine/tile-drainage.ts#installTile`, or return `ENABLING_TOOL_REQUIRED` with the tile-installation tool. In `coop-system.ts#contractorBookingWorkOrder` treat `tiling` separately and skip the `till` branch of `contractorBookingFieldEffect`.
- **Positive regression:** `service:'tiling'` produces a drainage/tile state change, not `residueKgHa`/`compaction`; `service:'till'` still produces a till pass.
- **Negative regression:** Mapping `tiling` back to `'till'` reintroduces residue loss on a drainage hire; test must fail.

## CT-05 — Medium — `nextAvailableWeek` does not test crew-day fit or trafficability

- **Reality (source-verified):** `src/farmbench/engine/contractor-capacity.ts#nextWeekWithCapacity` :184-186 returns the first week with `remainingPct > 0`, regardless of the requested crew size; `bookContractor`'s failure branch uses a stricter `candidateAvailable >= crewDays` test (:303-311). `get_machinery_status` and `get_contractor_market` publish the loose hint (:219, :860-862), and neither tests trafficability.
- **Fix:** Add `nextWeekWithCapacityFor(remainingPctByWeek, fromWeek, crewDays)` to `contractor-capacity.ts` using `Math.floor(pct/100*pool) >= crewDays`, and have both market reads and `bookContractor`'s failure branch call it with the context's crew-days; expose `weeks` with `availableCrewDays` and a `trafficable` flag from state/weather so the hint is actionable.
- **Positive regression:** A week with 0.4 crew-days left is skipped; `nextAvailableWeek` points to a week that a retry books successfully.
- **Negative regression:** A booking retry at the advertised week still fails with `CONTRACTOR_UNAVAILABLE`; test must fail.

## CT-06 — Medium — `hire_contractor` schema has no required service or field

- **Reality (source-verified):** `src/farmbench/tools/registry.ts#REQUIRED_TOOL_ARGS` :259-313 has no `hire_contractor` entry. The handler defaults `service`/`fieldId` to `''` (`machinery.ts` :896-899) and falls into the legacy acres+rate cash sink (:900-952), so a provider can call the tool with `{}` and get only a generic `VALIDATION_ERROR`.
- **Fix:** Add `hire_contractor: [['service','operation'], ['fieldId','field_id']]` to `REQUIRED_TOOL_ARGS` in `registry.ts` (the `withRequiredArgs` helper at :351-375 will project the alternatives into both provider and validation schemas), and move the legacy cash-sink to its own explicitly named tool or gate it behind a `legacyCashHire: true` alternative.
- **Positive regression:** A call without service/field fails schema validation with a named required-alternative issue; a valid `service:'till'`, `fieldId` call reaches the handler.
- **Negative regression:** Empty args still reach the legacy ledger branch; test must fail.

## CT-07 — Medium — `booking_id` alias is not provider-expressible

- **Reality (source-verified):** `machinery.ts#cancel_contractor_booking` accepts `bookingId`, `booking_id` or `id` (:1439), but `input-schema-fallbacks.json#tools.cancel_contractor_booking` lists only `bookingId`, and `src/farmbench/tools/registry-types.ts#TOOL_ARG_ALIASES` :206-269 has no `booking_id` mapping. A provider sending the snake alias is rejected before the handler.
- **Fix:** Add `booking_id: 'bookingId'` to `TOOL_ARG_ALIASES` in `registry-types.ts` and add `booking_id` to the `cancel_contractor_booking` key list in `input-schema-fallbacks.json` (regenerate both fallback artifacts together per the file's header).
- **Positive regression:** `{booking_id: 'CONTRACTOR-till-120-1'}` cancels and returns `bookingId`; `{bookingId: ...}` still works.
- **Negative regression:** Snake-alias call returns `VALIDATION_ERROR` at the dispatcher; test must fail.

## CT-08 — Low — Unused ceiling constant and dead cancellation field

- **Reality (source-verified):** `src/farmbench/engine/contractor-capacity.ts#CONTRACTOR_RATE_CEILING_MULTIPLE` :68 is exported but never imported; `src/farmbench/engine/commercial-helpers.ts#contractorRate` :17 hardcodes `baseCents * 2.5`. `contractor-capacity.ts#bookContractor` :296 stores `cancellationPenaltyCents(rateCents, crewDays)` on the booking object, but no caller reads it (the tool uses `cancellationPenaltyFromCostCents(lockedCostCents)` at `machinery.ts` :1188).
- **Fix:** Move the ceiling constant into a dependency-free constants module imported by both `commercial-helpers.ts` and `contractor-capacity.ts` (avoids the existing import cycle), and delete the unused `cancellationPenaltyCents` field from `ContractorBooking` or compute it from `ratePerAcre × acres`.
- **Positive regression:** Changing the exported ceiling changes the charged rate cap; booking result no longer carries an inconsistent penalty.
- **Negative regression:** Default curve still yields 6250¢/acre at 0% remaining; default 25% penalty unchanged.

## CT-09 — Medium — Reputation inflates bookable crew-days above the physical pool

- **Reality (source-verified):** `contractor-capacity.ts#contractorAdjustedRemainingPct` :327-340 multiplies remaining pct by `0.8 + score/250`; `#bookContractor` converts that pct back into crew-days with `Math.floor(pct/100*pool)` (:280-283). A score of 100 (×1.2) can therefore book more crew-days than physically remain, contradicting the "physical pool that cannot be bought away" contract.
- **Fix:** Keep the reputation factor for price/reliability only, or clamp adjusted remaining pct to the physical remaining pct before converting to crew-days; document the intended semantic in `lat.md/machinery-labor.md#Contractor capacity`.
- **Positive regression:** With score 100 and half the pool already booked, `bookContractor` cannot reserve more than the physical remainder.
- **Negative regression:** Score 0 still reduces capacity (×0.8) and score 50 is neutral.

## CT-10 — Medium — 9-week horizon not enforced

- **Reality (source-verified):** `machinery.ts#hire_contractor` validates `startDay` only as 1..365 (:1033-1046) and calls `bookContractor` directly for that week (:1093-1099). The 9-week scan exists only on the failure branch (:303-311). An agent can book a window far beyond the advertised 9 weeks.
- **Fix:** In `machinery.ts#hire_contractor`, compute `currentWeek = Math.floor((state.clock.day-1)/7)` and reject `startWeek > currentWeek + 8` with `CONTRACTOR_UNAVAILABLE` plus `nextAvailableWeek` derived from the 9-week scan.
- **Positive regression:** `startDay` beyond `currentWeek+8` is refused with a rebooking hint; day within 9 weeks books.
- **Negative regression:** Far-future booking still succeeds; test must fail.

## CT-11 — Medium — Observation omits booking detail and next-action alerts

- **Reality (source-verified):** `src/farmbench/engine/observe-views.ts` :2372-2384 exposes booking `id`, `kind`, `dueDay`, `dueYearIndex`, `amountCents` only; no service, field, crew-days, quoted rate, or status. `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool` has no contractor-specific entry, and `src/farmbench/engine/profit-opportunities.ts#custom_capacity` :296-301 offers only a generic label.
- **Fix:** Extend the `contractor` observation block (`observe.ts#Observation.contractor` :1503-1513 and `observe-views.ts` :2372-2384) with `service`, `fieldId`, `crewDays`, `quotedRatePerAcre`, `weekIndex`, `status`; add alerts with `enablingTool` values `cancel_contractor_booking` (due/locked), `hire_contractor` (rebook), and `set_tillage_system` (conflict).
- **Positive regression:** After a `till` booking, the observation names the field/week/rate and the next tool; after settlement it disappears with a settled notice.
- **Negative regression:** Observation still shows only an opaque id; test must fail.

## CT-12 — Medium — 8-week quotes absent from `buildObservation`

- **Reality (source-verified):** The 8-week quote table exists only in the two read tools (`machinery.ts` :221-233, :870-880); `src/farmbench/engine/observe.ts#Observation` has no quotes field (:1503-1513, :1700-1830). An agent that reads only the daily observation cannot see booked share/remaining crew-days.
- **Fix:** Add a bounded `contractor.quotes` projection (8 weeks for `till`, with `remainingCapacityPct`, `quotedRateCents`, `nextAvailableWeek`, `contractorSource`) to `buildObservation`, reusing `contractorWeekQuote` and `contractorContext` so there is one source of truth.
- **Positive regression:** Observation carries the same 8-week numbers as `get_machinery_status` for the same seed/state.
- **Negative regression:** The two surfaces disagree; test must fail.

## CT-13 — Low — `get_contractor_market` publishes raw rates

- **Reality (source-verified):** `machinery.ts#get_contractor_market` :857-861 uses raw `contractorWeekQuote`, while `#get_machinery_status` :214-227 uses `contractorAdjustedRemainingPct` and `getCounterpartyReputation`. `bookContractor` charges the adjusted rate (:279-287). A score ≠ 50 therefore makes the two reads disagree with settlement.
- **Fix:** Have `get_contractor_market` compute weeks with `contractorAdjustedRemainingPct(quote, contractorContext(state, service, week))`, and publish both raw pool and adjusted rate with an explicit `reputationAdjusted: true` flag.
- **Positive regression:** Both reads and the booking result quote the same rate for a given state.
- **Negative regression:** `get_contractor_market` still quotes the neutral rate for a blacklisted farm; test must fail.

## CT-14 — Medium — Booked acres not persisted; completion applies whole-field acres

- **Reality (source-verified):** The booking item stores `productId` (service), `supplierId` (fieldId), `quantity` (crewDays), `amountCents` (locked cost) and `dueDay` (week), but no `acres` (`machinery.ts` :1149-1159). Night settlement builds the work order with `field.acres` (`coop-system.ts#contractorBookingFieldEffect` :342-345, :390-394), and the immediate path likewise uses `field.acres` in the synthetic order (:1290-1291) even when the caller booked fewer acres.
- **Fix:** Persist `acres` on the `contractor_booking` scheduled item (extend `ScheduledItemState` with a bounded `acres` field and its invariant), pass that value into `contractorBookingWorkOrder` in `coop-system.ts#contractorBookingFieldEffect`, and use the caller's `acres` in the immediate synthetic order.
- **Positive regression:** Booking 4 acres of a 20-acre field tills exactly 4 acres of effect and charges `rate × 4` at Night/now.
- **Negative regression:** A 4-acre booking still changes all 20 acres; test must fail.

## CT-15 — Low — `contractorSource` tool naming

- **Reality (source-verified):** `contractorSource` (`npc_arena`/`seeded_regional_market`) is emitted only by `get_competitors` (`src/farmbench/tools/registry/advanced-systems.ts#competitorsTool` :1808-1811). `get_shared_market` (`src/farmbench/tools/registry/foundation.ts#sharedMarketReport` :612-620) publishes shared-market ids and competitor rows but no contractor source or capacity.
- **Fix:** Add `contractorSource` and one-week `contractorCapacity` via `contractorWeekQuote` to `sharedMarketReport` in `foundation.ts`, sourced from the same competitor-arena predicate used by `advanced-systems.ts`.
- **Positive regression:** `get_shared_market` returns the same source label as `get_competitors`.
- **Negative regression:** An agent restricted to `get_shared_market` cannot discover the market authority; test must fail.

## CT-16 — High — Non-integer `acres` accepted

- **Reality (source-verified):** `machinery.ts#hire_contractor` validates `acres` with only `typeof number`, `> 0`, `<= field.acres` (:1001-1009); no `Number.isSafeInteger` guard, unlike the legacy cash-sink branch (:904-908). Fractional acres flow into `lockedCostCents = ratePerAcre * acres` (:1130, :1213), which `src/farmbench/engine/ledger.ts#validateEntries` :402-405 can reject with a `TypeError` (classified as `HARNESS_ERROR`, `dispatcher.ts#invokeToolCore` :1390-1406), or produce a non-integer cash balance rejected by `src/farmbench/engine/state/invariants.ts` :967-968 on the next tick.
- **Fix:** In `machinery.ts#hire_contractor` add `!Number.isSafeInteger(acres)` to the acres rejection at :1003, returning `VALIDATION_ERROR` with `{ field:'acres', reason:'acres must be a positive safe integer', max: field.acres }`. Apply to both bookOnly and immediate branches (they share the check).
- **Positive regression:** `acres: 1.5` → `VALIDATION_ERROR`, state hash unchanged; `acres: 4` books and charges integer cash.
- **Negative regression:** Fractional acres still reach `postLedgerEntry` and either throw or write non-integer cash; test must fail.

## CT-17 — Low — Owned-machine wear and fuel charged to a hired crew

- **Reality (source-verified):** After a successful hire, `machinery.ts#hire_contractor` picks any serviceable owned machine (:1330-1337), applies `applyMachineWear` (:1344-1350) and posts a separate `fuel` expense (:1355-1367), even though the synthetic order binds `machineId:'CONTRACTOR'` (:1375) and crew fatigue is explicitly excluded for `CONTRACTOR` (`labor-system.ts#createLaborSystem` :641). Hired capacity is supposed to substitute for an unavailable owned tractor/operator.
- **Fix:** Gate the wear/fuel block on an explicit `useOwnedMachine: true` argument (or only when the agent supplied a `machineId`); otherwise leave `machinery` and `fuel` untouched for a pure crew hire.
- **Positive regression:** A pure `till` hire with no `machineId` leaves owned machines and fuel ledger unchanged; `useOwnedMachine: true` still charges wear/fuel.
- **Negative regression:** A hired-crew job still wears a serviceable owned tractor; test must fail.
