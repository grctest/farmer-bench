# Findings and fixes

**Persona:** harvest-operations coordinator · **Run record:** seed = not run (source-only; no dispatcher probe authorized) · rulesetId = `realism_v1` · opening scenario = `standard` · horizon = 365 days (1,460 ticks).

Every finding below is **source-verified** against current source unless it says otherwise. Prior ids (`V33-01`, `V33-02`, `V33-03`) are historical pointers only; each status was re-derived. Severity: **Critical** = core-loop blocker, state corruption, harness crash or money mint; **High** = advertised capability dead, materially misleading, economically exploitable or major compliance gap; **Medium** = partial mechanic, hidden state or material agent friction; **Low** = localized schema/document/helper drift.

## Summary

| Id | Severity | Prior | Title |
| --- | --- | --- | --- |
| [HLF-01](#hlf-01) | Critical | — | Fixed contractor completion order id mints duplicate inventory lot ids |
| [HLF-02](#hlf-02) | High | V33-01 | Cart starvation is alert-only with caller-authored capacity |
| [HLF-03](#hlf-03) | High | V33-03 | Straw fate is persisted and displayed but never consumed |
| [HLF-04](#hlf-04) | High | — | Exported `manage_harvest` schema omits four handler arguments |
| [HLF-05](#hlf-05) | High | — | Custom-crew records are year-blind, never released and lifetime-capped |
| [HLF-06](#hlf-06) | High | — | Hand-harvest crew coverage ignores booked acres |
| [HLF-07](#hlf-07) | Medium | — | Flower hand-harvest requirement is charged twice |
| [HLF-08](#hlf-08) | Medium | — | Next-year contractor bookings bypass pool, horizon and overlap checks |
| [HLF-09](#hlf-09) | Medium | — | Cart records accept any order, duplicates and empty ids, and never retire |
| [HLF-10](#hlf-10) | Medium | — | Harvest-logistics alerts are cart-only and carry no enabling tool |
| [HLF-11](#hlf-11) | Medium | — | `manage_harvest crew` bypasses the contractor market and standing |
| [HLF-12](#hlf-12) | Medium | — | `strawFate` is invariant-free and cannot be cleared |
| [HLF-13](#hlf-13) | Low | — | Read-surface schema/visibility drift |
| [HLF-14](#hlf-14) | Low | — | `manage_harvest` has no required-argument alternatives |
| [HLF-15](#hlf-15) | Low | — | Harvest-summary net omits contractor and crew fees |

## Detailed findings

### HLF-01

**Critical** · Fixed contractor completion order id mints duplicate inventory lot ids.

**Evidence (source-verified).**
- `src/farmbench/tools/registry/machinery/hire-contractor.ts#hireContractorToolEntry` builds every immediate harvest completion with the literal id `'WO-CONTRACTOR-HARVEST'` (also `'WO-CONTRACTOR-SPRAY'` and `'WO-CONTRACTOR-TILL'`).
- `src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion` mints the lot as `id: \`L-${order.id}\``.
- `src/farmbench/engine/harvest.ts#harvestToInventory` checks only that the id is non-empty; it does not check uniqueness against `state.inventory`.
- `src/farmbench/engine/state/invariants.ts#assertStateInvariants` enforces unique ids across the core id collections, so a second lot with the same id fails the next Night close.

**Impact.** A second immediate contractor harvest in one run (a different field, or a replant) produces a second lot with id `L-WO-CONTRACTOR-HARVEST`. If the first lot still exists, the Night invariant sweep throws (harness error / failed attempt). If the first lot was sold and removed, the id is silently reused, corrupting provenance for harvest summaries, storage/lien records and replays. `upsertHarvestSummary` also keys on `orderId`, so a later contractor harvest of the same field/crop/year is treated as a replay and dropped.

**Fix.** In `hireContractorToolEntry`, allocate the contractor work-order id before applying the field effect (`allocateWorkOrderId(next.workOrders, next.workOrderIdSequence)`) and use it for the synthetic completion order instead of a literal; apply the same change to the spray and till branches. Alternatively persist a `contractorCompletionSequence` on the run and stamp `WO-CONTRACTOR-HARVEST-<n>`. Key the harvest summary and notices on that unique id.

**Positive regression scenario.** In one run, hire an immediate `combine_harvest` on field A and then on field B. Assert two distinct inventory lot ids, two harvest-summary rows, and `assertStateInvariants` passing at the next Night close.

**Negative regression scenario.** Repeat the identical immediate harvest call with the same `callId`; the dispatcher idempotency must return the cached envelope with no second lot and no second ledger posting. Replaying the same snapshot must reproduce the same state hash.

### HLF-02

**High** · Prior **V33-01** (historical) · Cart starvation is alert-only with caller-authored capacity.

**Evidence (source-verified).**
- `src/farmbench/engine/harvest-logistics.ts#assignGrainCart` accepts `cartCapacityBu` as a free number (default 250), resolves no machine, and computes `starvationRisk = clamp(1 − cartCapacityBu / 900, 0, 1)`.
- `src/farmbench/engine/harvest-logistics.ts#harvestLogisticsAlerts` is the only consumer, and it only filters risk > 0.5 into an alert.
- A grep over `src/farmbench` finds no scheduler, harvest, yield or settlement caller of `starvationRisk`.

**Impact.** The persona's core coordination decision changes no throughput, downtime or yield. A caller can claim a 900 bu cart (risk 0) with no cart machine, or a 1 bu cart (risk ~1) and only see a text alert. The record also consumes the lifetime cap (HLF-09).

**Fix.** Resolve `cartId` against a real machine/cart record and derive capacity from it (`src/farmbench/engine/machinery.ts` grain-tank capacity or a published cart profile); refuse unknown, laid-up or out-of-service carts. Consume the estimate in `src/farmbench/engine/scheduler/work-orders.ts#advanceWorkOrder` (or the harvest system) as combine-wait hours or a progress multiplier so an undersized cart loses throughput. Persist the effect on the order.

**Positive regression scenario.** Harvest the same field/state with a 100 bu cart versus a 900 bu cart; assert the 100 bu case completes in more phases (or yields less) and the difference is attributed in the order data.

**Negative regression scenario.** Assign a cart to a `plant` order → refused; assign an unknown `cartId` → refused with no state change.

### HLF-03

**High** · Prior **V33-03** (historical) · Straw fate is persisted and displayed but never consumed.

**Evidence (source-verified).**
- `src/farmbench/engine/harvest-logistics.ts#setStrawFate` writes `field.strawFate`.
- `src/farmbench/engine/state/field-state.ts#FieldState` declares the optional union.
- `src/farmbench/engine/observe-views.ts` copies it into the field record.
- A grep for `strawFate` finds no other consumer: no residue, nutrient, erosion, bale or graze path.

**Impact.** `bale`, `chop` and `graze` settle identically. The agent can record a straw decision but the harvested field's residue and nutrient settlement are unchanged, so the persona's residue/nutrient accounting edge does not exist.

**Fix.** Add `applyStrawFateAtHarvest` called from `src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion` (and the post-harvest till path in `crop-operations.ts#applyFieldOperationCompletion`): use `src/farmbench/engine/soil.ts#residueFateCreditForBiomass`, `residueFateNitrogenCreditKgHa`, `residueFateWeedSeedbankFactor` and `erosionLossKgHaPerYear`; for `bale` create the bale work order/lot, for `graze` create a grazing record that returns manure, for `chop` retain residue with the decomposition credit. If this is not implemented, remove `strawFates` from the status payload so the seam is not advertised.

**Positive regression scenario.** Harvest one field with `bale` and an identical field with `chop`; assert different `residueKgHa`, different N credit/erosion and a bale work order only for `bale`.

**Negative regression scenario.** Set straw fate on a field with no harvested stand → refused, state unchanged.

### HLF-04

**High** · Exported `manage_harvest` schema omits four handler arguments.

**Evidence (source-verified + committed-artifact).**
- The handler reads `orderId`/`order_id`, `startDay`, `days` and `acres` (`src/farmbench/tools/registry/harvest-logistics.ts#harvestLogisticsToolEntries`).
- `src/farmbench/tools/input-schema-fallbacks.json` records all of them for `manage_harvest`.
- `src/farmbench/tools/registry.ts#mutationToolArgKeys` keeps only keys whose words appear in the tool description. The description never says order, start day, days or acres, so all four are dropped.
- The committed schema `docs/reference/tools/field-work-17.json` for `manage_harvest` indeed lacks `orderId`/`order_id`, `startDay`, `days` and `acres` (it does carry `cart_id`, `cartCapacityBu`, `crew_id`, `crop_id`, `field_id`, `fate`, `crewSize`).

**Impact.** A provider that can only send schema-advertised arguments cannot name the order for `cart`, cannot book a future or multi-day crew, and cannot price a crew by the field's real acres. The `cart` action is effectively unusable through the advertised surface.

**Fix.** Name the arguments in the `manage_harvest` description (for example "assign a cart to a harvest order (orderId)", "book a crew from startDay for days", "price by acres"), or add a `manage_harvest` override to `TOOL_ARG_KEYS_BY_NAME`/the schema builder, then regenerate `docs/reference/tools`.

**Positive regression scenario.** Assert `exportToolSchemas().manage_harvest` contains `orderId`, `startDay`, `days` and `acres` (schema-parity test alongside `tests/unit/tool-schema-parity.test.ts`).

**Negative regression scenario.** A random unadvertised key is still rejected by `validateToolArgs` with `additionalProperties: false`.

### HLF-05

**High** · Custom-crew records are year-blind, never released and lifetime-capped.

**Evidence (source-verified).**
- `CustomCrewBooking` (`src/farmbench/engine/harvest-logistics.ts`) has no `yearIndex`.
- The overlap loop in `bookCustomCrew` compares `startDay`/`days` only.
- `src/farmbench/tools/registry-work-order-harvest.ts#handHarvestCrewCovers` compares `day` only.
- No Night pass or tool removes a crew; `MAX_CUSTOM_CREWS` is 8 for the whole run.
- `startDay` is bounded to 1..365, but `startDay + days − 1` is not bounded.
- `src/farmbench/engine/state/invariants-extra.ts#assertHarvestLogisticsState` checks neither year nor window bounds nor overlaps.

**Impact.** A year-0 booking both covers (free hand harvest) and blocks (`SLOT_FULL`) the same calendar days in every later year. A booking can spill into the next year. After eight bookings the action is permanently dead. There is no cancellation or capacity release.

**Fix.** Add `yearIndex` to `CustomCrewBooking` and the invariant; compare absolute days (`yearIndex * 365 + day`) in both the overlap check and `handHarvestCrewCovers`; expire records after their window in a Night pass; accept a priced cancellation; cap bookings per year rather than per run; reject `startDay + days - 1 > 365`.

**Positive regression scenario.** Book days 200–202 in year 0; in year 1 those days neither cover a hand harvest nor return `SLOT_FULL`, and a new booking succeeds.

**Negative regression scenario.** A same-year overlapping booking still returns `SLOT_FULL` and posts no cash.

### HLF-06

**High** · Hand-harvest crew coverage ignores booked acres.

**Evidence (source-verified).**
- `src/farmbench/engine/scheduler/capacity.ts#handHarvestLabourRequirementForCrop` validates `acres` but returns the same requirement regardless of it.
- `bookCustomCrew` stores `cropId`, `crewSize`, `hoursPerAcre` and `costCentsPerAcre` on the booking but not the booked acres.
- `handHarvestCrewCovers` checks `crew.cropId`, `crew.crewSize >= requiredCrew` and the day window only.

**Impact.** A one-acre crew booking (cost `max(45,000, 48,000 × 1)` for flowers) gates an entire-field hand harvest. The `acres` argument only lowers the price, so the gate is economically exploitable downward.

**Fix.** Persist `bookedAcres` on the booking and require `bookedAcres >= field.acres` (or scale coverage by `bookedAcres / field.acres`) in `handHarvestCrewCovers`; pass the field's acres from `createHarvestWorkOrder`.

**Positive regression scenario.** A 1-acre crew on a 40-acre pumpkin harvest leaves the order `QUEUED`; a 40-acre booking activates it.

**Negative regression scenario.** A crew booked for a different crop does not cover, regardless of acres.

### HLF-07

**Medium** · Flower hand-harvest requirement is charged twice.

**Evidence (source-verified).**
- `bookCustomCrew` charges `max(CUSTOM_CREW_COST_CENTS_PER_DAY × days, requirement.costCentsPerAcre × acres)` to `contractor_expense`.
- `src/farmbench/engine/crop-completion.ts#applyFlowerHarvestCompletion` separately computes `cutLabourCents` from the same `handHarvestLabourRequirementForCrop` and posts it as `labor`/`cash` (or through `postFlowerCutLabour`), with no offset for the crew already paid.

**Impact.** A flower harvest covered by a paid crew pays the requirement twice (up to ~144,000 cents/acre across the two postings).

**Fix.** Persist the posted labour cents on the crew booking and subtract them from `cutLabourCents` at completion, or skip the cut-labour posting when a covering crew booking was already paid. Document which is the wage and which is the booking fee if both are intentional.

**Positive regression scenario.** One covering crew plus one flower cut posts the requirement once in total.

**Negative regression scenario.** With no crew booking the cut labour still posts exactly once.

### HLF-08

**Medium** · Next-year contractor bookings bypass pool, horizon and overlap checks.

**Evidence (source-verified).**
- `src/farmbench/tools/registry/machinery/hire-contractor.ts#bookedCrewDaysForWeek` filters `dueYearIndex === state.clock.yearIndex`, so a year+1 booking is invisible to the capacity check while the current year is year.
- The horizon check compares `startWeek > currentWeek + 7` without a year.
- The overlap check compares raw `startDay`/`endDay` without a year.
- `bookingYearIndex = startDay < state.clock.day ? year + 1 : year`.

**Impact.** Two next-year bookings can together exceed the physical pool; a next-year booking can be falsely rejected as overlapping this year's; late in the season an early-year booking nearly a year out is accepted despite the advertised eight-week horizon.

**Fix.** Key booked crew days and overlap by `(yearIndex, day)`, compute the horizon on absolute days, and pass the booking year into the overlap check.

**Positive regression scenario.** Two year+1 bookings for the same service/week cannot collectively exceed the pool; a year+1 day-100 booking is not blocked by a year-0 day-100 booking.

**Negative regression scenario.** Two same-year overlapping bookings on the same field still return `WINDOW_OVERLAP`.

### HLF-09

**Medium** · Cart records accept any order, duplicates and empty ids, and never retire.

**Evidence (source-verified).**
- `assignGrainCart` checks only that the order id exists.
- `cartId` may be `''` (`stringArgAny`).
- No `(orderId, cartId)` duplicate check.
- No removal when the order completes, and `MAX_CART_ASSIGNMENTS` is 12 for the run.
- The success payload is `{ id }` only; the status payload lists alert ids only.

**Impact.** Misleading records, a dead feature after twelve assignments, and no recovery path. The invariant does not catch any of it.

**Fix.** Require `order.operation === 'harvest'`, a non-empty cart id that resolves to a real cart/machine, and no existing active assignment for the same `(orderId, cartId)`; retire records when the order is terminal in a Night sweep; return `starvationRisk`, message and severity in the tool data; add an `unassign` action.

**Positive regression scenario.** A duplicate assignment returns `DUPLICATE_ASSIGNMENT`; unassign frees a slot.

**Negative regression scenario.** Assigning a cart to a completed order is refused with no state change.

### HLF-10

**Medium** · Harvest-logistics alerts are cart-only and carry no enabling tool.

**Evidence (source-verified).**
- `harvestLogisticsAlerts`' doc comment says "cart starvation and overlapping crew windows", but the function maps only `current.carts`.
- The returned alert has `id`, `kind`, `message`, `severity`; no `enablingTool`.

**Impact.** Documentation overstates the alert; a text-only agent sees "Cart X may starve the combine" with no next action.

**Fix.** Add `enablingTool: 'manage_harvest'` to each alert, and either implement the crew-window alert or correct the comment.

**Positive regression scenario.** Every emitted alert's enabling tool resolves through `enablingToolCoverageReport`.

**Negative regression scenario.** No alert is emitted for risk ≤ 0.5.

### HLF-11

**Medium** · `manage_harvest crew` bypasses the contractor market and standing.

**Evidence (source-verified).** `bookCustomCrew` never calls `bookContractor`, never reads `contractorPoolCrewDays`, and never calls `adjustReputation`; `hire_contractor` does all three for the same service.

**Impact.** Two parallel crew economies for one service, one capacity-checked and standing-aware, one flat-priced and socially invisible. The regional pool can be bypassed by using the flat path.

**Fix.** Route the crew path through the `combine_harvest` pool (`bookContractor`) and `adjustReputation(COUNTERPARTY.contractor, ...)`, or explicitly document and publish it as a distinct fixed-price service with no market link.

**Positive regression scenario.** Booking a crew consumes combine-harvest pool days and moves contractor standing; an exhausted pool returns `CONTRACTOR_UNAVAILABLE` with `nextAvailableWeek`.

**Negative regression scenario.** A cancelled crew booking returns the pool days and applies the published penalty.

### HLF-12

**Medium** · `strawFate` is invariant-free and cannot be cleared.

**Evidence (source-verified).** No invariant reads `strawFate`; `setStrawFate` accepts only the three fates; once set the field keeps it for the run.

**Impact.** A corrupt persisted value (outside the union) loads and is published; a legitimate change of plan cannot be expressed.

**Fix.** Add a check over `state.fields` inside `src/farmbench/engine/state/invariants-extra.ts#assertHarvestLogisticsState` (or the field invariant in `src/farmbench/engine/state/invariants.ts`) that rejects any `strawFate` outside the closed union, and accept `fate: 'none'` (or `clear: true`) in `setStrawFate` to remove the value.

**Positive regression scenario.** A persisted `strawFate: 'burn'` fails at the next Night; `none` clears a `bale`.

**Negative regression scenario.** A valid `bale` round-trips unchanged.

### HLF-13

**Low** · Read-surface schema/visibility drift.

**Evidence (source-verified + committed-artifact).**
- `get_contractor_market` has no `available` predicate while `hire_contractor` (`externalLaborAllowed`) does.
- `get_action_capacity`, `get_machinery_status` and `get_contractor_market` export `dry_run` even though they are read-only.
- `get_field_status`'s description advertises `include_zones`, but `readToolArgKeys` keeps only allow-listed and id-shaped keys, so the exported schema omits it.

**Impact.** Agents see a market they cannot hire from; dry-run noise on reads; zones cannot be hidden.

**Fix.** Add `available: externalLaborAllowed` to the market entry (or document the read-only reason); skip dry-run injection for read-only tools; add `include_zones` to `READ_ARG_ALLOWLIST` or drop it from the description.

**Positive regression scenario.** External labour off hides both hire and market; `get_field_status` accepts `include_zones: false`.

**Negative regression scenario.** Observe-domain reads still reject `dry_run`.

### HLF-14

**Low** · `manage_harvest` has no required-argument alternatives.

**Evidence (source-verified).** `REQUIRED_TOOL_ARGS`/`CONDITIONAL_REQUIRED_TOOL_ARGS` in `src/farmbench/tools/registry.ts` have no `manage_harvest` entry, so a bare `cart` call reaches `assignGrainCart` with `orderId ''` and returns `NOT_FOUND`.

**Impact.** A vague rejection instead of a named missing field; no enabling path.

**Fix.** Add conditional groups for `cart` (`orderId`, `cartId`), `crew` (`crewId`) and `straw` (`fieldId`, `fate`), or validate in the handler and return `VALIDATION_ERROR` with `field` and `enablingTool`.

**Positive regression scenario.** A bare `cart` call returns `VALIDATION_ERROR` naming `orderId` and `cartId`.

**Negative regression scenario.** A complete `cart` call behaves as before.

### HLF-15

**Low** · Harvest-summary net omits contractor and crew fees.

**Evidence (source-verified).** `src/farmbench/engine/harvest-summary.ts#upsertHarvestSummary` is called with `costCents = stand harvest cost + repairs delta`; the contractor fee (`contractor_expense`) and crew booking charge are posted elsewhere and not passed. `netCents = revenueCents − costCents` by contract.

**Impact.** For contractor/crew-harvested fields the year recap's `netCents` overstates the field's net versus the ledger; a reader can mistake it for full P&L.

**Fix.** Pass the logistics fee into the summary (for example a `logisticsCostCents` field) or explicitly label the summary as field-operation-only and publish the excluded fees.

**Positive regression scenario.** For a contractor-harvested field, summary cost includes the contractor fee and net matches the field-attributable ledger delta.

**Negative regression scenario.** An owned-machine harvest summary is byte-identical to today.
