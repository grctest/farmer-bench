# Digest C15 - workers
Scope: 12 audits (entity-readiness/workers: co-op representative, elevator buyer, equipment operator, farm owner, field worker, flower-cutting crew, food bank, foreman, input supplier, landlord, landlord Hansen, livestock worker). Severity totals: C1 H7 M27 L47 I0.
Audits digested: cooperative-representative, elevator-buyer, equipment-operator, farm-owner, field-worker, flower-cutting-crew, food-bank, foreman, input-supplier, landlord, landlord-hansen, livestock-worker

## Clusters
### K1. Flower-cut completion discards the crew/PPE refusal and settles a zero-hour cut (C1 H1 M3 L1; 6 findings across 1 audit)
- Root cause: `postFlowerCutLabour` refuses when no employed worker, `cut_gloves`, cut rate or shift capacity exists, but `applyFlowerHarvestCompletion` never reads the reason: "no posting" is treated as an owner path, a cash labour charge is posted, the bunch lot is minted and `cutsThisYear` advances. The posting itself checks only employment/PPE/hours (no `flower_cutter` specialty, skill or availability), saturates at 24 h on one worker and keys whole-field postings without a field scope.
- Modules/files: `engine/crop-completion.ts#applyFlowerHarvestCompletion`; `engine/labor.ts#postFlowerCutLabour`, `#flowerCutHoursForAcres`, `#flowerCutPostingKey`, `#FlowerCutLabourState`.
- Representative findings: `entity-readiness/workers/flower-cutting-crew#FCC-03` - completion discards the crew/PPE refusal and completes the cut with a cash charge; `#FCC-02` - per-cut posting checks neither cutter specialty, skill nor availability; `#NEW-01` - whole-field cut posting key is not field-scoped; `#FCC-08` - per-cut hours saturate at 24 h on one worker and ignore crew size.
- Fix sketch: return the refusal non-destructively when `cutLabour.posting === undefined`; require the specialty, min skill and `workerAvailable` in the posting; fold `workerSkillFactor` into the lot value; derive hours from acreage without the 24 h cap and allocate across `HAND_HARVEST_LABOUR[cropId].crewSize`; pass `scope: field.id`; add `assertFlowerCutLabourState` (FCC-09) and a synchronous heat/injury roll (FCC-04).
- Acceptance: no employed worker or no gloves -> harvest refused with field, cut counter and inventory unchanged; two cut-1 fields post separate hours/pay and each lot uses its own factor; a rested skilled cutter mints exactly one lot and advances the counter once.
- Priority: P0 - the Critical fallback bypasses every crew and PPE gate and is the normal path above 1 acre.

### K2. Co-op standing lives in three stores and the premium reads the wrong one (H1 M1 L2; 4 findings across 1 audit)
- Root cause: one co-op relationship persists three standing values with three readers: neighbour standing gates the 2% premium, blended buyer standing gates suspension and the delivery band, and `get_reputation` reads the raw reputation record. A missed delivery writes only the delivery store and a capital-call default writes reputation/neighbour, so no tool reports the standing that gates the premium; the premium constant is also not the applied authority and a cap notice survives a same-Night default.
- Modules/files: `tools/registry/community.ts` premium gate, `get_reputation`; `engine/buyer-standing.ts#getBuyerStanding`; `engine/market-system.ts#applyDeliveryWindowMisses`; `engine/coop-system.ts`.
- Representative findings: `entity-readiness/workers/cooperative-representative#COOP-H1` - standing split across three stores, premium reads a different one than buyer tools report; `#COOP-M4` - a missed co-op delivery is not a co-op default and does not touch the premium gate; `#COOP-L1` - premium threshold constant is published but not the applied authority; `#COOP-L3` - cap-reached notice names `coop_capital_call` after the same Night's default.
- Fix sketch: make `neighbour-coop` the single authority (mirror delivery misses through `adjustNeighbourStanding`, or gate the premium on `getBuyerStanding`), extend `get_reputation` with delivery and neighbour standing, route window misses through a `COOP_DELIVERY_DEFAULT` with published deltas and premium suspension, compare against the published constant, and emit only the default notice when a call defaults.
- Acceptance: a booked-then-missed delivery lowers neighbour standing and the reported buyer score and flips premium eligibility below 65; a non-co-op buyer miss leaves co-op standing untouched; after a cap-reached default the only co-op hint is `pay_coop_call`.
- Priority: P1 - a defaulted or unreliable member can keep a materially misleading premium.

### K3. Non-spot disposal paths skip the shared lien, saleability and reservation gates (H1 M2; 3 findings across 3 audits)
- Root cause: `sellSpotLot` checks reserved quantity but not liens, food-safety holds, withdrawal intervals or severe moisture, and the paths that call it directly (co-op delivery, negotiated sale, donation) never run the shared gate helpers that the spot/elevator/donation branches use. Pledged, held or committed lots can therefore become cash or leave inventory.
- Modules/files: `tools/registry/advanced-systems.ts#settle_negotiated_sale`; `tools/registry/community.ts#deliver_to_coop`, donate branch; `engine/markets.ts#sellSpotLot`; `tools/registry/logistics.ts#assertLotSaleable`, `#lienSaleStatusForLot`.
- Representative findings: `entity-readiness/workers/elevator-buyer#ELEV-H1` - negotiated sale settles without the lien, food-safety or severe-moisture gates; `entity-readiness/workers/cooperative-representative#COOP-M7` - co-op delivery skips the lien-aware sale gate used by other outlets; `entity-readiness/workers/food-bank#FB-M2` - donation can consume a lot reserved for a pending haul or crop-share settlement.
- Fix sketch: call `lienSaleStatusForLot` and `assertLotSaleable`/`lotConsumptionBlock` before pricing in `settle_negotiated_sale` and `deliver_to_coop`; in `donate`, compute reserved quantity as `sellSpotLot` does and refuse with the enabling tool when the donation exceeds the unreserved quantity.
- Acceptance: an unpledged, safe lot still settles normally; a pledged/held/wet lot -> structured refusal with inventory and cash unchanged and no session marked settled; a haul-reserved lot cannot be donated.
- Priority: P1 - compliance and collateral bypass on three cash/inventory exits.

### K4. Rent renegotiation is requested and decided by the tenant (H1 M1 L1; 3 findings across 2 audits)
- Root cause: `decide_rent_renegotiation` applies the caller's accept/refuse and the Night sweep only expires requests; there is no seeded landlord decision. Each accepted request grants +1 landlord standing and reprices rent, so a low commodity cycle compounds rent cuts while standing climbs; the requested rent is also silently replaced by the engine offer.
- Modules/files: `tools/registry/land-auctions.ts#request_rent_renegotiation`, `#decide_rent_renegotiation`; `engine/lease-engine.ts#decideRentRenegotiationForState`, `#renegotiateLeaseRent`, `#expireRentRenegotiations`.
- Representative findings: `entity-readiness/workers/landlord-hansen#LH-H1` - the tenant both requests and decides a rent renegotiation, repeating for rent cuts and standing; `entity-readiness/workers/landlord#LL-03` - the landlord's accept/counter/refuse is made by the agent; `entity-readiness/workers/landlord-hansen#LH-L1` - requested rent is silently replaced by the engine offer.
- Fix sketch: resolve the lessor's answer in the Night pass from standing and the cycle (accept/counter/refuse with the 8% spread); make the agent tool only file requests or respond; cap accepted renegotiations per lease per crop year; remove the +1 standing for an accepted request; echo asked vs repriced rent.
- Acceptance: a low-cycle request is accepted once by the engine and a second same-year request is refused; a high-cycle request is refused and standing drops; the decide call cannot override the engine; the request echoes both rents.
- Priority: P1 - economically exploitable self-approval.

### K5. Input-supplier standing is farmable by place-then-cancel and double-keyed (H1 L3; 4 findings across 1 audit)
- Root cause: `placeInputOrder` credits supplier standing at placement, but `cancelInputOrder` refunds the full non-seed cost and docks only a flat -1, so an order of 50,000 c or more can be cycled cash-neutral for net +1 standing up to the 100 cap (cheaper inputs, better fills). A second write also moves the shared legacy `input_supplier` key, and no view ties band to consequence or names the next tool.
- Modules/files: `engine/input-market.ts#placeInputOrder`, `#cancelInputOrder`, `#inputAvailability`; `engine/input-supplier-standing.ts#withSupplierSettlementStanding`; `engine/reputation.ts#recordInputSupplierStanding`.
- Representative findings: `entity-readiness/workers/input-supplier#NEW-01` - place-then-cancel mints input-supplier standing; `#INS-02` - dual-key write double-counts supplier activity; `#INS-01` - no supplier-specific standing view tying band to consequence and next tool; `#INS-03` - `inputAvailability` takes a 0..1 fraction named `reputation`.
- Fix sketch: credit at delivery (`deliverDueInputOrders`) or persist and dock the exact credited delta; write only `input_supplier:<id>` and treat the legacy key as a read-only fallback; add `inputSupplierStandingView` with both factors and `order_input`; rename/validate the availability fraction.
- Acceptance: place and cancel a 60,000 c order -> score unchanged; a delivered order earns its delta exactly once; supplier A's order does not move supplier B's fallback; passing a raw 50 to `inputAvailability` is rejected or clamped.
- Priority: P1 - standing can be farmed to the maximum band.

### K6. Standing Night duties bypass care cost, settlement and failure surfacing (H1 M1 L3; 5 findings across 1 audit)
- Root cause: `advanceStandingDuties` records a care task without posting `CARE_TASK_SPECS[task].costCents` and without the cold-chain, diagnostics, wool and disposal settlement that `husbandry_task` runs; wages are still charged, so duties are cheaper than advertised. Duties cannot be cancelled, a departed assignee no-shows forever, `phase` is dead and completion rows are not structurally validated.
- Modules/files: `engine/workforce.ts#advanceStandingDuties`, `#runDutyRound`, `#setStandingDuty`; `engine/care.ts#recordCareTask`; `tools/registry/animal-care.ts`; `engine/state/invariants-extra.ts#assertStandingDutiesState`.
- Representative findings: `entity-readiness/workers/livestock-worker#LW-01` - Night standing-duty rounds bypass care-task cost and domain settlement; `#LW-02` - standing duties cannot be cancelled and a departed assignee no-shows forever; `#LW-08` - duty attendance never reaches the performance score; `#LW-12` - duty-completion rows are not structurally validated.
- Fix sketch: extract one `completeCareDuty` called by both round paths that posts the spec cost via `CARE_EXPENSE_ACCOUNTS`, delegates to `vaccinateHerd`/`recordStateDiagnostics`/`applyWoolClip`/disposal and refuses on insufficient cash with `borrow_operating_line`; add `manage_workforce` cancel plus rotation past unavailable assignees; fold duty statuses into `advanceWorkerPerformanceNight`; honour or remove `phase`; validate status/dutyId/workerId.
- Acceptance: a vet duty with enough cash debits exactly 15,000 once and raises health 5; with 0 cash no `present` completion and no care stamp; a fired first assignee rotates to the second; a forged `status:'maybe'` row fails the invariant.
- Priority: P1 - care is delivered without its cost and the herd effects are skipped.

### K7. The `flower_cutter` specialty never qualifies the live harvest (H1 L1; 2 findings across 1 audit)
- Root cause: flower harvests create an operation work order with operation `harvest`, whose specialty is `machine_operator`; nothing ever creates `cut_flowers`, so the `flower_cutter` mapping is dead and the `flower_cut` keys in the care-task and task-kind maps are unreachable.
- Modules/files: `tools/registry-work-order-harvest.ts`; `engine/scheduler/index.ts#SPECIALTY_FOR_OPERATION`, `#operatorQualifiedForOperation`; `engine/workforce.ts#SKILL_REQUIRED_FOR_CARE_TASK`; `engine/task-assignments.ts`.
- Representative findings: `entity-readiness/workers/flower-cutting-crew#FCC-01` - the `flower_cutter` specialty never qualifies the live flower harvest; `#FCC-05` - `flower_cut` keys are unreachable in the care-task and task-kind maps.
- Fix sketch: book flower stands with operation `cut_flowers` (or make the operation crop-aware), keep `cut_flowers: 'flower_cutter'`, and either add `flower_cut` to `TASK_KINDS`/`CARE_TASKS` with a spec and dispatch or remove the dead keys.
- Acceptance: a flower harvest bound to a skilled `flower_cutter` activates and a plain `machine_operator` is refused; `assign_task kind=flower_cut` binds a cutter; a grain harvest still requires `machine_operator`.
- Priority: P1 - the advertised specialty is ineffective and qualified cutters are rejected.

### K8. Daily shift cap, overtime and fatigue are split across authorities (M2 L4; 6 findings across 4 audits)
- Root cause: the work cap is `shiftHours × 1.5` while hire validates `shiftHours ≤ 12`; `recordOperatorHoursWorked` skips the owner; Night duty hours are booked as `max(day, order + duty)` rather than the day's sum; and fatigue/pay are written by both `dailyLaborCycle` and `updateWorkerDay`. Vague-instruction penalties are applied on both the hours and capacity paths, and the `soil_test` enabling-tool ternary is inverted.
- Modules/files: `engine/labor-system.ts` Night hours, `#dailyLaborCycle`, `#updateWorkerDay`; `tools/registry/labor.ts` shift validation, `#workerWithinDailyCap`; `engine/scheduler/index.ts` binding cap; `engine/task-assignments.ts`; `engine/scheduler/capacity.ts` clarity factor; `tools/registry/field-work.ts#soil_test`.
- Representative findings: `entity-readiness/workers/livestock-worker#LW-03` - Night duty hours escape the single daily shift band; `entity-readiness/workers/equipment-operator#OPE-06` - shift is a scheduling bound, not the work cap; `entity-readiness/workers/farm-owner#OWN-05` - two cap authorities and a bypassed daily seam for the owner; `entity-readiness/workers/field-worker#FW-01` - `soil_test` enabling tool is inverted.
- Fix sketch: one cap function summing order and duty hours against `shiftHours × DAILY_SHIFT_CAP_MULTIPLIER`, priced straight/overtime once in `dailyLaborCycle` as the sole fatigue writer; route owner hours through `wellbeing.workedHoursToday`; publish one band description; apply the vague penalty once; swap the `rest_worker`/`set_worker_schedule` enabling tools; bind the night premium to an explicit `runsAtNight` fact (LW-04).
- Acceptance: 8 order hours + 4 duty hours cap at 12 and pay 4 hours at 1.5x once with no double fatigue; 16 x 2 h duties settle at the cap with `excessHoursIgnored`; a fatigued worker gets `rest_worker` and a capped worker `set_worker_schedule`; a non-owner operator's seam is unchanged.
- Priority: P2 - wage overpayment and fatigue double-count, bounded by the cap.

### K9. Owner labour is a parallel representation outside WorkerState seams (M2 L3; 5 findings across 1 audit)
- Root cause: the owner is not in `labour.workers` (the org invariant forbids a persisted `W-owner`), so `workerAvailable`, skill factor, wage settlement and the operator-shift seam never govern the owner; hours/fatigue live in `extendedSystems.wellbeing`, Night hours are not passed to `advanceOwnerWellbeing`, and the hire cap conflates total headcount with the owner's span.
- Modules/files: `engine/labor-system.ts#advanceOwnerWellbeing` call site; `engine/wellbeing-system.ts#advanceOwnerWellbeingTick`; `engine/delegation.ts`; `engine/workforce.ts#workerSkillFactor`; `tools/registry/labor.ts#hire_worker`, `#settleWorkerPay`.
- Representative findings: `entity-readiness/workers/farm-owner#OWN-01` - the owner is not a `WorkerState`; `#OWN-02` - owner night work is not penalised and the fatigue model differs from hired hands; `#OWN-04` - `workerSkillFactor` is always neutral for the owner; `#OWN-06` - the no-wage guarantee is caller-side only.
- Fix sketch: add a read-only `ownerProjection(state)` (or document `wellbeing` as the authority); pass `nightHours` into the wellbeing tick and add Night order hours before reset; cap direct reports separately from headcount; give the owner a published skill basis or document neutrality; add an explicit `W-owner` short-circuit in `settleWorkerPay` and remove the dead `fire_worker` guard.
- Acceptance: one projection agrees with `wellbeing` for hours, fatigue, availability and span; a 4 h Night order leaves higher next-day fatigue than 4 day hours; `settleWorkerPay('W-owner')` returns zero; `hire_worker('W-owner')` still returns `WORKER_ID_RESERVED`.
- Priority: P2 - a split model, with the wellbeing path covering the basics.

### K10. Co-op delivery ignores its booking, capacity, crop and hour contract (M3 L1; 4 findings across 3 audits)
- Root cause: `deliver_to_coop` checks capacity only against booked bushels (so an unbooked or partially booked delivery proceeds), reads a 4,000-bu market capacity while booking/haul read a 6,000-bu receiving capacity, and never checks `crop_ids` or the morning-only delivery slot. The elevator slot report likewise subtracts no farm bookings and copies one aggregate booked count to all seven days.
- Modules/files: `tools/registry/community.ts#deliver_to_coop`; `catalog/data/markets/markets.json`; `catalog/data/grain-handling/receiving.json`; `tools/registry/logistics.ts` booking/haul; `engine/competitor-arena.ts`; `tools/registry/foundation.ts#elevatorSlotReport`; `engine/observe-views.ts` slot slice.
- Representative findings: `entity-readiness/workers/cooperative-representative#COOP-M1` - co-op delivery bypasses the same-day booking it advertises; `#COOP-M3` - the same co-op buyer publishes two different daily capacities; `#COOP-M6` - `deliver_to_coop` ignores the channel's crop list and delivery slot; `entity-readiness/workers/elevator-buyer#ELEV-L2` - slot accounting is coarse and the two slot reads disagree.
- Fix sketch: require a covering booking (consume greedily; `SLOT_REQUIRED` with `schedule_delivery`), derive both capacity reads from one catalog value, enforce `channel.crop_ids` and `deliveryWithinHours` with `OUT_OF_HOURS`, derive per-day NPC bookings and subtract farm bookings in both slot reads.
- Acceptance: a 200-bu booking and delivery agree; an unbooked delivery is refused with inventory and cash unchanged; an unlisted crop or afternoon delivery is refused; after a 200-bu farm booking both slot reads drop by 200.
- Priority: P2 - planning friction and inconsistent published numbers, no direct cash mint.

### K11. Rest and time-off state is silently overwritten or ignored (M1 L2; 3 findings across 3 audits)
- Root cause: `set_worker_schedule` writes `timeOffDays`, `shiftHours` and `housing` unconditionally (no patch semantics), `rest_worker` books a rest night even at fatigue 20, and the time-off branch returns before `settleWorkerPay`, so accrued pay is delayed out of `wagesPayable`.
- Modules/files: `tools/registry/labor.ts#set_worker_schedule`, `#rest_worker`; `engine/labor-system.ts` time-off branch.
- Representative findings: `entity-readiness/workers/equipment-operator#OPE-01` - `set_worker_schedule` silently cancels approved rest; `entity-readiness/workers/livestock-worker#LW-09` - `rest_worker` books a rest night for a rested hand; `#LW-11` - approved time off skips that Night's wage settlement.
- Fix sketch: preserve omitted schedule fields; reject `rest_worker` below the fatigue threshold (or clamp to zero nights); settle accrued pay before the time-off branch, or fold resting hands into `wagesPayable`.
- Acceptance: setting only `escalationContact` keeps `timeOffDays`; fatigue 92 books one night and fatigue 20 is refused; a resting hand with 3,200 c accrued adds it to `wagesPayable` that Night.
- Priority: P2 - a rest booking can be erased and payroll understated.

### K12. One flower cut is priced twice from duplicated rate tables (M1 L1; 2 findings across 1 audit)
- Root cause: `HAND_HARVEST_LABOUR` (crew) and `FLOWER_CUT_HOURS_PER_ACRE` (per-cut wage) declare the same 12 h/ac independently, and the required crew booking plus the per-cut worker wage both price the same hand-cut labour.
- Modules/files: `engine/scheduler/capacity.ts#HAND_HARVEST_LABOUR`; `engine/labor.ts#FLOWER_CUT_HOURS_PER_ACRE`, `#postFlowerCutLabour`; `engine/harvest-logistics.ts#bookCustomCrew`; `tools/registry-work-order-harvest.ts#handHarvestCrewCovers`.
- Representative findings: `entity-readiness/workers/flower-cutting-crew#FCC-07` - one flower cut is charged twice, custom-crew booking plus per-cut worker wage; `#FCC-06` - two per-acre cut-rate authorities.
- Fix sketch: make one rate table authoritative (import one from the other) and choose one settlement authority for crew-covered cuts, recording the split in `HAND_HARVEST_LABOUR`.
- Acceptance: a crew-covered cut posts exactly one labour cost and the other leg is zero or capacity-only; changing the published rate changes both booked hours and crew requirement.
- Priority: P2 - margin distortion, one cut at a time.

### K13. Foreman override and assignment authority are split across predicates (M1 L2; 3 findings across 1 audit)
- Root cause: the 0.9 critical-override floor is compared against `min(delegationQuality, hand performance)` with a default hand score of 0.85, so the override is unreachable at default performance however good the foreman is; the chore allowlist and operation blocklist are separate vocabularies; and a foreman who is the task manager but lacks override conditions gets `NOT_TASK_MANAGER`.
- Modules/files: `engine/delegation.ts` constants, `#taskReviewScore`, `#foremanCanAssign`, `#foremanCanAssignOrder`, `#verifyTask`; `engine/worker-performance.ts`.
- Representative findings: `entity-readiness/workers/foreman#FOR-01` - critical-override floor is unreachable at default performance; `#FOR-02` - two assignment authorities, chore allowlist and operation blocklist; `#FOR-05` - misleading rejection code on failed-critical review.
- Fix sketch: include the reviewer's performance in the override score (or lower/publish the floor); fold both assignment vocabularies into one `foremanAuthorityFor` predicate; return `AUTONOMY_POLICY_BLOCKED` with `set_autonomy_policy` when the reviewer is the manager.
- Acceptance: a foreman at >= 0.9 can override a default hand's failed critical task; a `plant` order delegates while a non-allowlisted chore is refused and spray/harvest are refused by both; a genuinely wrong reviewer still gets `NOT_TASK_MANAGER`.
- Priority: P2 - a dead advertised refinement and confusing recovery hints.

### K14. Reported prices and receipts are not the settled amounts (M2 L2; 4 findings across 2 audits)
- Root cause: the elevator matrix preview passes a moisture `discountCents` that settlement never charges; the legacy numeric `elevatorSettlementCents` overload computes a second formula with no caller; the co-op settlement receipt id is generated but never persisted (replay safety rests on inventory); and the co-op reports premium from `bushels` and a quote price rather than `conformingBushels` and the settled price.
- Modules/files: `tools/registry/logistics.ts#get_elevator_matrix`, `#settle_elevator`; `engine/elevator.ts#elevatorSettlementCents`, `#buildSettlementTicket`; `tools/registry/community.ts#deliver_to_coop`; `engine/markets.ts`.
- Representative findings: `entity-readiness/workers/elevator-buyer#ELEV-M2` - matrix preview prints a moisture discount line that settlement never charges; `#ELEV-L3` - `elevatorSettlementCents` numeric overload is an uncalled legacy formula; `entity-readiness/workers/cooperative-representative#COOP-M2` - delivery settlement receipt id is generated but never persisted; `#COOP-L2` - reported premium and price are not the settled amounts.
- Fix sketch: drop or relabel the moisture preview line and pass the grade haircut the settlement path computes; delegate the numeric overload to `buildSettlementTicket` or deprecate it; persist a keyed `coopSettlements[]` receipt rejecting replays as `ALREADY_SETTLED`; report `conformingBushels` and the settled per-unit price (or echo `sale.revenueCents`).
- Acceptance: preview `settlementCents` equals the cash posted by a later `settle_elevator`; a repeated co-op lot/day returns `ALREADY_SETTLED` with no second posting; a wet lot's reported premium equals the paid premium.
- Priority: P2 - misleading economics and replay safety resting on inventory.

### K15. Buyer and lessor identity is an id string with stale duplicate standing (M2 L3; 5 findings across 3 audits)
- Root cause: the elevator buyer has no named contact entity (only a string folded into the `elevator` key), `elevator-staff` is a frozen duplicate record, negotiation profiles are not validated against the named counterparty, and landlord reads resolve only the first active lease's lessor while the named lessor row carries no per-lessor profile.
- Modules/files: `engine/reputation.ts`; `engine/buyer-standing.ts`; `catalog/data/markets/markets.json`; `tools/registry/advanced-systems.ts#open_negotiation`; `engine/lease-engine.ts#landlordReputationKey`.
- Representative findings: `entity-readiness/workers/elevator-buyer#ELEV-M1` - no named buyer person entity, the buyer is only an id string; `#ELEV-L1` - `elevator-staff` reputation record is a stale duplicate that never moves; `#ELEV-L4` - a buyer negotiation profile can be paired with a non-buyer counterparty; `entity-readiness/workers/landlord-hansen#LH-M1` - NAV and generic reads resolve only the first active lease's lessor.
- Fix sketch: add a named buyer contact entity and resolve `buyer_contact_id` to it; have `get_reputation` resolve staff ids through `buyerStandingKey`; validate the profile kind against the counterparty; price per-lease lessor standing with a per-lease breakdown; allow per-lessor profile overrides or document the global one (LL-05).
- Acceptance: `elevator-staff` and the channel contact report the same live score after a sale; `input_supplier` plus a buyer profile is rejected with no session; two lessors' leases price separately in NAV; an unknown contact still falls back without a second standing.
- Priority: P2 - latent mispricing and identity confusion.

### K16. Skill, role and wage bands are enforced inconsistently (M1 L6; 7 findings across 4 audits)
- Root cause: hire accepts skill 0.3 while work-order binding requires 0.5 and chores can require 0.3; role is a wage label only (specialties are never checked against it); hire-market candidates are drawn without the role; raises via `pay_bonus` bypass the role band; and the operator wage range and hiring-cost descriptions are stale.
- Modules/files: `tools/registry/labor.ts#hire_worker`, `#pay_bonus`; `engine/labour-management.ts#hireMarketCandidate`, wage bands; `engine/workforce.ts#setWorkerSpecialty`; `engine/scheduler/index.ts`; `engine/task-assignments.ts`; `catalog/data/labour/labour.json`.
- Representative findings: `entity-readiness/workers/field-worker#FW-02` - sub-floor hires cannot do field work; `entity-readiness/workers/livestock-worker#LW-05` - the `livestock` role carries no livestock capability; `#LW-07` - wage band enforced only at hire, raises can exceed it; `entity-readiness/workers/equipment-operator#OPE-02` - stale wage range in the contract.
- Fix sketch: publish one skill-floor table (or reuse one constant); add `SPECIALTY_ALLOWED_ROLES` or document that role is only a band; include the role in the hire-market RNG coordinate; clamp or reject raises past `ROLE_WAGE_BAND`; update the contract bands and the hiring-cost description (OPE-03).
- Acceptance: hiring at 0.3 warns about field work and 0.6 does not; `field` + `stockperson` is refused while `livestock` + `stockperson` succeeds; a raise past 2,800 is clamped with `ignoredArgs`; two roles see different candidate asks; an operator at 1,500 c is rejected with `WAGE_OUT_OF_BAND`.
- Priority: P2 - economic identity erosion and misleading bands.

### K17. Food-bank donation has an alias hole, silent caps and unbounded history (M2 L3; 5 findings across 1 audit)
- Root cause: `donate` reads only `product` though the schema admits `productId` (falling into the cash branch); donation receipts are never pruned until a 10,000-record invariant throws; donated-points neutralization uses two different formulas; standing past the 100-point pool is silently wasted; and the food bank has no `trade_with_neighbour` path despite the brief.
- Modules/files: `tools/registry/community.ts` donate branch, `get_community`; `tools/input-schema-fallbacks.ts`; `engine/community.ts#resetFoodBankIntake`, `#pricedStandingPoints`; `engine/state/invariants-community.ts`; `engine/scoring.ts`.
- Representative findings: `entity-readiness/workers/food-bank#FB-M1` - `donate` ignores the schema-admitted `productId` alias and can fall into the cash branch; `#FB-M3` - donation receipts grow without bound and eventually trip a hard invariant; `#FB-L2` - two different formulas neutralize donated standing; `#FB-L3` - donations past the 100-point standing pool silently earn nothing.
- Fix sketch: read `product || productId` and reject conflicting values; cap/prune persisted receipts with a compact replay-id set and expose only the recent slice; share one `pricedStandingPoints`; refuse or warn at the standing cap; document donation-only with `donate` as the `enablingTool` (FB-L1).
- Acceptance: `donate {productId,...}` donates the lot with no cash movement; the 10,001st donation prunes the oldest while the newest id still refuses replay; both standing reads agree after donations then complaints; at the cap a refusal leaves inventory untouched.
- Priority: P2 - a long run crashes the harness and a caller can donate cash by mistake.

### K18. Grazing and crop-share leases lose their defining terms (M1 L1; 2 findings across 1 audit)
- Root cause: `create_lease` always builds a fixed-rent agreement with a plantable crop field (no AUMs, rate, pasture or landlord share), and `settle_negotiated_lease` hard-codes `structure: 'fixed'`, so choosing grazing or crop-share yields fixed behaviour under a different label.
- Modules/files: `tools/registry/leases.ts#create_lease`, `#settle_negotiated_lease`; `engine/lease-engine.ts#leaseStructureSettlement`, `#settleDueCropShare`.
- Representative findings: `entity-readiness/workers/landlord#LL-02` - grazing and crop-share forms lose their defining terms in `create_lease`; `#LL-04` - a negotiated lease is always `fixed`.
- Fix sketch: branch on structure in `create_lease` (require AUMs and create a pasture for grazing; persist `landlordSharePct` and read it in `settleDueCropShare`) and carry the chosen structure through the negotiation session.
- Acceptance: a grazing lease charges AUMs x rate and creates a pasture; 50/50 and 40/60 crop-shares settle differently; a negotiated crop-share persists `structure:'crop_share'`; a fixed lease is unchanged.
- Priority: P2 - the public tool silently mislabels the contract.

### K19. Defaulted co-op call debt is unreachable after the year boundary (M1; 1 finding across 1 audit)
- Root cause: `pay_coop_call` and `coopDefaultExposure` read only the current year's `coop_call_default_cents:<year>` key, while a default in year N leaves the marker in `funds`; in year N+1 observation still advertises the tool but it returns `NO_DEFAULT`, so debt and equity can never be restored.
- Modules/files: `engine/coop-system.ts#coopCallDebtKey`, `#coopDefaultExposure`; `tools/registry/finance.ts#pay_coop_call`; `engine/observe.ts`.
- Representative findings: `entity-readiness/workers/cooperative-representative#COOP-M5` - defaulted-call debt is unreachable across the year boundary.
- Fix sketch: scan every `coop_call_default_cents:*` key (oldest first) in `pay_coop_call` and `coopDefaultExposure`, or clear/roll the marker at the year boundary with a notice.
- Acceptance: default in year 1 and pay in year 2 -> debt settles and equity restores; with no marker -> `NO_DEFAULT` and no posting.
- Priority: P2 - a recovery path dies only after a year rollover.

### K20. Injury roll is a private Night helper with no direct seam (L3; 3 findings across 3 audits)
- Root cause: `rollInjury` is module-private and reachable only by driving a whole Night pass, so deterministic audit/testing of injury requires full Night state.
- Modules/files: `engine/labor-system.ts#rollInjury`.
- Representative findings: `entity-readiness/workers/equipment-operator#OPE-04`; `entity-readiness/workers/field-worker#FW-05`; `entity-readiness/workers/foreman#FOR-03` - `rollInjury` has no direct seam (same defect reported three times).
- Fix sketch: export a pure injury-roll helper (draw plus thresholds) and keep the Night pass as the state writer.
- Acceptance: a fixed-seed unit test forces an injury; an uninjured Night leaves state unchanged.
- Priority: P2 - testability only, no player-facing defect.

### K21. Contract and citation drift across worker docs (L5; 5 findings across 5 audits)
- Root cause: several contracts cite symbols that no longer exist or live elsewhere (`ownerCapacityMultiplier` vs `fatigueCapacityMultiplier`, the delegation Night pass, the machine-capability split, the named landlord premise), and the soil-test hours constant and clamp are registry-owned and unpublished.
- Modules/files: `engine/scheduler/capacity.ts#fatigueCapacityMultiplier`; `engine/delegation.ts#advanceDelegationNight`; `engine/labor-system.ts#dailyLaborCycle`; `engine/scheduler/machine-capability.ts`; `tools/registry/field-work.ts`; `catalog/data/community/landlords.json`.
- Representative findings: `entity-readiness/workers/equipment-operator#OPE-05` - citation drift for calibration/cold-start; `entity-readiness/workers/foreman#FOR-04` - stale Night-helper citation; `entity-readiness/workers/farm-owner#OWN-07` - stale symbol citations; `entity-readiness/workers/landlord#LL-01` - the audit contract's "no named landlord ID" premise is stale.
- Fix sketch: update contracts and docs to current symbol names (and note the named lessor exists); move the soil-test constant beside the engine cost model and publish the 4-hour clamp (FW-06).
- Acceptance: documentation references resolve (`lat check` passes); behaviour unchanged.
- Priority: P2 - documentation only.

## Cross-cutting root causes
- Duplicated authorities for one quantity (standing stores, capacity, rate tables, wage bands, shift caps, settlement formulas) - K2, K8, K10, K12, K14, K15, K16, K17, K18.
- Parallel representations of one actor (owner vs WorkerState, flower-cut posting vs worker gates, Night duties vs husbandry settlement) - K1, K6, K9.
- The beneficiary or caller decides the counterparty's outcome - K2, K4.
- Gates enforced at one entry point only, or caller-side - K3, K5, K8, K11, K16.
- Persisted history grows without an invariant or a consumer - K1 (FCC-09), K6 (LW-12), K17 (FB-M3).
- Private Night helpers block deterministic tests - K20.
- Stale contract citations - K21.

## Backlog overlap hints
- Worker scheduling, rest, payroll and shift caps - likely overlaps CORE_BACKLOG modules: labour-system, finance.
- Owner/worker representation and standing duties - likely overlaps CORE_BACKLOG modules: labour-system, observe.
- Flower cutting crew and hand-harvest contracting - likely overlaps CORE_BACKLOG modules: flower-enterprise, contractor-capacity.
- Co-op, elevator, food bank standing and settlement - likely overlaps CORE_BACKLOG modules: markets, market-system, programs, scoring.
- Input supplier standing - likely overlaps CORE_BACKLOG modules: input-market.
- Landlord leases, structures and rent renegotiation - likely overlaps CORE_BACKLOG modules: leases.
- Foreman autonomy and delegation - likely overlaps CORE_BACKLOG modules: labour-system.
- Slot/capacity reporting - likely overlaps CORE_BACKLOG modules: competitor-arena.
- Standing and identity observation - likely overlaps CORE_BACKLOG modules: observe, facade.
- Lien/residue gates on sale paths - likely overlaps CORE_BACKLOG modules: compliance-system, markets.

## Context notes
- Richest audits: cooperative-representative (11 findings listed), livestock-worker (12), flower-cutting-crew (10, the only Critical), landlord (5 across 14 stages). All 12 audits are source-verified against the current tree with no runtime probe; magnitudes are arithmetic from code, not observed runs.
- Audit inconsistency: the co-op header states M6 / 10 total but lists 7 Medium ids (11 total); the severity totals above count listed ids. The same rent self-decision is Medium in landlord#LL-03 and High in landlord-hansen#LH-H1. `rollInjury` no-seam is reported by three audits (OPE-04, FW-05, FOR-03).
- Audit inconsistency: landlord#LL-01 calls the "no named landlord ID" premise stale while landlord-hansen exists as a separate audit of that named lessor; food-bank#FB-L1 says the brief's `trade_with_neighbour` claim does not match the implemented surface.
- Resolved prior claims: co-op NEW-01 (stale snapshot across due calls) fixed; foreman NEW-01/NEW-02 fixed; flower FCC-01 corrects the older "no specialty" premise (the specialty now exists, the mapping is the gap); equipment prior stale-wage and private-helper items reproduce as OPE-02/OPE-04.
- Owner decisions: owner as a projected WorkerState vs documenting `wellbeing` as the authority; crew booking vs per-cut wage as the flower labour authority; engine-owned landlord decision; food bank donation-only vs trade; which store is the co-op premium authority.
