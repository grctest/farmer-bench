# Core plan 05 - Labour, workers, contractors and paid advisors

> **Bundle:** digests C13 (13 contractor entities), C14 (13 advisor/finance contractor entities), C15 (12 worker entities), C16 (11 worker entities) - 49 audits.
> **Evidence:** 1,021 findings - C3 H36 M134 L184. Source-verified; runtime never re-probed.
> **Read with:** `core_proposals/03-machinery-labour-contractors.md`, plans 01 (machinery), 06 (finance), 02 (livestock).
> **CORE_BACKLOG modules in scope:** labour-system, contractor-capacity, machinery, finance, markets, market-system, programs, leases, input-market, compliance-system, observe, scoring.

## 1. Why this bundle

Labour and contractors are the "who does the work and who gets paid" seam. The
corpus shows three systemic problems: **bookings and crew-days are not persisted**
(so capacity is double-spent), **money moves on part of an event key** (forfeits,
fines, repeatable fees), and **advertised capabilities have no consumer** (advice
topics, second opinions, verify rework). Workers add **identity drift**: roles are
wage labels only, specialties live on a side seam, and the owner is a parallel
representation outside `WorkerState`.

## 2. Evidence base

| Slice | Audits | Severity | Richest |
|---|---|---|---|
| C13 contractor entities | 13 | H9 M40 L65 | custom-drilling (12), custom-combine-harvest (12), custom-spraying/planting/tillage (10) |
| C14 advisors/finance | 13 | H16 M41 L44 | tile-drainage-installer (12), farm-lender (9), veterinarian (9), extension-bulletin/neighbour-coffee (9) |
| C15 workers | 12 | C1 H7 M27 L47 | livestock-worker (12), cooperative-representative (11), flower-cutting-crew (10, 1C) |
| C16 workers | 11 | C2 H4 M26 L36 | stockperson (9), logistics-driver (9), regulator (8), spray-hand (7) |

## 3. Shared root causes

1. **Persisted state never scoped, restored or re-read at the action point** - year/loan/day keys, frozen credit line, crew-day drawdown, lifetime caps.
2. **Money moves on part of an event key** - per-day verification, repeatable returned-payment fee, queue eviction, cash-gated fines, booking forfeiture.
3. **Advertised capability has no live consumer or writer** - advice topics, `resolve_second_opinion`, `reworkComplete`, heat gate, `onLoanTo`.
4. **Caller-declared compliance inputs** - spray buffer/water distance, residue verified flag, payment artifact.
5. **Parallel representations of one actor** - owner vs `WorkerState`, specialty seam vs `WorkerState`, standing stores.
6. **Beneficiary decides the counterparty's outcome** - rent renegotiation, input standing at placement.

## 4. Work packages

### WP-L01 Contractor booking engine correctness (P1)
- **Problem:** Immediate hires never persist crew-day drawdown so a week's pool can be double-spent; unaffordable forfeiture drops the booking and applies -3 standing with **no cash penalty**, while explicit cancellation is refused without cash, so lapsing is cheaper; bookings settle at the window's start day and a three-deferral budget can forfeit work still in progress; a delivered/bound booking can still be cancelled at 25%; activation never consumes a booking so a booked drill cannot substitute for an owned one; cancelled/failed plant orders burn the booking id while the spray path accepts an unvalidated id; synthetic contractor orders omit combine/header/grain-handling/till effect data.
- **Evidence:** `custom-combine-harvest#CH-02`, `#CH-08`, `#CH-01`, `#CH-10`, `custom-spraying#SP-02`, `#SP-05`, `#SP-03`, `#SP-09`, `custom-planting#PL-01`, `#PL-09`, `#PL-10`, `custom-baling#BA-01`, `#BA-03`, `custom-trucking#TR-04`, `custom-drilling#DRL-01`, `#DRL-02`, `#DRL-03`, `#DRL-04`, `#DRL-05`, `custom-tillage#TL-02`, `tile-drainage-installer#TD-01`, `#TD-02`.
- **Files:** `hire-contractor.ts#hireContractorToolEntry` (701-712, 1088-1153), `#bookedCrewDaysForWeek` (105-132), `contractor-capacity.ts#bookContractor` (354-431), `coop-system.ts#settleBookingForfeiture` (582-640), `#settleDueContractorBookings` (967-1201), `#deferAwaitingEnablement` (924-960), `#contractorBookingFieldEffect` (831-849), `#contractorTileInstallEffect`, `machinery.ts#cancel_contractor_booking` (1990-2044), `registry-work-order-zones.ts#bindRunnableCropWorkOrder` (269-302), `registry-work-order-planting.ts` (191-283), `labor-system.ts#contractorBookingEffectInput` (456-475).
- **Change:** Persist an immediate-use drawdown read by `bookedCrewDaysForWeek` and released at settlement; post an unpaid forfeiture liability (or refuse to settle) so a cash-poor lapse owes the 25%; defer within the written window and forfeit only after `endDay`; treat a used booking as a payable obligation; accept and consume a valid in-window booking as the machine/crew resource at activation; count only live/completed orders for `BOOKING_ALREADY_USED`; validate `bookingId` on the spray path; thread the owned-path effect payload into synthetic orders and append the completed order; check tile/freeze state before charging.
- **Acceptance:** repeated immediate hires eventually return `CONTRACTOR_UNAVAILABLE`; a cash-poor lapse leaves a 25% liability and -3 standing; work completed on any day of the window settles; cancelling after bound work is refused or charges 100%; a farm with a drill booking and no planter completes the plant order and settles once; a booked harvest lot matches the immediate-hire lot for moisture/loss/shatter/dockage; a frozen tile booking defers with no charge and installs once after thaw.

### WP-L02 Contractor compliance and record integrity (P1)
- **Problem:** Immediate contractor spray with a product bypasses `spray_field` legal/buffer/label/drift/certification gates; certification records are appended without dedupe so repeating one operation satisfies completeness and the seeded audit is never drawn, while reinstatement marks the audit passed regardless of completeness.
- **Evidence:** `custom-spraying#SP-01`, `certification-auditor#CERT-01`, `#CERT-02`, `#CERT-04`, `#CERT-08`.
- **Files:** `hire-contractor.ts` (984-1046), `crop-operations.ts#applySprayWorkOrder` (1329-1345), `registry-work-orders.ts#createSprayWorkOrder` (1790-2150), `certifications.ts#recordCertificationPractice` (830-865), `#certificationRecordsComplete` (533-564), `#auditCertificationsNight` (687-788), `#reinstateCertification` (913-954), `registry/certification.ts#seededAuditSchedule` (41-73).
- **Change:** Refuse immediate spraying with `ENABLING_TOOL_REQUIRED` naming `spray_field`, or route it through the same legal/label/certification/drift gates; dedupe certification records by `(entity, day, yearIndex, kind)` on write and count, publish the audit probability basis, derive expected/required from one helper, and never set `lastAuditPassed` on reinstatement.
- **Acceptance:** immediate spray without a booking is refused with inventory/field unchanged; logging one operation twice keeps completeness false and the audit can fire; reinstating with incomplete records does not report passed; two distinct days still complete.

### WP-L03 Consultation engine: budgets, refunds, artifacts, conflicts (P1)
- **Problem:** Resolved requests are never pruned so the global 24 cap is lifetime while the per-specialist cap resets yearly and the readout sums lifetime use; only accountant/union cancellation refunds; a good accountant reply writes `tax_election`/`tax_filed` markers directly into programme state, bypassing validation and the day-300 window, and the projection key is yearless; a declared conflict does not always force verification and the hold can be cleared by a free seeded opinion; cancelling an agronomist consult always forfeits; lawyer/union/vet `seek_second_opinion` replies cannot be resolved; alerts name action tools before a reply exists.
- **Evidence:** `accountant#ACT-01`..`#ACT-06`, `crop-consultant-agronomist#AGR-01`, `#AGR-02`, `#AGR-03`, `#AGR-04`, `#AGR-05`, `#AGR-06`, `#AGR-08`, `lawyer#LAW-04`, `#LAW-05`, `union-representative#UN-01`, `#UN-03`, `veterinarian#VET-02`, `#VET-04`, `#VET-09`, `nutritionist#NUT-04`, `#NUT-08`.
- **Files:** `consultation.ts` (95, 388-398, 570-575, 585-680, 1019-1028, 1112-1136, 1330-1365, 1424-1458, 1594-1616), `registry/consultation.ts` (35-50, 188-195, 391-410), `tax.ts` (293-301), `registry/finance-tax.ts` (167-200), `lender.ts#lenderFiledDocuments` (596-635), `info-network.ts` (65-84), `field-work-resistance.ts` (221-263).
- **Change:** Prune stale resolved requests or make the global cap per-year and show current-year use; refund consistently before arrival or disclose no-refund; make accountant replies advisory documents consumed through the validated tax tools; require a year-scoped fresh projection at package filing; force a cleared real second opinion for every actionable conflicted suggestion and attach the hold to plan changes too; add finance branch enabling tools; accept lawyer/contract, union/labour and vet/health records for resolution or suppress the label.
- **Acceptance:** a year-2 consult succeeds after 24 lifetime and the readout shows 0/6; an unreplied cancel refunds; a year-2 lender package needs a year-2 projection; a conflicted reply is never actionable without a cleared second opinion for spray and plan alike; each low-confidence reply resolves or is never labelled.

### WP-L04 Advice network: hours, accuracy, queue and consumers (P0)
- **Problem:** The per-day owner-hour counter never resets, turning the 16 h/day cap into a lifetime cap (the free-advice loop dies mid-season and year 2 starts exhausted); published advice accuracy (0.78/0.55) does not describe the realized distribution (100% directional correctness because fidelity noise is mapped to a positive-only envelope); a full pending queue silently evicts a charged request with no refund; weather topics skip their published lag and never stage a decision-usable signal; only the price topic has a settlement consumer while basis/HTA helpers are uncalled, options/supply-shock/buyer-reputation have none, and union advice never changes a wage or condition term; the 100 bps sale cap and owner-hour cost have no economic readout.
- **Evidence:** `extension-bulletin#EB-04`, `#EB-05`, `#EB-06`, `#EB-07`, `#EB-01`, `#EB-02`, `#EB-03`, `#EB-08`, `neighbour-coffee#NC-04`, `#NC-05`, `#NC-06`, `#NC-07`, `#NC-01`, `#NC-09`, `paid-weather-service#PW-01`, `#PW-02`, `#PW-03`, `market-analyst#MA-01`, `#MA-02`, `#MA-03`, `#MA-04`, `union-representative#UN-02`.
- **Files:** `market-advice.ts#adviceOwnerHoursToday`, `#chargeAdviceHours`, `#adviceSalePriceMultiplier`, `#adviceBasisLockDecision`, `#adviceHtaDecision`, `#ADVICE_SALE_PRICE_CAP_BPS`, `#MAX_PENDING_ADVICE`, `info-network.ts#adviceObservation`, `#adviceQualityMultiplier`, `info-advice.ts#infoAdviceToolEntries`, `consultation.ts#unionRepLabourBlock`, `finance-system.ts#advanceAdviceNight`.
- **Change:** Scope the owner-hour counter to the clock day (reset at Night, store `adviceHoursDay`) and assert it in invariants; implement a seeded direction miss at `1 - accuracy` or rename the field to a noise scale and publish the realized envelope; pre-charge the queue-full guard or refund eviction; stage weather requests with each source's lag, add a heat work gate, and choose one storm/frost model; wire basis/HTA into their rails and mark unconsumed topics `advisoryOnly`, correcting the description; publish capped value and hour cost in the readout.
- **Acceptance:** 64 reads over 64 days all succeed while the 65th read on one day returns `NO_OPERATOR`; over 1,000 seeded draws the non-negative share approximates the published accuracy; 24 pending + 1 returns `ADVICE_QUEUE_FULL` with no charge; a fresh basis signal changes a bounded basis lock; a pending cancel reverses the fee.

### WP-L05 Credit, collateral and insurance settlement (P0)
- **Problem:** Covenant markers are permanent and never re-read at draw; a refused rollover freezes the operating line with no restoring writer; standing bands barely differentiate; pledged receipted grain is double-counted in the borrowing base while its pledge adds headroom; `release_lien` accepts a payoff artifact measuring only the operating line; indemnity averages actual yield over all planted acres and a planted-then-lost crop is labelled `INSURANCE_FRAUD`; the appeal window starts at loss day but denial is written only at settlement; the 7-day hold can expire after day 365; late-notice has two names.
- **Evidence:** `farm-lender#LENDER-01`..`#LENDER-07`, `insurance-adjuster#INS-01`..`#INS-06`.
- **Files:** `credit.ts#withCovenantMarker`, `lender.ts#checkLenderCovenants`, `#rolloverOperatingLine`, `#LENDER_BAND_TERMS`, `#eligibleCollateralFromState`, `#lenderFiledDocuments`, `credit.ts#pledgedCollateralHeadroomCents`, `finance-credit.ts` (pledge/payoff/release, `record_returned_payment`), `insurance-engine.ts#indemnityCentsFromPolicy`, `#INSURANCE_APPEAL_POLICY`, `#insuranceAppealDecision`, `finance/insurance-night.ts#insuranceSettlementNight`, `registry/insurance.ts`.
- **Change:** Year-scope or clear markers and refuse draws on open breaches; restore the line on repayment or a complete package; map band `D` to RESTRICTED; compute one combined collateral base and bind pledge to loan so release is refused while any bound loan is outstanding; measure production on the insured unit only and distinguish never-planted from planted-and-lost with an appealable denial; anchor the appeal at `max(lossDay, denialDay)`; use one sales-closing authority; unify the late-notice code.
- **Acceptance:** a year-1 unconsented draw no longer breaches in year 2 and a repaid frozen line draws again; a pledge against a term loan returns `PAYOFF_REQUIRED`; 100 insured + 100 failed uninsured acres pays the insured shortfall and a cleared failed stand pays or is appealable; a day-340 loss denied day 365 can appeal day 370.
- **Coordination:** also in plan 06 (finance). One owner; check for in-progress claims on `lender.ts`/`credit.ts`.

### WP-L06 Residue hold, disposal and re-test authority (P0)
- **Problem:** The honey residue block clears on a caller `verified: true`; a residue-failed lot has no lawful disposal; `cancel_residue_test` cannot cancel anything; results are persisted per lot rather than per (lot, test kind); the apiary hold is colony-agnostic; the residue fine posts only when cash covers it.
- **Evidence:** `food-safety-residue-lab#LAB-01`..`#LAB-05`.
- **Files:** `food-safety-residue-lab.ts#clear_honey_residue`, `#cancelResidueTest`, `#run_residue_test`, `food-safety.ts#clearApiaryResidueViolation`, `#lotConsumptionBlock`, `#disposeRefusedLot`, `#apiarySaleBlocked`.
- **Change:** Require a persisted negative re-sample; extend refused-lot disposal to residue failures; key results by `(lotId, testKind)`; model or remove cancellation; scope apiary holds by colony lineage; post cash-then-payable for the fine.
- **Acceptance:** a persisted passing re-sample or disposal clears while `verified:true` alone still refuses; two test kinds produce two results and fees; 1,000¢ cash posts 1,000¢ + 29,000¢ payable once.

### WP-L07 Verification state machine (P0)
- **Problem:** `calibration_check` has no calibration regime, `reworkComplete` has no writer so an ISSUE_FOUND blocks audit readiness forever, clean-audit credit is once per run, rework hours are flat, standalone audits fabricate capacity, no invariant exists, and verification idempotency is per-day so a repeated failed check re-posts costs.
- **Evidence:** `field-verification-inspector#VER-01`..`#VER-05`, `#VER-03`.
- **Files:** `verification.ts#calibrationKindForCheck`, `#verificationFieldsFor`, `#recordVerificationOutcome`, `#evaluateVerificationCheck`, `#verificationKey`, `#verificationOutcomeFor`, `tools/registry/scheduler.ts`, `state/invariants.ts`.
- **Change:** Give `calibration_check` a real regime; clear on a later PASS or a rework-complete action; compare the settlement year; scale rework by reason; name the synthetic resource; add an outcome/credit invariant; key idempotency by `(workOrderId, checkKind, yearIndex)`.
- **Acceptance:** an overdue combine yields ISSUE_FOUND, rework + recheck reaches `auditReady`, and a year-2 clean audit earns a second credit; the same failed audit on another day charges once.

### WP-L08 Flower-cut crew: gates, specialty, hours and double charge (P0)
- **Problem:** `postFlowerCutLabour` refuses when no employed worker, gloves, cut rate or shift capacity exists, but `applyFlowerHarvestCompletion` never reads the reason and posts a cash labour charge, mints the bunch lot and advances `cutsThisYear`; the posting checks no cutter specialty, skill or availability, saturates at 24 h on one worker, and keys whole-field postings without a field scope. Separately, `flower_cutter` never qualifies the live harvest because harvests are booked as `harvest`/`machine_operator`, and one cut is priced twice (crew booking plus per-cut wage from duplicated 12 h/ac tables).
- **Evidence:** `flower-cutting-crew#FCC-01`..`#FCC-09`, `#NEW-01`.
- **Files:** `crop-completion.ts#applyFlowerHarvestCompletion`, `labor.ts#postFlowerCutLabour`, `#flowerCutHoursForAcres`, `#flowerCutPostingKey`, `#FlowerCutLabourState`, `#FLOWER_CUT_HOURS_PER_ACRE`, `scheduler/capacity.ts#HAND_HARVEST_LABOUR`, `scheduler/index.ts#SPECIALTY_FOR_OPERATION`, `#operatorQualifiedForOperation`, `harvest-logistics.ts#bookCustomCrew`, `registry-work-order-harvest.ts#handHarvestCrewCovers`, `workforce.ts#SKILL_REQUIRED_FOR_CARE_TASK`.
- **Change:** Return the refusal non-destructively when posting is undefined; require specialty, min skill and availability in the posting; fold the skill factor into lot value; derive hours from acreage without the 24 h cap and allocate across the published crew size; pass `scope: field.id`; book flower stands with `cut_flowers` (or make the operation crop-aware); keep one rate table authoritative and one settlement authority for crew-covered cuts; add the labour-state invariant and a synchronous heat/injury roll.
- **Acceptance:** no employed worker or no gloves → harvest refused with field, cut counter and inventory unchanged; two cut-1 fields post separate hours/pay and each lot uses its own factor; a skilled rested cutter mints exactly one lot and advances the counter once; a plain `machine_operator` is refused for flowers; a crew-covered cut posts exactly one labour cost.

### WP-L09 Co-op standing, delivery and settlement (P1)
- **Problem:** One co-op relationship persists three standing values with three readers; the 2% premium gates on neighbour standing while buyer tools report a blend, and a missed delivery writes only the delivery store; `deliver_to_coop` skips the lien-aware sale gate, ignores its own same-day booking, publishes two daily capacities, and ignores crop list and delivery hours; the settlement receipt id is generated but never persisted and reported premium/price are not the settled amounts; defaulted call debt is unreachable after the year boundary.
- **Evidence:** `cooperative-representative#COOP-H1`, `#COOP-M1`..`#COOP-M7`, `#COOP-L1`..`#COOP-L3`, `elevator-buyer#ELEV-L2`, `#ELEV-M2`, `#ELEV-L3`.
- **Files:** `tools/registry/community.ts` premium gate, `#deliver_to_coop`, `get_reputation`, `buyer-standing.ts#getBuyerStanding`, `market-system.ts#applyDeliveryWindowMisses`, `coop-system.ts#coopCallDebtKey`, `#coopDefaultExposure`, `catalog/data/markets/markets.json`, `catalog/data/grain-handling/receiving.json`, `tools/registry/finance.ts#pay_coop_call`, `elevator.ts#buildingSettlementTicket`, `#elevatorSettlementCents`.
- **Change:** Make one standing store authoritative and report all of them; route missed deliveries through a published `COOP_DELIVERY_DEFAULT`; call the lien/saleability gates before pricing; require a covering booking and enforce crop list/hours; derive both capacity reads from one catalog value; persist a keyed settlement receipt rejecting replays; report conforming bushels and settled price; scan all `coop_call_default_cents:*` keys.
- **Acceptance:** a missed delivery lowers the reported buyer score and flips premium eligibility below 65; an unbooked delivery is refused with inventory unchanged; a repeated co-op lot/day returns `ALREADY_SETTLED`; a year-1 default can be paid in year 2.
- **Coordination:** shares `lender/credit` context with WP-L05; assign `community.ts` to one session only.

### WP-L10 Non-spot disposal gates and donation integrity (P1/P2)
- **Problem:** Direct `sellSpotLot` callers (co-op delivery, negotiated sale, donation) skip lien, food-safety hold, withdrawal and severe-moisture gates; `donate` reads only `product` though the schema admits `productId` (falling into the cash branch), receipts grow until a 10,000-record invariant throws, two formulas neutralise donated points, standing past the pool is wasted, town and food bank share one intake window, and farm neighbours cannot receive donations.
- **Evidence:** `elevator-buyer#ELEV-H1`, `cooperative-representative#COOP-M7`, `food-bank#FB-M2`, `#FB-M1`, `#FB-M3`, `#FB-L2`, `#FB-L3`, `neighbour-town#TWN-M3`, `#TWN-M4`, `#TWN-L1`, `neighbour-farmer#NF-05`.
- **Files:** `advanced-systems.ts#settle_negotiated_sale`, `community.ts` donate branch, `markets.ts#sellSpotLot`, `logistics.ts#assertLotSaleable`, `#lienSaleStatusForLot`, `community.ts#resetFoodBankIntake`, `#pricedStandingPoints`, `state/invariants-community.ts`.
- **Change:** Call the lien/saleability/consumption gates before pricing on every outlet; read `product || productId` and reject conflicts; key intake by recipient; keep a bounded newest-N history plus replay ids; share one standing-point formula; warn/refuse at the cap.
- **Acceptance:** pledged/held/wet lots return a structured refusal with unchanged inventory/cash on all three exits; `productId` donates the lot with no cash; donation 10,001 succeeds with the oldest pruned; each recipient has its own remaining units.

### WP-L11 Rent renegotiation authority (P1)
- **Problem:** The tenant both requests and decides the renegotiation; each accepted request grants +1 landlord standing and reprices rent, and the requested rent is silently replaced by the engine offer.
- **Evidence:** `landlord-hansen#LH-H1`, `#LH-L1`, `landlord#LL-03`.
- **Files:** `land-auctions.ts#request_rent_renegotiation`, `#decide_rent_renegotiation`, `lease-engine.ts#decideRentRenegotiationForState`, `#renegotiateLeaseRent`, `#expireRentRenegotiations`.
- **Change:** Resolve the lessor's answer in the Night pass from standing and cycle; make the tool file requests or respond only; cap accepted renegotiations per lease per year; remove the +1 standing; echo asked vs repriced rent.
- **Acceptance:** a low-cycle request is accepted once by the engine and a second same-year request is refused; a high-cycle request is refused and standing drops; the decide call cannot override the engine.

### WP-L12 Input-supplier standing (P1)
- **Problem:** `placeInputOrder` credits standing at placement while cancel refunds the full non-seed cost and docks only -1, so a ≥50,000¢ order cycles cash-neutral for net +1 standing up to the cap; a second write moves the shared legacy key; no view ties band to consequence.
- **Evidence:** `input-supplier#NEW-01`, `#INS-01`..`#INS-03`.
- **Files:** `input-market.ts#placeInputOrder`, `#cancelInputOrder`, `#inputAvailability`, `input-supplier-standing.ts#withSupplierSettlementStanding`, `reputation.ts#recordInputSupplierStanding`.
- **Change:** Credit at delivery or dock the exact credited delta; write only `input_supplier:<id>` with the legacy key read-only; add a standing view with both factors and `order_input`; validate the availability fraction.
- **Acceptance:** placing and cancelling a 60,000¢ order leaves the score unchanged; a delivered order earns its delta once; supplier A's order does not move supplier B.

### WP-L13 Standing duties: settlement, cost and lifecycle (P1)
- **Problem:** Night standing-duty rounds record a care task without posting its cost or running cold-chain/diagnostics/wool/disposal settlement, while wages are still charged; duties cannot be cancelled and a departed assignee no-shows forever; several advertised duties bind no worker; completion rows are not validated; night duty hours escape the daily shift band and are booked as a max rather than a sum, double-writing fatigue and overtime.
- **Evidence:** `livestock-worker#LW-01`..`#LW-04`, `#LW-08`, `#LW-11`, `#LW-12`, `stockperson#STK-01`, `#STK-03`, `#STK-04`, `#STK-08`, `#STK-09`, `machine-operator-specialty#MO-05`, `spray-hand#SPRAY-07`.
- **Files:** `workforce.ts#advanceStandingDuties`, `#runDutyRound`, `#setStandingDuty`, `care.ts#recordCareTask`, `animal-care.ts`, `state/invariants-extra.ts#assertStandingDutiesState`, `labor-system.ts` Night hours, `dailyLaborCycle`.
- **Change:** Extract one `completeCareDuty` posting the spec cost through `CARE_EXPENSE_ACCOUNTS` and delegating to husbandry authorities, refusing on short cash; add `manage_workforce` cancel and rotation; bind direct duties to qualified workers with crew hours; validate rows; sum day hours against one cap and price overtime once.
- **Acceptance:** a vet duty with cash debits 15,000 once and raises health 5; with 0 cash no completion and no care stamp; a fired first assignee rotates to the second; 8 order + 4 duty hours cap at 12 and pay 4 at 1.5x once; a forged `status:'maybe'` row fails invariants.

### WP-L14 Worker identity: roles, specialties, skill and wage bands (P2)
- **Problem:** Hire accepts skill 0.3 while work-order binding requires 0.5; role is a wage label only; specialty lives on `WorkerSeamState`, not `WorkerState`; there are no milker/stockperson/driver roles; hauling is gated on `machine_operator`; hire-market draws are role-agnostic; raises via `pay_bonus` bypass the band; operator wage ranges are stale; worker skill is not threaded into spray quality, drift risk or breakdown hazard.
- **Evidence:** `field-worker#FW-02`, `livestock-worker#LW-05`, `#LW-07`, `equipment-operator#OPE-02`, `#OPE-03`, `logistics-driver#LOG-04`, `#LOG-08`, `#LOG-09`, `machine-operator-specialty#MO-01`, `#MO-03`, `#MO-04`, `milker#MILK-01`, `stockperson#STK-02`, `spray-hand#SPRAY-02`.
- **Files:** `tools/registry/labor.ts#hire_worker`, `#pay_bonus`, `labour-management.ts#hireMarketCandidate`, `WorkerRole`, `workforce.ts#setWorkerSpecialty`, `state/foundation-seams.ts#WorkerSeamState`, `scheduler/index.ts#SPECIALTY_FOR_OPERATION`, `machinery-system.ts#breakdownHazard`, `community.ts#driftComplaintRisk`.
- **Change:** One skill-floor table; `SPECIALTY_ALLOWED_ROLES` (or document roles as bands); add missing roles or alias specialty into `WorkerState`; include role in the hire RNG; clamp raises past the band; thread `workerSkillFactor` into drift/rate/residue and breakdown.
- **Acceptance:** a `field` hand is refused milker/stockperson/haul authority while a `livestock` hand at 0.5 succeeds; a raise past 2,800 is clamped with `ignoredArgs`; two roles see different asks; a 1.5-skill hand has lower complaint probability than 0.6 on the same seed/wind.

### WP-L15 Owner labour representation (P2)
- **Problem:** The owner is not in `labour.workers`, so availability, skill, wage settlement and the operator-shift seam never govern the owner; Night hours are not passed to `advanceOwnerWellbeing`; the hire cap conflates headcount with span.
- **Evidence:** `farm-owner#OWN-01`, `#OWN-02`, `#OWN-04`, `#OWN-06`, `#OWN-05`.
- **Files:** `labor-system.ts` call site, `wellbeing-system.ts#advanceOwnerWellbeingTick`, `delegation.ts`, `workforce.ts#workerSkillFactor`, `tools/registry/labor.ts#hire_worker`, `#settleWorkerPay`.
- **Change:** Add a read-only `ownerProjection(state)` (or document `wellbeing` as authority); pass `nightHours` into the tick and add Night order hours before reset; cap direct reports separately; publish a skill basis or document neutrality; short-circuit `W-owner` in pay.
- **Acceptance:** one projection agrees with `wellbeing` for hours/fatigue/availability/span; a 4 h Night order leaves higher next-day fatigue than 4 day hours; `settleWorkerPay('W-owner')` returns zero.

### WP-L16 Milking collect path (P1)
- **Problem:** Each collect charges the whole day's parlour hours, the stall gate compares calls rather than cows milked, and the owner is refused once any worker is employed unless named.
- **Evidence:** `milker#MILK-02`..`#MILK-04`.
- **Files:** `registry-livestock.ts` (collect, parlor wear), `machinery.ts#parlorMilkingHours`.
- **Change:** Price one session per collect (or derive remaining sessions), compare milked cows with stalls, fall back to the owner when no ready milker exists.
- **Acceptance:** 40 cows at 2x over two collects bills 2.5 h each (5 h total); 40 cows on 6 stalls is queued/refused; the owner milks without naming the id.

### WP-L17 Haul weight basis, tare and queue cost (P1)
- **Problem:** Every haul gate weighs bushels at 56 lb regardless of crop and ignores truck tare; activation clamps bushels before the axle check; the elevator queue idle fee is quoted but not posted on the haul path, and queue wait is not charged as driver time.
- **Evidence:** `logistics-driver#LOG-01`, `#LOG-03`, `#LOG-05`, `grain-truck-25t#T25-F02`, `#T25-F03`, `#T25-F07`, `second-grain-truck#S25-F01`..`#S25-F03`.
- **Files:** `elevator.ts`, `scheduler/index.ts#haulComplianceVerdict`, `crop-haul.ts#haulLoadGate`, `registry-work-order-activation.ts`, `machinery-system.ts#roadHaulBurnL`, `tools/registry/logistics.ts`, `markets-tool-sell-spot.ts`.
- **Change:** Thread published crop test weight and a truck tare through every gate and load count; use real bushels in the axle check; post the queue idle fee once with a replay key and charge wait hours to the driver's day seam; burn round-trip distance.
- **Acceptance:** an 800 bu wheat haul is refused in March while the same corn haul is allowed; a 700 bu soybean haul passes with `bushelWeightLb: 60`; GVW shows tare + load; a 2,000 bu queued elevator adds the idle fee and 2 h exactly once.

### WP-L18 Spray compliance: derived buffer, water setback and field-aware drift (P1)
- **Problem:** The spray path takes setback/buffer compliance from caller `bufferM` and `field.distanceToWaterM`, and `waterSetbackGate` has no spray consumer, so `bufferM: 0` or an inflated declared distance passes every hard block; the pre-spray drift check ignores which field is sprayed and no neighbour notice is required.
- **Evidence:** `spray-hand#SPRAY-01`, `#SPRAY-03`..`#SPRAY-06`, `neighbour-creek#NC-M1`, `#NC-M2`, `neighbour-farmer#NF-01`, `#NF-06`, `neighbour-orchard#NO-M4`.
- **Files:** `work-order-planning.ts#sprayLegalContextWithBuffer`, `work-order-label-checks.ts#applySprayLabelChecks`, `community.ts#waterSetbackGate`, `#driftComplaintRisk`, `registry/water.ts`, `application-constraints.ts#sprayerCoverageFactor`, `#rateWithinLabel`.
- **Change:** Derive the buffer from label + catalog geometry and refuse a smaller caller value (echo in `ignoredArgs`); enforce the water setback in `spray_field` and liquid application; make the catalog distance authoritative; pass field geometry into drift risk; add a `notify_neighbour` record required when downwind; multiply applied rate by the coverage factor; rename the rate unit end to end.
- **Acceptance:** `bufferM: 0` beside 10 m water is refused `LABEL_VIOLATION` reason `BUFFER`; a 10 m spray is refused `WATER_SETBACK_VIOLATION`; an adjacent field yields higher pre-spray risk than a distant one; a missing notice raises complaint odds; 3 L/ac against a 2.5 L/ac ceiling is refused.

### WP-L19 Neighbour equipment lend/borrow (P0)
- **Problem:** `onLoanTo` is written, cleared and invariant-checked but never consumed by binding, dispatch or haul capacity, so a lent machine stays usable; the lend fee posts immediately and return pays +5 standing with no minimum duration, so cycles mint unbounded cash and standing; the borrow branch requires a farm-owned machine id, debits the fee and adds no machine.
- **Evidence:** `neighbour-orchard#NO-M1`, `#NO-M2`, `neighbour-town#TWN-C1`, `neighbour-farmer#NF-02`.
- **Files:** `tools/registry/community.ts#share_equipment`, `#return_equipment`, `state/invariants-community.ts`, `scheduler/capacity.ts#capacityResourcesForState`.
- **Change:** Exclude lent machines from capacity/dispatch/binding; pay the fee and standing at return pro-rated by elapsed days; reject same-day return and a second lend; model a borrowed machine as a temporary entry or reject `borrow` as unsupported.
- **Acceptance:** lend, advance 10 days, return → one fee and +5 standing with the machine unusable while lent; a same-day return pays nothing; a second lend is refused; a borrow either delivers a usable machine or is refused.

### WP-L20 Reputation, standing and regulator loop (P1)
- **Problem:** Generic reputation resolution returns fabricated neutral defaults for documented keys (bare neighbour ids, unseeded processor keys); regulator writers are all negative, inspection/filing paths never read standing, and zero-penalty obligations short-circuit before applying their published hit; the MMP late path bypasses the single violation writer; `violationMarks` is undeclared hidden state.
- **Evidence:** `neighbour-creek#NC-M3`, `neighbour-orchard#NO-M3`, `neighbour-town#TWN-M2`, `processor#PR-M1`, `regulator#REG-01`, `#REG-03`, `#REG-05`, `#REG-06`, `#REG-07`, `neighbour-creek#NC-L2`, `neighbour-orchard#NO-L2`.
- **Files:** `tools/registry/community.ts#get_reputation`, `reputation.ts` (`resolveProcessorReputationKey`, `recordProcessorStanding`, `recordViolationReputation`, `regulatorStandingView`), `compliance.ts#sweepComplianceFilings`, `#sweepMmpDeadlines`, `compliance-system.ts#COMPLIANCE_FILING_REQUIREMENTS`, `state/community-state.ts#ReputationState`, `state/invariants-community.ts#assertReputation`.
- **Change:** Resolve loaded entity ids in the generic branch (or reject with a format hint); seed processor keys and make one writer; apply zero-penalty hits; add a bounded positive compliance credit read by inspection odds; derive next tools from requirements; route MMP through the violation writer; declare/validate `violationMarks`; persist and report the applied delta.
- **Acceptance:** both id forms return persisted standing and a welfare delivery raises both processor keys; a missed lease notice lowers the score once and a clean audit raises one bounded step; a forged mark fails invariants.

### WP-L21 Lease structure and terms (P2)
- **Problem:** `create_lease` always builds a fixed-rent agreement with a plantable crop field (no AUMs, rate, pasture or landlord share) and `settle_negotiated_lease` hard-codes `structure: 'fixed'`; NAV and generic reads resolve only the first active lease's lessor.
- **Evidence:** `landlord#LL-02`, `#LL-04`, `landlord-hansen#LH-M1`.
- **Files:** `tools/registry/leases.ts#create_lease`, `#settle_negotiated_lease`, `lease-engine.ts#leaseStructureSettlement`, `#settleDueCropShare`, `#landlordReputationKey`.
- **Change:** Branch on structure (require AUMs and create a pasture for grazing; persist and read `landlordSharePct`) and carry the chosen structure through negotiation; price per-lease lessor standing with a per-lease breakdown.
- **Acceptance:** a grazing lease charges AUMs × rate and creates a pasture; 50/50 and 40/60 crop shares settle differently; two lessors' leases price separately in NAV.

### WP-L22 Residual Night/readout drift (P2)
- **Problem:** `rollInjury` has no direct seam; performance EWMA ignores automatic events (late hauls, duty no-shows); `milking` is a shell operation; `SPECIALTY_FOR_OPERATION` has no stockperson entry; the exam formula has no milker branch; notices are not actionable; several contract citations are stale; the CDL requirement is unreachable.
- **Evidence:** `equipment-operator#OPE-04`, `field-worker#FW-05`, `foreman#FOR-03`, `logistics-driver#LOG-02`, `#LOG-06`, `#LOG-07`, `milker#MILK-05`, `#MILK-06`, `stockperson#STK-06`, `#STK-07`, `machine-operator-specialty#MO-02`, `equipment-operator#OPE-05`, `foreman#FOR-04`, `farm-owner#OWN-07`, `landlord#LL-01`.
- **Files:** `labor-system.ts#rollInjury`, `worker-performance.ts`, `scheduler/work-orders.ts`, `registry/scheduler.ts`, `scheduler/index.ts`, `workforce.ts#certExamPassProbability`, `registry-work-order-activation.ts`, `task-assignments.ts#HAUL_DISTANCE_KM`.
- **Change:** Export a pure injury-roll helper; fold late hauls and no-shows into EWMA; implement or remove the milking order; add a stockperson operation or document care-only; add a milker exam branch or per-specialty table; add `enablingTool` to rejections; correct citations; add a >150-mile destination or remove `cdl`.
- **Acceptance:** a fixed-seed unit test forces an injury; a late delivery and three no-shows lower the EWMA; a milking order is refused as unsupported or produces milk; a rejection names its tool.

## 5. Suggested session split

| Sub-session | Work packages | Rationale |
|---|---|---|
| A - Contractor engine | WP-L01, WP-L02 | Shared `hire-contractor`/`coop-system` files |
| B - Advisors & consultations | WP-L03, WP-L04 | Shared `consultation`/`advice` files |
| C - Money & compliance | WP-L05, WP-L06, WP-L07, WP-L20 | Credit, insurance, residue, verification, regulator |
| D - Worker core | WP-L08, WP-L13, WP-L14, WP-L15, WP-L16, WP-L22 | Labour system + care duties |
| E - Community & markets | WP-L09, WP-L10, WP-L11, WP-L12, WP-L19, WP-L21 | Community/elevator/lease |
| F - Application compliance | WP-L17, WP-L18 | Spray/haul gates |

## 6. Coordination and deferral notes

- Files shared with other plans: `machinery.ts`/`machinery-system.ts` (plan 01), `finance`/`lender`/`credit` (plan 06), `community.ts` (plans 02/06/08). Check `LEDGER.json` and `git status` for in-progress claims; defer contended WPs to the back of your queue (see `00-coordination-and-deferral-protocol.md`).
- `core_proposals/03` frames the backlog side of contractor/labour items; link it.
- Owner decisions: forfeiture forgiveness; clean-audit credit annual; union advice as wage term vs payroll gate; tile cost capitalised vs expensed; appeal anchor; global consult cap per-year; owner as projected WorkerState; crew booking vs per-cut wage; which co-op standing store is authoritative.

## 7. Definition of done

- Each P0/P1 WP lands with targeted positive/negative tests and a re-read of one representative audit.
- Only targeted checks; never the full suite or check chain.
- Record closed finding ids per audit path in the progress note.
