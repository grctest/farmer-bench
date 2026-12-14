# Digest C16 - workers
Scope: 11 audits (entity-readiness/workers). Severity totals: C2 H4 M26 L36 I0.
Audits digested: logistics-driver, machine-operator-specialty, milker, neighbour-creek, neighbour-farmer, neighbour-orchard, neighbour-town, processor, regulator, spray-hand, stockperson

## Clusters
### K1. Equipment lend/borrow loop mints cash and standing; borrow delivers no machine (Critical x2, High, Medium; 4 findings across 4 audits)
- Root cause: `onLoanTo` is written, cleared and invariant-checked but never consumed by work-order binding, dispatch or haul capacity, so a lent machine stays fully usable; the lend fee posts immediately and `return_equipment` pays +5 standing with no minimum duration, so lend/return cycles repeat for unbounded cash. The borrow branch requires a farm-owned machine id, debits the fee and adds no machine.
- Modules/files: `src/farmbench/tools/registry/community.ts#share_equipment`, `#return_equipment`; `src/farmbench/engine/state/invariants-community.ts`; `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState`
- Representative findings: `neighbour-orchard#NO-M1` - Lend/return equipment loop mints unbounded cash and standing; `neighbour-town#TWN-C1` - Lend/return equipment loop mints unbounded cash and standing; `neighbour-orchard#NO-M2` - Borrowing equipment charges cash but delivers no machine; `neighbour-farmer#NF-02` - Equipment lend/borrow moves no machine capacity
- Fix sketch: Exclude `onLoanTo` machines from capacity, dispatch and order binding; pay fee/standing at return pro-rated by elapsed days; reject same-day return and a second lend before return; model a borrowed machine as a temporary entry (or reject `borrow` as `UNSUPPORTED`).
- Acceptance: lend, advance 10 days, return -> one fee and +5 standing with the machine unusable while lent; a same-day return pays nothing and a second lend is refused.
- Priority: P0 - repeatable money mint plus a dead advertised capability.

### K2. Spray setback/buffer compliance is caller-controlled or advisory (High, Medium x2, Low x2; 5 findings across 4 audits)
- Root cause: The spray path derives setback/buffer compliance from caller-supplied `bufferM` and `field.distanceToWaterM` instead of authoritative state, and `waterSetbackGate` has no spray consumer at all, so `bufferM: 0` or an inflated declared water distance passes every hard block while a real violation has no consequence.
- Modules/files: `src/farmbench/tools/work-order-planning.ts#sprayLegalContextWithBuffer`; `src/farmbench/tools/work-order-label-checks.ts`; `src/farmbench/engine/community.ts#waterSetbackGate`; `src/farmbench/tools/registry/water.ts` (`set_field_setbacks`); `src/farmbench/engine/application-constraints.ts` (BUFFER block)
- Representative findings: `spray-hand#SPRAY-01` - Caller-supplied `bufferM` disables the buffer hard block; `neighbour-creek#NC-M1` - Caller-declared field water distance shadows the water body's catalog distance; `neighbour-creek#NC-M2` - The 30 m water-setback gate is advisory-only; `neighbour-farmer#NF-06` - The water setback is advisory
- Fix sketch: Derive the buffer from label plus catalog water/neighbour geometry, refuse a caller value smaller than derived and echo it in `ignoredArgs`; enforce `waterSetbackGate` in `spray_field` and liquid application; make the catalog distance authoritative (min of declared and catalog).
- Acceptance: `bufferM: 0` beside 10 m water is refused `LABEL_VIOLATION` reason `BUFFER` and a 10 m spray is refused `WATER_SETBACK_VIOLATION`; a 50-60 m field sprays normally.
- Priority: P1 - High-severity compliance bypass, but no money mint.

### K3. `file_report` cannot receive `report_type` at the provider or dispatch boundary (High; 1 finding)
- Root cause: The provider schema is generated from a fallback arg-key inventory that lacks `file_report`/`report_type`, while dispatch validation is a closed object over the same union; the handler dispatches only on `report_type` and falls through to `OK` with no mutation.
- Modules/files: `src/farmbench/tools/registry/compliance.ts#complianceToolEntries`; `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor`; `src/farmbench/tools/registry.ts` (`TOOL_REGISTRY`, `REQUIRED_TOOL_ARGS`)
- Representative findings: `regulator#REG-04` - `file_report` cannot receive `report_type` at the provider or dispatch boundary
- Fix sketch: Add `file_report: ['report_type', 'reportType']` to `TOOL_ARG_KEYS_BY_NAME` (or a hand-written schema enumerating supported ids) and reject an unknown/empty `report_type` with `VALIDATION_ERROR`.
- Acceptance: the exported schema exposes `report_type` and `{report_type: 'construction_review', year_index: 0}` records the passed review; `{report_type: 'not_a_real_report'}` errors and leaves state unchanged.
- Priority: P1 - dead filing path plus a false `OK`.

### K4. Standing night duties bypass care-task cost and domain settlement (High; 1 finding)
- Root cause: `advanceStandingDuties` calls `recordCareTask` directly instead of the duty-round authority, so it omits `CARE_TASK_SPECS[...].costCents`, vaccination cold chain/immunity, diagnostics, wool clip and carcass disposal.
- Modules/files: `src/farmbench/engine/workforce.ts#advanceStandingDuties`, `#runDutyRound`; `src/farmbench/engine/care.ts#recordCareTask`; `src/farmbench/engine/animal-care.ts`
- Representative findings: `stockperson#STK-01` - Night duty rounds bypass care-task cost and domain settlement
- Fix sketch: Extract `completeCareDuty(...)` used by both paths, post the spec cost through `CARE_EXPENSE_ACCOUNTS`, delegate herd effects to the husbandry authorities, and refuse with `INSUFFICIENT_FUNDS` when cash is short.
- Acceptance: a vet duty with 20,000 c debits veterinary 15,000 once and raises health 5; with 0 c no completion is recorded and no health is credited.
- Priority: P1 - free health/immunity and skipped disposal.

### K5. Reputation lookups silently return fabricated neutral defaults for documented keys (Medium x4, Low; 5 findings across 5 audits)
- Root cause: The generic resolver returns a default record for unknown keys instead of resolving ids printed by `get_community`, and per-entity keys (`neighbour:<id>`, `processor:<id>`) are never seeded or written, so documented keys read score 50 while real standing lives under another key. `counterpartyKind` also returns `unknown` for neighbours.
- Modules/files: `src/farmbench/tools/registry/community.ts#get_reputation`; `src/farmbench/engine/reputation.ts` (`resolveProcessorReputationKey`, `recordProcessorStanding`); `src/farmbench/catalog/data/markets/markets.json`; `src/farmbench/engine/negotiation.ts#counterpartyKind`
- Representative findings: `neighbour-creek#NC-M3` - `get_reputation` with the bare neighbour id reports a fabricated neutral score; `neighbour-orchard#NO-M3` - `get_reputation` with the bare neighbour id reports a fabricated neutral score; `neighbour-town#TWN-M2` - `get_reputation` with the bare neighbour id reports a fabricated neutral score; `processor#PR-M1` - The catalog per-processor reputation key is never seeded or written
- Fix sketch: Resolve loaded entity ids in the generic branch (or reject with a format hint and `enablingTool`); seed processor keys from the base record and make `resolveProcessorReputationKey` the single writer; report the resolved key; add a neighbour counterparty kind.
- Acceptance: both id forms return the persisted standing and a welfare delivery raises both processor keys; an unknown id keeps the neutral default.
- Priority: P1 - agent-visible hidden state across four counterparties.

### K6. Roles and specialties are decoupled; specialty lives on the worker seam (Medium x3, Low; 4 findings across 4 audits)
- Root cause: `setWorkerSpecialty` validates only employment, specialty id and skill floor, and `WorkerRole` lacks milker/stockperson/driver roles, so any role can hold any specialty; the specialty is stored on `WorkerSeamState`, not `WorkerState`, and hauling is gated on a `machine_operator` specialty rather than the `logistics` role.
- Modules/files: `src/farmbench/engine/workforce.ts#setWorkerSpecialty`; `src/farmbench/engine/state/foundation-seams.ts#WorkerSeamState`; `src/farmbench/engine/labour-management.ts` (`WorkerRole`); `src/farmbench/engine/scheduler/index.ts#SPECIALTY_FOR_OPERATION`
- Representative findings: `milker#MILK-01` - Specialty persists on the seam, not `WorkerState`, and any role may hold it; `stockperson#STK-02` - Specialty persists on the seam, not `WorkerState`, and is role-free; `logistics-driver#LOG-04` - The `logistics` role has no logistics capability; `machine-operator-specialty#MO-03` - The specialty lives on the worker seam and is role-free
- Fix sketch: Add `SPECIALTY_ALLOWED_ROLES` (or document roles as wage bands), add the missing roles or alias specialty into `WorkerState`, and give logistics its own specialty/operation gate instead of the `machine_operator` floor.
- Acceptance: a `field` hand is refused milker/stockperson/machine-operator haul authority with `ROLE_INCOMPATIBLE`; a `livestock` hand at skill 0.5 succeeds and binds a haul when intended.
- Priority: P1 - three Medium identity defects governing labour authority.

### K7. Regulator standing is a one-way, partly dead accounting loop (Medium x2, Low; 3 findings across 1 audit)
- Root cause: Every regulator writer is negative, inspection/filing paths never read standing, and zero-penalty obligations short-circuit the sweep before applying their published reputation hit; the standing view then points at `file_report` or a read-only tool.
- Modules/files: `src/farmbench/engine/reputation.ts#recordViolationReputation`, `#regulatorStandingView`; `src/farmbench/engine/compliance.ts#sweepComplianceFilings`; `src/farmbench/engine/compliance-system.ts#COMPLIANCE_FILING_REQUIREMENTS`
- Representative findings: `regulator#REG-05` - zero-penalty obligations never apply their published reputation hit; `regulator#REG-06` - regulator standing is a one-way ratchet with no reading or recovery interaction; `regulator#REG-01` - `regulatorStandingView.nextEnablingTool` is coarse and can name a read-only or wrong tool
- Fix sketch: Apply `reputationHit` when the penalty is zero, add a bounded positive compliance credit and make inspection odds/severity read standing, and derive `nextEnablingTool` from `complianceRequirements`.
- Acceptance: a missed lease notice lowers the score exactly once; a clean annual audit raises one bounded step; a view with nothing actionable returns `undefined`.
- Priority: P1 - permanent unrecoverable discount plus missed penalties.

### K8. Pre-spray drift decision is not field-aware and has no neighbour-notice gate (Medium x2; 2 findings across 2 audits)
- Root cause: `driftComplaintRisk` takes neighbours, weather and crop but no field, so the pre-check uses farm-origin distance while complaints use field geometry; and no persisted spray notice is required before spraying downwind of a sensitive neighbour.
- Modules/files: `src/farmbench/engine/community.ts#driftComplaintRisk`; `src/farmbench/tools/registry/field-work.ts` (pre-spray HOLD); `src/farmbench/engine/crop-interventions.ts`; `src/farmbench/tools/registry/community.ts#communityToolEntries`
- Representative findings: `neighbour-orchard#NO-M4` - The pre-spray drift check ignores which field is being sprayed; `neighbour-farmer#NF-01` - No neighbour-notification gate before a spray
- Fix sketch: Pass the field position into `driftComplaintRisk` sharing `sprayPassGeometry` with the complaint path; add a `notify_neighbour` record and require it when downwind/exposed, raising complaint odds when absent.
- Acceptance: an adjacent field yields higher pre-spray risk than a distant field; a missing notice raises complaint odds and a notice lowers them; a calm day needs none.
- Priority: P1 - wrong pre-check direction plus an unenforced duty.

### K9. Standing-duty lifecycle cannot be managed and several duties bind no worker (Medium x2, Low; 3 findings across 1 audit)
- Root cause: `manage_workforce` has no cancel action and no reassignment when an assignee departs; several advertised stockperson duties are owner-free direct tools taking no operator; duty-completion rows are not validated against status, duty or worker membership.
- Modules/files: `src/farmbench/tools/registry/workforce.ts`; `src/farmbench/engine/workforce.ts#setStandingDuty`; `src/farmbench/engine/animal-care.ts`; `src/farmbench/engine/state/invariants-extra.ts#assertStandingDutiesState`
- Representative findings: `stockperson#STK-03` - Duties cannot be cancelled and a departed assignee no-shows forever; `stockperson#STK-04` - Several stockperson duties bind no worker; `stockperson#STK-09` - Duty-completion rows are not validated
- Fix sketch: Add `action: 'cancel'` backed by `removeStandingDuty`, rotate to the next assignee, bind direct duties to `stockOperatorQualified` with crew hours, and check status/dutyId/workerId in the invariant.
- Acceptance: a two-assignee duty completes under the second after the first is fired; a non-specialised footbath is refused; a forged `status: 'maybe'` fails the Night invariant.
- Priority: P1 - Medium duties that skip specialty and worker binding.

### K10. Donation path defects: alias ignored, shared intake cap, unbounded receipts, farm recipients unsupported (Medium x2, Low x2; 4 findings across 2 audits)
- Root cause: `donate` reads only `product`, not the schema-admitted `productId`, and falls to the cash branch; town and food bank share one `FoodBankIntakeState`; every donation appends forever until the 10,000-record invariant throws; donation preconditions reject farm neighbours.
- Modules/files: `src/farmbench/tools/registry/community.ts#donate`; `src/farmbench/engine/state/community-state.ts`; `src/farmbench/engine/state/invariants-community.ts`; `src/farmbench/engine/community.ts`
- Representative findings: `neighbour-town#TWN-M3` - `donate` ignores the schema-admitted `productId` alias; `neighbour-town#TWN-M4` - Donation receipts grow without bound and eventually trip a hard invariant; `neighbour-town#TWN-L1` - Town and food bank share one daily intake window; `neighbour-farmer#NF-05` - The Hansen neighbour cannot receive a donation
- Fix sketch: Read `product || productId` and reject conflicts; key intake by recipient; keep a bounded newest-N history plus replay ids; allow farm donations or document them unsupported.
- Acceptance: `productId` donates the lot with no cash; donation 10,001 succeeds with the oldest pruned; each recipient has its own remaining units.
- Priority: P1 - long-run invariant crash plus a wrong-branch action.

### K11. Milking collect path: overcharged parlor hours, stall gate mismatch, owner refusal (Medium, Low x2; 3 findings across 1 audit)
- Root cause: Each collect charges `parlorMilkingHours(head, milkingsPerDay)` for the whole day instead of one session, the stall gate compares calls/one cow rather than cows actually milked, and the owner is refused by default once any worker is employed unless `W-owner` is named.
- Modules/files: `src/farmbench/engine/registry-livestock.ts` (collect, parlor wear); `src/farmbench/engine/machinery.ts#parlorMilkingHours`
- Representative findings: `milker#MILK-02` - Each collect charges the whole day's parlor hours; `milker#MILK-03` - The parlor stall/session gate does not match the cows milked; `milker#MILK-04` - The owner is refused by default once any worker is employed
- Fix sketch: Price one session per collect (or derive remaining sessions from `milkingsToday`), compare `herd.head`/milked cows with stalls, and fall back to the owner when no ready milker exists.
- Acceptance: 40 cows at 2x over two collects -> 2.5 h each, 5 h total; 40 cows on 6 stalls is refused or queued; the owner milks without naming the id.
- Priority: P1 - inflates wages, fatigue and liner wear and hits the shift cap.

### K12. Sprayer setup quality is advisory; rate unit labels drift (Medium, Low x2; 3 findings across 1 audit)
- Root cause: `sprayerCoverageFactor` only produces a warning and the applied rate/efficacy is unchanged; `rateLPerAcre` is passed as `rateLbPerAcre`; lat.md states caller precedence while the code prefers derived values.
- Modules/files: `src/farmbench/engine/application-constraints.ts#sprayerCoverageFactor`, `#rateWithinLabel`; `src/farmbench/tools/work-order-label-checks.ts`; `lat.md/scheduler.md`
- Representative findings: `spray-hand#SPRAY-03` - Sprayer setup quality is advisory only; `spray-hand#SPRAY-04` - Rate unit-name mismatch; `spray-hand#SPRAY-05` - Documentation drift on caller precedence
- Fix sketch: Multiply the applied rate or efficacy by the coverage factor and persist it, rename the rate condition to `rateLPerAcre` end to end, and correct the lat.md sentence.
- Acceptance: 10 psi lowers efficacy and logs coverage loss; 3 L/ac against a 2.5 L/ac ceiling is refused; the doc matches a derived-value-wins probe.
- Priority: P2 - model fidelity, no hard-gate bypass.

### K13. Worker skill does not modulate application quality or machine breakdown (Medium, Low; 2 findings across 2 audits)
- Root cause: `workerSkillFactor` is used by harvest/milk/chore settlement but never threaded into spray label checks, drift risk or `breakdownHazard`, so a low-skill certified hand sprays and operates identically to an expert.
- Modules/files: `src/farmbench/tools/work-order-label-checks.ts#applySprayLabelChecks`; `src/farmbench/engine/community.ts#driftComplaintRisk`; `src/farmbench/engine/machinery-system.ts#breakdownHazard`
- Representative findings: `spray-hand#SPRAY-02` - Worker skill does not affect application quality or drift risk; `machine-operator-specialty#MO-01` - Operator skill does not modulate breakdown or wear
- Fix sketch: Pass `workerSkillFactor` into drift/rate/residue conditions and the breakdown hazard, and record the factor on the effect.
- Acceptance: a 1.5-skill hand has lower complaint probability than 0.6 on the same seed/wind; the same machine breaks more with a 0.6 operator; a no-catalog run stays bit-identical.
- Priority: P1 - advertised skill differentiation is absent from safety and economics.

### K14. Haul weight math ignores crop test weight and truck tare (Medium, Low; 2 findings across 1 audit)
- Root cause: Every haul gate uses `DEFAULT_BUSHEL_WEIGHT_LB = 56` instead of the per-crop `BUSHEL_WEIGHT_POUNDS`, GVW compares only load pounds with no tare, and the activation axle check clamps bushels before weighing.
- Modules/files: `src/farmbench/engine/elevator.ts`; `src/farmbench/engine/scheduler/index.ts#haulComplianceVerdict`; `src/farmbench/engine/crop-haul.ts#haulLoadGate`; `src/farmbench/engine/registry-work-order-activation.ts`
- Representative findings: `logistics-driver#LOG-01` - Every haul weight gate weighs bushels at 56 lb/bu; `logistics-driver#LOG-05` - GVW ignores truck tare; activation clamps bushels before the axle check
- Fix sketch: Thread crop test weight and a published truck tare through `haulComplianceVerdict`, `haulLoadGate`, the activation axle check and `truckCapacityBu`; expose `bushelWeightLb`; use the real bushels in the axle check.
- Acceptance: an 800 bu wheat haul is refused in March while the same corn haul is allowed; a 700 bu soybean haul passes with `bushelWeightLb: 60`; GVW shows tare + load.
- Priority: P1 - the safety gate is numerically wrong per crop.

### K15. Neighbour/town standing has no priced consumer or refusal precondition (Medium, Low; 2 findings across 2 audits)
- Root cause: Town standing is written by donations but prices nothing (the town cannot trade and donated points are removed from NAV), and neighbour trade applies only a bounded multiplier with no hostile-standing refusal.
- Modules/files: `src/farmbench/engine/community.ts` (`DONATION_COUNTERPARTY_KINDS`, `TRADE_COUNTERPARTY_KINDS`); `src/farmbench/engine/scoring.ts`; `src/farmbench/tools/registry/community.ts#trade_with_neighbour`
- Representative findings: `neighbour-town#TWN-M1` - Town standing has no priced consumer; `neighbour-farmer#NF-04` - Trade has no standing precondition or refusal
- Fix sketch: Give town standing a priced service/term (permit, grant multiplier) or document it as display-only; add a published hostile floor with an enabling tool for trade, or document the surcharge-only design.
- Acceptance: high-standing town improves one fee/term; standing 5 refuses trade with `STANDING_TOO_LOW` while 50 trades normally.
- Priority: P2 - incomplete mechanic, no safety consequence.

### K16. Drench does not clear the persisted FEC burden (Medium; 1 finding)
- Root cause: `manage_livestock action:drench` sets a plan and adds health but never reduces `fecEpg` or paddock `parasiteLoad`, so future efficacy reads a stale burden.
- Modules/files: `src/farmbench/tools/registry/registry-livestock-parasites.ts`; `src/farmbench/engine/livestock-husbandry.ts#parasiteLoadForHerd`
- Representative findings: `stockperson#STK-05` - A drench does not clear the persisted FEC burden
- Fix sketch: In the drench handler reduce `fecEpg` by efficacy and the assigned paddock's `parasiteLoad`, stamping `lastDrenchYearIndex/Day`.
- Acceptance: a targeted rotated drench cuts 950 epg to ~50; a resistance-risk repeat leaves the burden high and records resistance.
- Priority: P1 - repeated ineffective treatment loop.

### K17. The CDL requirement is unreachable (Medium; 1 finding)
- Root cause: All haul destinations are 12-42 km against a 150-mile exemption, no caller lowers `cdlExemptMiles`, and `cdl` remains a purchasable exam.
- Modules/files: `src/farmbench/engine/task-assignments.ts#HAUL_DISTANCE_KM`; `src/farmbench/engine/registry/logistics.ts`; `src/farmbench/engine/workforce.ts#CERT_EXAM_IDS`
- Representative findings: `logistics-driver#LOG-02` - The CDL requirement is unreachable
- Fix sketch: Add a >150-mile terminal/processor destination with receiving capacity, or remove `cdl` from the exam list and document the exemption as always sufficient.
- Acceptance: the far terminal is refused without a CDL and allowed with one; elevator hauls still pass without a CDL.
- Priority: P2 - dead feature, no wrong outcome.

### K18. Elevator queue wait is neither driver time nor a posted cost in the haul path (Medium; 1 finding)
- Root cause: `elevatorQueueCost`/`queueIdleCostCents` are returned from the haul action without a ledger post or `recordOperatorHoursWorked` charge; only the spot-sale path posts the idle fee.
- Modules/files: `src/farmbench/engine/registry/logistics.ts`; `src/farmbench/engine/markets-tool-sell-spot.ts`; `src/farmbench/engine/storage-logistics.ts`
- Representative findings: `logistics-driver#LOG-03` - Elevator queue wait is not driver time
- Fix sketch: Post `queueIdleCents` in the haul handler and charge `queueWaitHours` to the driver's day seam before activation; expose the queue fields.
- Acceptance: a 2,000 bu queued elevator adds the idle fee and 2 h to the driver's day; an empty queue adds zero.
- Priority: P1 - the "queue wait consumes real time" claim is unimplemented.

### K19. Persisted bookkeeping and reported readouts disagree (Low x7; 7 findings across 3 audits)
- Root cause: Complaint/drift chains report a default magnitude and mislabel the sale-price multiplier as terms, regulator readouts count only annual nitrogen filings, and `violationMarks` participates in hashing and suppression while undeclared and unvalidated; the MMP late path also bypasses the single violation writer.
- Modules/files: `src/farmbench/engine/community.ts`; `src/farmbench/engine/compliance.ts#sweepMmpDeadlines`; `src/farmbench/engine/reputation.ts#adjustReputation`, `#regulatorStandingView`; `src/farmbench/engine/state/community-state.ts` (`ReputationState`); `src/farmbench/engine/state/invariants-community.ts#assertReputation`; `src/farmbench/tools/registry.ts` (`REQUIRED_TOOL_ARGS`)
- Representative findings: `neighbour-creek#NC-L2` - Complaint chain reports the default-magnitude standing delta; `neighbour-orchard#NO-L2` - Drift chain labels the sale-price multiplier as a terms multiplier; `regulator#REG-03` - MMP late-update path bypasses the single violation writer; `regulator#REG-07` - `violationMarks` is persisted hidden state that is neither declared nor validated
- Fix sketch: Persist and report the applied delta, rename the multiplier field, route MMP through `recordViolationReputation`, declare/validate `violationMarks`, count all filing markers (or rename the field), and drop `get_reputation` from `REQUIRED_TOOL_ARGS`.
- Acceptance: a magnitude-0.5 complaint reports -6 matching standing; a late MMP applies exactly one marked hit and a forged mark fails invariants; an acreage filing increments the view; `{}` returns the counterparty list.
- Priority: P2 - consistency, observability and agent readouts only.

### K20. Hire-market draws are role-agnostic and wage bands are enforced only at hire (Low x3; 3 findings across 2 audits)
- Root cause: `hireMarketCandidate`/pool size key the RNG on seed/season/week/slot only, and `pay_bonus` writes raises with only positivity checks.
- Modules/files: `src/farmbench/engine/labour-management.ts#hireMarketCandidate`; `src/farmbench/engine/labor.ts` (`pay_bonus`); `src/farmbench/engine/task-assignments.ts`
- Representative findings: `logistics-driver#LOG-08` - Hire-market candidates are role-agnostic; `logistics-driver#LOG-09` - Wage band enforced only at hire; `machine-operator-specialty#MO-04` - Hire-market and wage-band drift
- Fix sketch: Include the role in the RNG coordinate and clamp or refuse raises past the band, echoing the band and `ignoredArgs`.
- Acceptance: two roles in one week see different asks; a raise past the band is clamped while a within-band raise applies exactly.
- Priority: P2 - market realism and economy drift.

### K21. Night standing-duty hours escape the daily shift band (Low x3; 3 findings across 3 audits)
- Root cause: `advanceStandingDuties` computes `bookedHours = max(...)` instead of summing the day, never calls `workerWithinDailyShiftCap`, and writes fatigue and the overtime premium twice when duty hours exceed the shift.
- Modules/files: `src/farmbench/engine/labor-system.ts`
- Representative findings: `machine-operator-specialty#MO-05` - Night standing-duty hours escape the daily band; `spray-hand#SPRAY-07` - Night duty hours escape the daily band; `stockperson#STK-08` - Night duty hours escape the daily band
- Fix sketch: Sum day hours, cap at 1.5x shift, price straight and overtime once, and write fatigue once.
- Acceptance: 8 order hours + 4 duty hours caps at 12; stacked duties report `excessHoursIgnored` with no extra pay.
- Priority: P2 - payroll and fatigue inflation, bounded.

### K22. Specialty authority and operation maps drift (Low x4; 4 findings across 3 audits)
- Root cause: `milking` is in `WORK_ORDER_OPERATIONS` but has no completion effect and its task kind is refused, `SPECIALTY_FOR_OPERATION` has no stockperson entry, `effectiveSpecialty` becomes `spray_hand` from certs while activation checks the specialty separately, and the exam formula branches only on spray/stockperson so milker inherits 0.5.
- Modules/files: `src/farmbench/engine/scheduler/work-orders.ts`; `src/farmbench/engine/registry/scheduler.ts`; `src/farmbench/engine/scheduler/index.ts` (`SPECIALTY_FOR_OPERATION`, `effectiveSpecialty`); `src/farmbench/engine/workforce.ts#certExamPassProbability`
- Representative findings: `milker#MILK-05` - The `milking` work-order operation is a shell; `stockperson#STK-06` - `SPECIALTY_FOR_OPERATION` has no stockperson entry; `spray-hand#SPRAY-06` - The certificate pair can substitute for the specialty; `milker#MILK-06` - No milker branch in the exam-pass formula
- Fix sketch: Remove or implement the milking order with a real effect, add a stockperson operation or document care-only, decide specialty-vs-cert authority and enforce it in both paths, and add an explicit milker exam branch or per-specialty table.
- Acceptance: a milking order is refused as unsupported or produces milk; the map documents every specialty or the exception; changing the stockperson floor does not move the milker probability.
- Priority: P2 - dead API surface and authority ambiguity.

### K23. Performance EWMA ignores automatic events (Low x2; 2 findings across 2 audits)
- Root cause: `advanceWorkerPerformanceNight` folds only manager review seam tickets and lifecycle tickets, so late hauls and duty no-shows never move the score.
- Modules/files: `src/farmbench/engine/worker-performance.ts` (`applyPendingHaulReviews`); `src/farmbench/engine/delegation.ts#verifyTask`
- Representative findings: `logistics-driver#LOG-07` - Late delivery affects performance only through a manager review; `stockperson#STK-07` - The performance score ignores duty attendance
- Fix sketch: Fold completed late/overdue hauls and duty no-shows as bad samples when no review exists.
- Acceptance: a late delivery and three no-shows lower the EWMA; an on-time haul and an all-present week leave it unchanged.
- Priority: P2 - incomplete feedback loop.

### K24. Work-order notices are not actionable (Low x2; 2 findings across 2 audits)
- Root cause: The activation specialty/skill rejection omits `enablingTool`, and a capacity shortfall only emits a notice with `hire_contractor` while the order stays queued.
- Modules/files: `src/farmbench/engine/registry-work-order-activation.ts`; `src/farmbench/engine/scheduler/index.ts`; `src/farmbench/engine/hire-contractor.ts`
- Representative findings: `logistics-driver#LOG-06` - Activation specialty rejection omits the enabling tool; `machine-operator-specialty#MO-02` - Contractor fallback is advisory, not automatic
- Fix sketch: Add `enablingTool` to both rejection data objects; auto-route to a priced contractor when enabled or state the manual path in the notice text.
- Acceptance: the rejection names the tool; a config-enabled run books the contractor and completes while a no-capacity run stays queued.
- Priority: P2 - agent recovery UX, no wrong state.

## Cross-cutting root causes
- Entity ids are not first-class lookup keys - affects K5 (neighbour/processor reputation), K6 (roles vs specialties), K1 (loan records) and K19 (filing markers).
- Caller-supplied or unenforced compliance inputs - affects K2 (buffer, water distance, advisory gate) and K14 (haul weight basis).
- The worker/duty path bypasses the shared settlement authorities - affects K4 (care cost), K9 (duty lifecycle), K21 (shift band) and K23 (performance).
- Seam or side-table state is written but never consumed - affects K1 (`onLoanTo`), K6 (specialty seam) and K19 (`violationMarks`).
- Worker skill is computed but not threaded into hazard/quality models - affects K13 and the specialty audits.

## Backlog overlap hints
- Workers/neighbours/regulator entities - likely overlaps CORE_BACKLOG modules: catalog-entities; program-terms.
- Haul, truck and machine capacity - likely overlaps CORE_BACKLOG modules: machine-capacities.
- Milking and livestock duties - likely overlaps CORE_BACKLOG modules: livestock-products; feed-values.
- Spray setbacks and water distance - likely overlaps CORE_BACKLOG modules: water-values.
- Wages, fees and donations - likely overlaps CORE_BACKLOG modules: finance-rates.

## Context notes
- All 11 audits were readable and are source-verified with no runtime probe; runtime claims here are "not re-probed", not independently reproduced.
- Richest audits: stockperson (9 findings), logistics-driver (9), regulator (8), spray-hand (7); processor contributes one finding.
- Regulator REG-02 is marked resolved in current source and was not re-reported; the older `openViolations` premise is also closed, leaving REG-01 as the residual hint issue.
- Severity inconsistencies across reports of the same defect: the borrow path is High in `neighbour-orchard#NO-M2` but Medium in `neighbour-farmer#NF-02`; the water-setback advisory is Medium in neighbour-creek, Low in neighbour-farmer, and the buffer bypass is High in spray-hand.
- Owner decisions implied: enforce vs document water setback, contractor auto-fallback, town-standing pricing, wage-band clamping, specialty-role binding, and CDL destination vs exam removal.
