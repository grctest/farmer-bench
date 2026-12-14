# Digest C29 - interaction-capacity
Scope: 11 audits (agent-extra-readiness/interaction). Severity totals: C0 H7 M23 L30 I0.
Audits digested: activated-domain-invariants, ancillary-dominance-guard, capacity-rebind, domain-activation-tick-set, fuel-reserve-gating, multi-enterprise-pivot, output-feeds-enterprise, seam-ordering, shared-resource-contention, shared-scheduler-arbiter, wear-breakdown-capacity

## Clusters
### K1. Fuel is expensed twice: at refuel and again at work (1 High; 1 finding across 1 audit)
- Root cause: refuel debits `fuel_expense` and credits inventory for diesel drawn into the machine tank, then the work posting debits `fuel` and credits inventory again for the same litres. The tank is not a ledger asset, so the first debit has no carry and inventory is credited twice for one lot removal.
- Modules/files: machinery-logistics `#refuel` (yard :1069-1145, pump :985-1035); scheduler `#postWorkOrderCosts` (:2053-2130); machinery `#fuelConsumptionPosting` (:1406-1436); `engine/ledger.ts` chart (:94-95).
- Representative findings: `fuel-reserve-gating#FR-01` - fuel expensed twice.
- Fix sketch: add a `fuel_in_tanks` asset account (refuel debits it, work debits `fuel` / credits `fuel_in_tanks`), or drop the fuel/inventory leg from `postWorkOrderCosts` and charge at refuel only.
- Acceptance: after one refuel and one work phase total fuel expense equals the delivered value of litres burned and inventory moves exactly by the yard lot removed; refuel still clamps to tank capacity, charges the delivery shortfall and a dry machine is still refused.
- Priority: P1 - double expense corrupts every fuelled work order.

### K2. Ancillary phase and season caps are per-call on the custom-job path, with two season ledgers (2 High, 1 Medium; 3 findings across 1 audit)
- Root cause: `acceptCustomJob` computes a per-call cap and pays `min(capped, seasonRemaining)` without reading or writing the phase counter, and its season ledger is the sum of settled job revenues, separate from `extendedSystems.ancillary.incomeCents`. Neither path sees the other's usage and the dominance guard is not called on the accept path.
- Modules/files: `engine/custom-job-market.ts#acceptCustomJob` (:390-412); `engine/ancillary-income.ts` (:33-79); `registry/finance.ts#record_ancillary_income` (:2884-2903, :3046-3077); `state/types.ts` (:229-236) vs `custom-job-market.ts` (:72-81).
- Representative findings: `ancillary-dominance-guard#F1` - phase cap not cumulative on accept; `#F2` - two independent season ledgers; `#F4` - guard absent from the accept path.
- Fix sketch: one `settleAncillary(state, {phase, grossCents})` owning the phase counter and season total, called from both `acceptCustomJob` and `record_ancillary_income`, invoking the dominance guard.
- Acceptance: repeated accepts in one phase stop at the phase cap and the season cap is one bound across both paths; an exhausted path posts nothing and reports the block with an enabler; single-call postings are unchanged.
- Priority: P1 - the published "ancillary income cannot dominate a season" guarantee is not a single bound.

### K3. Domain/capability projection has missing rows and a self-referential assertion (1 High, 1 Medium, 5 Low; 7 findings across 3 audits)
- Root cause: `activeDomains` publishes names (`farm`, `bees`) that `domainCapabilityMap` does not cover and has no `land` domain at all, while `assertDomainCapabilities` derives `enabled` and `present` from the same state predicate, so it can only throw on a malformed seam. A dead alias and a vocabulary that includes the non-domain `extendedSystems` complete the drift.
- Modules/files: `engine/active-domains.ts#activeDomains` (:11-37), `#domainCapabilityMap` (:49-108), `#assertDomainCapabilities` (:110-118), `#activeEnterpriseDomains` (:38); readers `engine/observe.ts` (:3668-3669), `engine/facade.ts` (:220, :280, :338), `runner/dispatcher.ts` (:1188).
- Representative findings: `domain-activation-tick-set#F2` - assertion is a tautology; `activated-domain-invariants#AD-03` - cannot detect the failure it documents; `multi-enterprise-pivot#MP-01` - no land domain; `activated-domain-invariants#AD-02` - `farm`/`bees` rows missing.
- Fix sketch: derive rows from one typed domain union (add `land`, `farm`, `bees` or stop publishing them), make `present` an independent structural check per domain (herd fields/housing, apiary seam ids/high-water, MMP filings vs `initialFiledAt`, pond reservations), and delete the alias.
- Acceptance: a hand-built state with an active domain and a broken seam throws naming the domain; `buy_land` makes a `land` row appear; a healthy state still passes.
- Priority: P1 - the advertised guard cannot fire.

### K4. `Observation.systems` is rebuilt from state presence, not the asserted tick set (1 High, 1 Medium; 2 findings across 2 audits)
- Root cause: `observedSystemNames` derives the list from state (`animals` if a herd exists, `apiary` if colonies exist, `supplyShocks` if defined) while the real tick set is catalog-derived; the `ObservationOptions.systemNames` override has no caller. `competitors` is never shown, and the displayed set changes exactly at activation though the tick set does not.
- Modules/files: `engine/observe.ts#observedSystemNames` (:3120-3128), projection (:3670), option (:2901), fingerprint (:724-726); real set `runner/dispatcher.ts` (:414-447), `engine/systems.ts` (:142-231); caller `registry/observe.ts#get_observation` (:315-358).
- Representative findings: `domain-activation-tick-set#F1` - reconstruction instead of the asserted set; `multi-enterprise-pivot#MP-02` - same defect at the pivot moment.
- Fix sketch: pass `session.expectedSystems` into `buildObservation` at every call site (option already exists) or build both from one `StandardSystemOptions` helper.
- Acceptance: `observation.systems` equals `session.expectedSystems` before and after `manage_bees establish`; prompt fingerprints stay stable because the option is already in the cache key.
- Priority: P1 - the agent's model of the running simulation is wrong at every activation.

### K5. Trafficability is a cached flag with multiple authorities across scheduler gates, resume paths and readouts (1 High, 2 Medium, 4 Low; 7 findings across 1 audit)
- Root cause: the scheduler (tick slot 3) reads `field.trafficable`, which agronomy (slot 4) writes, so it acts on the previous phase's value; the observation stamps the source tick from the read clock though agronomy never writes it; resume/advisor default the gate to trafficable; queued skips are silent; one row can mix the cached flag with a live soil reason; `trafficOverride` is read via a cast but never written; resume weather comes from the un-regimed curve.
- Modules/files: `engine/tick.ts` (:33-50); `engine/agronomy.ts` (:1301-1308, :1430-1444, :1534); `engine/scheduler/index.ts` (:568-635, :965-995, :1233-1240, :1724-1735, :1803-1806); `registry/scheduler.ts#resumeContextFor` (:1530-1549); `engine/observe.ts` (:960-964, :3736-3737); `engine/observe-views.ts` (:1904-1908); `registry/observability.ts` (:590, :641).
- Representative findings: `seam-ordering#SO-01` - scheduler consumes later-produced trafficability; `#SO-02` - source stamp from read clock; `#SO-03` - resume ignores trafficability; `#SO-04` - queued skip is silent.
- Fix sketch: one `effectiveFieldTrafficable(state, field, completedClock)` read-time helper (live soil, flood event, drainage reopen, order override) used by all scheduler gates, resume advisor and readouts; persist the source tick when agronomy writes; pass `workWindowGateForDispatch` in `resumeContextFor`; resolve weather via `weatherForRunDay` with `state.climate`; wire or delete `trafficOverride`; emit a bounded held notice for queued skips.
- Acceptance: a flood active at tick T stops all progress on that field in T; a resume on an untrafficable field reports `allowed: false` with the code the tick uses; after an agronomy pass at tick 40 a read at 44 reports 40; a row never mixes cached and live bases without a label.
- Priority: P1 - a flood is worked for a phase and a reopened field idles for a phase; source-verified, not runtime-probed.

### K6. Work-order "enterprise" identity is never populated, so arbitration is per field (1 High; 1 finding across 1 audit)
- Root cause: `createWorkOrder` defaults `enterpriseId` to `fieldId`, no caller passes the optional input and no tool accepts an enterprise argument, yet the fairness comparator and starvation selector consume exactly that identity.
- Modules/files: `engine/scheduler/work-orders.ts#createWorkOrder` (:528, :608), `#sortWorkOrders` (:1531), `#selectNextQueuedOrder` (:1706-1708); call sites `registry-work-orders.ts` (:1098), `registry/scheduler.ts` (:829, :967), `engine/animal-enterprises.ts` (:781), `engine/automation.ts` (:642).
- Representative findings: `shared-scheduler-arbiter#F1` - enterprise identity never populated.
- Fix sketch: accept or derive `enterpriseId` at booking, validate it, include it in `WorkOrderObservation`, and add a test that two enterprises on one field land in different round-robin buckets.
- Acceptance: two orders from different enterprises on one field are arbitrated as two units; an order without an enterprise keeps today's field bucket.
- Priority: P1 - the documented arbitration unit does not exist.

### K7. Fuel reserve is not a real gate: charge exceeds draw, and resume paths are fuel-blind (2 Medium; 2 findings across 1 audit)
- Root cause: dispatch admits a tank above the reserve, the order progresses a full phase, the scheduler posts the full theoretical burn while the machinery pass caps the physical draw and pauses afterwards; the resume decision re-validates window, operator, trafficability and grounding but never fuel and reports no fuel field.
- Modules/files: `engine/scheduler/machine-capability.ts` (:293-305); `engine/machinery-system.ts` (:416-430, :598-606); `engine/scheduler/index.ts` (:1710-1740, :1796-1810, :2477-2495); `registry/scheduler.ts#resumeContextFor` (:1530-1549), `#get_work_order_resume` (:1161-1225); correct pattern `registry/inputs.ts` (:986-1025).
- Representative findings: `fuel-reserve-gating#FR-02` - nearly dry tank works a full phase; `#FR-03` - resume paths fuel-blind.
- Fix sketch: gate progress on `fuelTankL - requiredBurn > FUEL_TANK_RESERVE_L`, post only the applied draw, refuse with `FUEL_RESERVE_LOW`/`FUEL_EMPTY` plus the `refuel` enabler, and call `machineCapabilityVerdict` from `resumeContextFor` and both resume loops; add fuel fields to the resume readout.
- Acceptance: at 5.1 L with a 10 L requirement nothing progresses and no fuel is charged; a dry pause reports `allowed: false` with `FUEL_EMPTY`; a full tank behaves as today.
- Priority: P1 - the ledger is charged litres that were never burned.

### K12. Graded lots escape the expiry/withdrawal gate at ordinary outlets and are mis-attributed to herds (1 Medium, 2 Low; 3 findings across 1 audit)
- Root cause: `gradedLotSaleGate` is called only at specialty channels; elevator, contract and filled-order paths settle through `sellSpotLot` with a gate that no-ops for non-processed lots. The value-added status tool computes expected revenue ignoring withdrawal/traceability blocks, and graded lots drop `sourceHerdId`, so withdrawal checks scan every herd.
- Modules/files: `engine/value-added-processing.ts#gradedLotSaleGate` (:442-470), `#finishedGoodSaleGate` (:512-513), status gate (:517-572); `registry/markets.ts` (:228), `engine/marketing-contracts.ts` (:1262), `engine/market-system.ts` (:1789), `engine/markets.ts` (:1052); `engine/postharvest.ts` (:578-592); `registry/value-added-processing.ts` (:249-257).
- Representative findings: `output-feeds-enterprise#OF-05` - gate not applied at all outlets; `#OF-03` - expected revenue ignores blocks; `#OF-04` - source herd id lost.
- Fix sketch: call `gradedLotSaleGate` inside `sellSpotLot` (single choke point) mapping codes to `EXPIRED_PRODUCT`/`WITHDRAWAL_ACTIVE`; use `finishedGoodSaleGate(state, lot, clock)` in the status tool and publish `saleBlock`; copy `sourceHerdId`/`origin` onto the graded lot.
- Acceptance: an expired or withdrawal-active graded lot is refused at every outlet with one code; a clean lot sells at the same price; a lot from a clean herd sells while another herd is under withdrawal.
- Priority: P1 - an expired/withdrawn lot can be sold and a clean herd's lot can be blocked.

### K8. Ancillary dominance guard is advisory and cap exhaustion is silent (2 Medium, 1 Low; 3 findings across 1 audit)
- Root cause: the guard returns a boolean whose only caller derives the same remaining caps used for the paid amount, so `dominanceBlocked` is true exactly when the payment is already zero and the notice is emitted only when it is false; a fully exhausted call returns OK with unchanged state and no notice. No observation exposes headroom or strike state.
- Modules/files: `engine/ancillary-income.ts#ancillaryDominanceGuard` (:187-197); `registry/finance.ts` (:2876, :2892-2899, :2931-2951, :3046-3051); `engine/observe.ts` (:3946-3955); `registry/observe.ts#get_owner_status` (:1695-1710); `runner/dispatcher.ts` (:555-625, :1248-1260).
- Representative findings: `ancillary-dominance-guard#F3` - guard cannot change a decision; `#F6` - exhausted cap returns OK silently; `#F5` - no headroom in the observation.
- Fix sketch: make the guard authoritative (block/flag the posting) and emit the notice on the blocked transition, or rename it and document the caps as the guard; return `capExhausted: true` with a reason; add an `ancillary` observation block (cap, used this phase, season, remaining, dominance).
- Acceptance: an exhausted call reports the cap and an enabler instead of OK; a partial call still posts real ledger legs; the observation's remaining equals the enforced cap.
- Priority: P2.

### K9. Domain activation has no consequence beyond livestock: no tools, opportunities or automation (3 Medium, 3 Low; 6 findings across 3 audits)
- Root cause: the only tool-level prerequisite value is `livestock`, so apiary, machinery, storage, manure and aquaculture activation changes display only; apiary has no bootstrap opportunity and manure no opportunity lever; the closed automation rule-kind/asset set covers fields, housing, storage, security and power only, so a hive or pond activates but can never receive a night automation.
- Modules/files: `tools/registry.ts` (:942-952, :967, :974); `runner/dispatcher.ts` (:1188); `engine/automation.ts` (:498-560), `engine/automation-profiles.ts` (:65-177), `engine/state/advanced-systems-state.ts` (:374-381); `engine/profit-opportunities.ts` (:20-370, :146-151, :557-558, :833-834); `engine/active-domains.ts` (:26).
- Representative findings: `activated-domain-invariants#AD-01` - no standing automation for apiary/aquaculture; `#AD-04` - no manure lever; `domain-activation-tick-set#F3` - apiary bootstrap not discoverable; `multi-enterprise-pivot#MP-07` - most domains gate no tool.
- Fix sketch: attach real prerequisites to enterprise tools (or re-scope `activeDomains` as display-only in `lat.md/state-model.md:41-45`), add `apiary_bootstrap` and `manure_plan` opportunities with availability cases, and either add `apiary_feeder`/`pond_aerator` asset kinds or document the automation limit.
- Acceptance: selling the last colony removes apiary-only tools (if gated) or no tool availability changes (if re-scoped); the bootstrap lever appears when affordable; a hive with a feeder asset and rule receives one `AUTOMATION_EXECUTED` at night and the night state is byte-identical without it.
- Priority: P2 - metrics that cannot change a decision.

### K10. Capacity readout disagrees with live resources (1 Medium, 5 Low; 6 findings across 2 audits)
- Root cause: with an empty fleet `capacityResourcesForState` falls back to `base.machines` (1), reporting a phantom machine slot (crew and trucks never fall back); pending machine delivery stamps are not exposed in the capacity readout; the session-level `capacityResources` snapshot is inert because every consumer recomputes; `createSession` computes `phaseCapacity` and discards it; the hire ramp is undocumented.
- Modules/files: `engine/scheduler/capacity.ts#capacityResourcesForState` (:362-425), `#DEFAULT_CAPACITY_RESOURCES` (:86-90), `#availableSlotsFor` (:874-887); `registry/machinery.ts` (:734-735, :1177-1252); `runner/dispatcher.ts` (:391, :406-409, :447, :1460-1462); `registry/scheduler.ts#get_action_capacity` (:198-277).
- Representative findings: `capacity-rebind#F2` - pending delivery hidden; `#F4` - phantom machine slot; `wear-breakdown-capacity#WB-01` - empty fleet reports one slot; `capacity-rebind#F3` - inert session snapshot.
- Fix sketch: return 0 machines for an empty fleet (keep `base` only as an explicit caller fallback), remove or rename the session snapshot, use or validate `phaseCapacity`, add `pendingMachines` to the observation and tool, and document the hire ramp.
- Acceptance: with every machine sold `get_action_capacity` reports `machines: 0, schedulableMachines: 0`; a bought machine shows as pending until its delivery day; with machines present the counts are unchanged.
- Priority: P2 - lying readout, dispatch still refuses.

### K11. Contractor capacity sits outside dispatch and its booking readouts use the wrong year, pool and label (3 Medium, 2 Low; 5 findings across 2 audits)
- Root cause: `capacityResourcesForState` never reads contractor bookings; hire settles immediately as synthetic completed orders with `CONTRACTOR` ids the operator arbiter rejects, while the machinery-status booking row looks up the pool with year 0 and only one booking; the drawdown context filters bookings by the session clock year so future-year bookings do not bound each other; `bookedCrewDays` is derived from reputation-adjusted remaining rather than the booked count; the cancellation constant is duplicated.
- Modules/files: `engine/contractor-capacity.ts#bookContractor` (:354-431), `#contractorPoolCrewDays`, `CONTRACTOR_CANCELLATION_PCT` (:102); `registry/machinery/hire-contractor.ts` (:108-146, :489-493, :948-1115); `engine/scheduler/index.ts` (:287-314, :1898-1936); `engine/observe-views.ts` (:4751-4821); `registry/machinery.ts` (:468-491); `engine/coop-system.ts` (:562).
- Representative findings: `capacity-rebind#F1` - contractor crew days never become dispatch slots; `shared-resource-contention#F1` - booking row uses year 0; `#F2` - clock-year drawdown filter; `#F4` - booked label conflates standing.
- Fix sketch: either document that hire settles outside dispatch, or add `contractorCrewDays` to `capacityResourcesForState`; build the booking row from `contractorMarketView`; thread the target year into `bookedCrewDaysForWeek` and the horizon hint; publish true booked days plus a separate adjusted-remaining; import the single cancellation constant.
- Acceptance: two bookings for the same future week see each other's drawdown and a tight pool refuses the second; the booking row's rate/remaining equals the market tool's for year >= 1; with a contractor booked dispatch slots either rise (if wired) or the docs state they never will (if documented).
- Priority: P2.

### K13. Priority and aging arbitration is dormant, invisible and undocumented (2 Medium, 2 Low; 4 findings across 1 audit)
- Root cause: `priority` defaults to 0 and no creator passes it, so the comparator, preemption and aging key off a nearly constant value; the aging bypass uses total wait (`createdTick`), is not exported or observed, and weather-blocked orders consume it; preemption is explained only through free-text `pausedReason`; `lat.md` documents neither the due-day key, the enterprise round-robin nor the 40-tick bypass.
- Modules/files: `engine/scheduler/work-orders.ts#createWorkOrder` (:630), `#compareWorkOrderUrgency` (:1494-1510), `#sortWorkOrders` (:1526-1553), preemption (:1638-1643), aging (:1649-1716), `STARVATION_WAIT_TICKS` (:1681-1688); `engine/scheduler/carry-over.ts` (:123, :494-505); `registry/scheduler.ts#reorder_work_order` (:539-580).
- Representative findings: `shared-scheduler-arbiter#F2` - priority dormant; `#F3` - docs mismatch; `#F6` - aging bypass invisible; `#F5` - preemption is free-text only.
- Fix sketch: accept a bounded `priority` at creation, track ready-but-queued ticks for aging, export the constant and add `queueWaitTicks`/`preemptedBy` to the observation, and document the full comparator in `lat.md/scheduler.md#Scheduling loop`.
- Acceptance: a created order with priority 5 dispatches before a priority-0 band peer; a weather-blocked order does not gain the bypass; the observation reports wait ticks and the preempting order id.
- Priority: P2.

### K18. Farm-plan seams: advisory plan, unhelpful refusals, duplicated day arithmetic (1 Medium, 2 Low; 3 findings across 2 audits)
- Root cause: the whole-farm plan writes only plan records and is never joined to queued orders, priorities or enterprise identities (documented as advisory, but not stated at the planning section); same-year re-plan and amend-without-plan refusals both return `PRECONDITION_FAILED` with `data: {}`; plan variance re-derives `year * 365 + day` instead of `absoluteRunDay`.
- Modules/files: `engine/farm-plan.ts` (:109-118, :180-182); `tools/registry/farm-plan.ts#record_farm_plan` (:17-68, :51-57); `core/calendar.ts#absoluteRunDay` (:94-102); `lat.md/runner-scripts.md` (:79-81).
- Representative findings: `shared-scheduler-arbiter#F4` - plan is advisory only; `multi-enterprise-pivot#MP-05` - refusal carries no recovery hint; `#MP-06` - duplicated absolute-day arithmetic.
- Fix sketch: state the advisory scope explicitly in the planning section (or add opt-in materialization), return `{reason, amend: true, enablingTool}` on refusals, and call `absoluteRunDay`.
- Acceptance: the second non-amend call names `amend: true`; plan-variance numbers are unchanged; a first filing and a valid amendment are unchanged.
- Priority: P2.

### K14. Post-harvest trim loss is never posted to the ledger (1 Medium; 1 finding across 1 audit)
- Root cause: the raw lot is reduced by all consumed kg but the graded lot is valued at `keptKg` and the ledger posts only cost and premium, so `valuePerKg * (consumedKg - keptKg)` leaves lot valuation with no losses posting and inventory diverges from the sum of lot values every pass.
- Modules/files: `engine/postharvest.ts` (:538-557, :594-620); caller `registry/crop-animal-expansion.ts` (:105-130).
- Representative findings: `output-feeds-enterprise#OF-02` - trim loss unposted.
- Fix sketch: post debit `losses` / credit `inventory` for the trim value in the same ledger entry, or value the graded lot at `consumedKg`.
- Acceptance: after a pass the `sum(lot valueCents)` delta equals the ledger inventory delta; zero-trim lines post nothing extra and premium/grade/capacity numbers are unchanged.
- Priority: P2.

### K15. Energy conversion ignores zoned and perennial crop truth (1 Medium; 1 finding across 1 audit)
- Root cause: `convertFieldToEnergy` checks only whole-field `cropStand`, but the zoned completion path never sets it and perennials live in `perennialBlock`, so a live crop can be converted; agronomy then skips the field while zone tools still act on it.
- Modules/files: `engine/diversified-enterprises.ts#convertFieldToEnergy` (:639-668); caller `registry/diversification.ts` (:235); `engine/crop-zone-commit.ts` (:773-870); `engine/agronomy.ts` (:1301-1308); `engine/scheduler/index.ts` (:2585-2606).
- Representative findings: `output-feeds-enterprise#OF-01` - conversion ignores zoned/perennial stand.
- Fix sketch: refuse when any zone has a stand or a perennial block exists, return `FIELD_HAS_CROP` with `terminate_crop`, and clear zone progress on success.
- Acceptance: a zoned field is refused, then succeeds after termination with no zone stand left; an empty field converts exactly as today.
- Priority: P2.

### K16. Machine lifecycle postings and branches are inconsistent (2 Medium, 1 Low; 3 findings across 1 audit)
- Root cause: winter lay-up posts 8,500c every freezing night without a once key, so draw-out and re-lay-up recharges within a season; spare parts are a starting-only lot with no catalog entry, one yard repair consumes them permanently, and the dealer path credits inventory for parts without consuming any; the manual lay-up branch is dead (`automatic` hardcoded true, nothing writes `layUpRequested: true`).
- Modules/files: `engine/machinery-system.ts` (:676-680, :2423-2440, :2476-2588); `registry/machinery-logistics.ts` (:1713, :1943); `registry/machinery-repair.ts` (:55, :244-296, :413-432); `engine/scenario.ts` (:219-225); `engine/machinery.ts` (:76).
- Representative findings: `wear-breakdown-capacity#WB-03` - repeated lay-up charge; `#WB-04` - parts non-renewable, dealer credit without consume; `#WB-02` - dead manual branch.
- Fix sketch: post lay-up with `postOnceKeyedLedgerEntry` keyed by machine and year; add a `spare-parts` catalog product (or mint from the shop) and either consume parts on dealer repair or stop crediting inventory; honour or delete `layUpRequested`.
- Acceptance: lay-up, draw-out, another freezing night charges once; after a dealer repair with a stocked lot the lot falls by one and inventory by the same value; yard repair and no-parts repair behave as today.
- Priority: P2.

### K17. Digestate daily stamp is set on a partial application (1 Low; 1 finding across 1 audit)
- Root cause: when the digestate lot holds fewer kg than the field rate only the lot is applied, yet the field is stamped for the day so another lot cannot top up.
- Modules/files: `engine/diversified-enterprises.ts` (:1528-1553, :1596, :1618); caller `registry/diversification.ts` (:392).
- Representative findings: `output-feeds-enterprise#OF-06` - stamp set on partial application.
- Fix sketch: record `lastDigestateKg` and allow a same-day top-up below the target rate, or stamp only when the rate is met.
- Acceptance: two small lots apply the remainder the same day; a full-rate application still stamps once and refuses repeats.
- Priority: P2.

### K19. `buy_land` creates a partial field in the always-on realism mode (1 Low; 1 finding across 1 audit)
- Root cause: the bought field has no zones, gridRef, microclimate or parcelFeatures while realism is documented as always materializing zones and grid; the invariant tolerates absence so nothing fails, but zone-scoped tools and per-zone truth do not apply.
- Modules/files: `registry/leases.ts#buy_land` (:940-1030, :986-1012); `engine/scenario.ts` (:701-740); `engine/state/invariants-advanced-systems.ts` (:231-330).
- Representative findings: `multi-enterprise-pivot#MP-04` - partial field after purchase.
- Fix sketch: create the field through the opening-field pipeline (`buildOpeningStripZonesForField`, `attachRealismZonesToField`, `openingZoneSoilsForField`) or call `createFieldZones` immediately; otherwise stamp `zonesPending` and surface it in `get_field_status`.
- Acceptance: the new field has 1-6 zones summing to its acres and a `gridRef`; field count, acreage and ledger entries are unchanged.
- Priority: P2.

## Cross-cutting root causes
- Two settlement paths with independent ledgers or counters instead of one authority - K2, K8 (ancillary), K11 (contractor drawdown), K10 (capacity snapshot vs recompute), K16 (repair/parts).
- One derived value computed in several places - K5 (trafficability/weather), K10 (capacity), K11 (booking pool), K3/K4 (domain and system sets), K13 (wait ticks).
- Projections that cannot change a decision - K3 (capability assertion), K8 (guard), K9 (domains), K13 (priority).
- Read time substitutes for write time or mixes cached with live - K5, K10 (pending machines), K11 (booking row).
- Ledger bypass or double posting - K1 (fuel), K2 (ancillary), K14 (trim loss), K16 (lay-up).

## Backlog overlap hints
- Scheduler, capacity, work-order arbitration and contractor capacity - likely overlaps CORE_BACKLOG modules: machine-capacities.
- Fuel, machinery repair, lay-up and parts - likely overlaps CORE_BACKLOG modules: machine-capacities.
- Graded lots, post-harvest and value-added processing - likely overlaps CORE_BACKLOG modules: grading-tables, processing-lines.
- Domain/enterprise names, land and farm planning - likely overlaps CORE_BACKLOG modules: catalog-entities.
- Ancillary custom-job income and contractor rates - likely overlaps CORE_BACKLOG modules: market-prices-premiums.

## Context notes
- All 60 findings are source-verified; none is runtime-probed. No dispatcher probe was run in any of the 11 audits; fixed-seed probe designs live in the stage docs (`08-evidence-and-settlement.md`, `06-same-tick-dependency.md`).
- Richest audits: seam-ordering (7), multi-enterprise-pivot (7), ancillary-dominance-guard, capacity-rebind, domain-activation-tick-set, output-feeds-enterprise and shared-scheduler-arbiter (6 each).
- Explicit duplicates across audits: `Observation.systems` in domain-activation-tick-set#F1 and multi-enterprise-pivot#MP-02; capability assertion in domain-activation-tick-set#F2 and activated-domain-invariants#AD-03; `farm`/`bees` rows in activated-domain-invariants#AD-02 and multi-enterprise-pivot#MP-03; domains gate no tools in activated-domain-invariants#AD-05, multi-enterprise-pivot#MP-07 and domain-activation-tick-set#F4; phantom machine slot in capacity-rebind#F4 and wear-breakdown-capacity#WB-01; resume-path omissions in fuel-reserve-gating#FR-03 and seam-ordering#SO-03.
- Design-scope rather than clear bugs: the ancillary guard being advisory (ancillary-dominance-guard#F3), domains gating only livestock, contractor crew days outside dispatch (capacity-rebind#F1 recommends documenting first), and the manual lay-up branch (wear-breakdown-capacity#WB-02).
- Owner decisions needed: domains gate tools vs display-only (K9); contractor crew days enter dispatch or not (K11); ancillary guard authoritative vs renamed (K8); manual lay-up intended or deleted (K16); plan materializes orders or stays advisory (K18).
- Count style differs: activated-domain-invariants, fuel-reserve-gating, multi-enterprise-pivot, output-feeds-enterprise and seam-ordering use a "Counts:" line; ancillary-dominance-guard, capacity-rebind, domain-activation-tick-set, shared-resource-contention, shared-scheduler-arbiter and wear-breakdown-capacity state counts in bold prose. Totals above are aggregated from the individual finding labels.
