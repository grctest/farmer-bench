# Digest C18 - government-programs
Scope: 8 audits (programs). Severity totals: C0 H9 M33 L34 I0.
Audits digested: crp, eco-biodiversity, eco-carbon-cover, eco-water-quality, eqip-cost-share, feed-disaster-aid, fsa-arc-plc, grazing-disaster-aid

## Clusters
### K1. Ecosystem acre-year can be paid twice because stacking is keyed to the clock year (3 High, 3 Medium; 6 findings across 3 audits)
- Root cause: `ecosystemStackingConflict` compares a candidate's `startedYearIndex` with the current clock year, not the acre-year being verified, and `enroll_ecosystem_market` calls no stacking/duplicate/id guard, so two same-field records both settle the same acre-year once the run crosses into year 1.
- Modules/files: `ecosystem-markets.ts#ecosystemStackingConflict` (:288-299), `#verifyEcosystemCreditsForYear` (:422-494), `#verifyEcosystemCreditsFromState` (:501-579); `advanced-systems.ts#enroll_ecosystem_market` (:1917-2047); season tool `registry/programs.ts:1552-1601`; `programs.ts#programStackingAllowed` (:108-115).
- Representative findings: `eco-biodiversity#EB-01` - same acre-year paid twice; `eco-carbon-cover#EC-01` - same acre-year paid twice; `eco-water-quality#EW-01` - same acre-year paid twice; `eco-carbon-cover#EC-03` - catalog-term tool lacks duplicate/stacking/id guards.
- Fix sketch: key the conflict on the verified acre-year overlap `[yearIndex, yearIndex+1)`; route both enrollment tools through one guard returning `ALREADY_ENROLLED` / `PROGRAM_CONFLICT` / `record id already exists`; correct docs that name `programStackingAllowed`.
- Acceptance: a second same-field enrollment is refused and charges no fee; two records enrolled in one year cannot both verify in a later year; the same program on a different field is still allowed.
- Priority: P1 - direct double payment, but not reachable inside the default year-0 horizon.

### K2. CRP planting violation is never cleared and blocks unrelated programs (1 High, 1 Low; 2 findings across 2 audits)
- Root cause: planting anything on a CRP parcel records a permanent `crp_planting` violation (including `cover_mix`, which the CRP breach check treats as conforming), and conservation compliance checks every violation regardless of year, disqualifying ARC/PLC, Night payments and EQIP; EQIP's own gate considers only `crp_planting`, so other violations do not block it.
- Modules/files: `registry-work-order-planting.ts:847-856`; `engine/compliance.ts#recordViolation` (:1066-1100); `engine/programs.ts#fsaEligibilityForState` (:1055-1058); `registry/programs.ts:1248-1250`, `:1468-1478`, `:990-994`; `transfers-night.ts:338-346`.
- Representative findings: `crp#CR-01` - one planting permanently blocks unrelated programs; `eqip-cost-share#EQ-06` - conservation gate only considers `crp_planting`.
- Fix sketch: record the violation only for non-conforming crops (reuse `CRP_CONFORMING_COVER_CROPS`); scope the compliance check to the current crop year or clear it when the CRP breach settles; feed all conservation violations (or a defined subset) into the EQIP gate.
- Acceptance: `cover_mix` on a CRP parcel leaves ARC eligibility unchanged; corn on CRP still fines, unenrolls and limits ineligibility to the documented window; an open spray-stop violation refuses EQIP.
- Priority: P1 - a single action causes a permanent cross-program lockout.

### K3. ARC benchmark price is caller-supplied and sets the guarantee (1 High; 1 finding)
- Root cause: `record_arc_benchmark` stores `olympicAverageYield * priceCentsPerBu` with the price validated only as a positive integer; the state cross-check validates yields but never price, so the caller controls the ARC guarantee and the 10%-of-benchmark per-acre cap.
- Modules/files: `registry/finance-filings.ts:243-245`; `programs.ts#recordArcBenchmark` (:1410-1467), `#validateArcBenchmarkAgainstState` (:1368-1392); `postFsaArcPlc` (:1620-1664); `fsa.ts#fsaPaymentReadout` (:112-179).
- Representative findings: `fsa-arc-plc#FA-01` - ARC benchmark price is caller-supplied.
- Fix sketch: derive price from `FSA_CALIBRATED_REFERENCE_CENTS[crop]` or reject outside a published band; surface the caller value as `ignoredArgs`; add a price cross-check to `validateArcBenchmarkAgainstState`.
- Acceptance: reference price stores `benchmark == olympicAverageYield * reference` and Night pays the expected ARC amount; a far-above-reference price does not raise the stored benchmark or payment.
- Priority: P1 - bounded economic exploit up to the 12,500,000c per-crop cap.

### K4. FSA payment limit is applied per crop instead of per person (1 High; 1 finding)
- Root cause: `FSA_PAYMENT_LIMIT_CENTS` is applied inside each `arcPaymentCents`/`plcPaymentCents` call with no cumulative per-year total, so corn, soybean and wheat can post up to 37,500,000c against a 12,500,000c limit; the readout mirrors the same per-crop logic.
- Modules/files: `programs.ts:294`, `:373-385`, `:404-416`, `postFsaArcPlc` crop loop (:1488-1717); readout `fsa.ts:163-181`.
- Representative findings: `fsa-arc-plc#FA-02` - payment limit is per crop, not a shared per-person cap.
- Fix sketch: track `fsa_paid_total:<year>` in `programsState.funds`, pass `paymentLimitCents - alreadyPaid` into each helper, emit `FSA_PAYMENT_LIMIT_REACHED`; apply the same remaining limit in the readout.
- Acceptance: one crop can still pay the full 12,500,000c; after corn pays the cap, soybean and wheat pay zero and the notice names the limit.
- Priority: P1 - statutory cap can be tripled in one Night.

### K5. EQIP preapproval can be obtained after the practice work (1 High, 1 Low; 2 findings)
- Root cause: the preapproval marker carries no day and the preapproval tool never inspects completed work orders; the claim rejects only when completed work exists AND no preapproval, so work-then-preapprove-then-claim bypasses the approval-before-practice gate; preapproval also accepts any practice string and never expires in-year.
- Modules/files: `registry/programs.ts#apply_eqip_preapproval` (:1402-1507), claim guard (:897-909), practice validation (:1432-1442).
- Representative findings: `eqip-cost-share#EQ-03` - preapproval after the practice; `eqip-cost-share#EQ-07` - any practice string accepted, no in-year expiry.
- Fix sketch: stamp the preapproval day and reject a claim when completed work predates it (or refuse preapproval when completed work exists); validate practices against a catalog and stamp an expiry or the day-336 deadline.
- Acceptance: preapproval day 10 then work day 20 pays; work day 20 then preapproval day 25 is rejected `PRACTICE_BEFORE_APPROVAL`; an unknown practice is rejected with the known list.
- Priority: P1 - defeats the central EQIP eligibility gate.

### K6. A second disaster-aid filing replaces the first and launders the notice window (2 High; 2 findings across 2 audits)
- Root cause: `recordAidFiling` filters out any existing filing for the same event and year and appends the new one, so `lossDay`, `filedDay`, `acres` and `documents` are caller-mutable after the fact; since the 30-day window is measured from persisted days at claim time, a later `lossDay` turns a late loss timely, and lateness is not checked at filing.
- Modules/files: `disaster-aid.ts#recordAidFiling` (:89-114), notice check (:394-403); `registry/logistics.ts#file_disaster_aid_documents` (:2148-2246).
- Representative findings: `feed-disaster-aid#FD-01` - refiling launders the 30-day notice; `grazing-disaster-aid#GD-01` - same defect.
- Fix sketch: make filings append-only and return `ALREADY_FILED` for a second filing on event+year; enforce `claimNoticeMet` at filing with `DEADLINE_PASSED` and the deadline in the payload.
- Acceptance: re-filing returns `ALREADY_FILED` and the stored loss day is unchanged; a day-45 report of a day-1 loss is rejected at filing.
- Priority: P1 - directly defeats the notice requirement.

### K7. Ecosystem verification has no record-status gate (3 Medium; 3 findings across 3 audits)
- Root cause: `lastVerificationYearIndex` is the only once-gate, so cancelled, expired or rejected records can be re-verified and settled in a later year, reopening closed contracts and defeating permanence accounting.
- Modules/files: `ecosystem-markets.ts:422-494`, `:501-579`; `advanced-systems.ts:2049-2129`.
- Representative findings: `eco-biodiversity#EB-04` - no record-status gate; `eco-carbon-cover#EC-02` - same; `eco-water-quality#EW-03` - same.
- Fix sketch: reject unless `record.status` is `enrolled` or `pending`, with a specific `NOT_ACTIVE` reason.
- Acceptance: an enrolled record verifies once per year; a cancelled record returns `NOT_ACTIVE` with zero credits.
- Priority: P2 - Medium, but it reopens clawed-back contracts.

### K8. Ecosystem measurement uncertainty is caller-declared and defaults to zero (3 Medium; 3 findings across 3 audits)
- Root cause: the credit haircut is an enrollment argument rather than a property of persisted evidence (imagery, soil test, model); omitted it is zero, so only honest callers are penalised.
- Modules/files: `advanced-systems.ts:1976-1984`; `registry/programs.ts:1616-1623`; `ecosystem-markets.ts:379-392`, `:472-483`.
- Representative findings: `eco-biodiversity#EB-05` - caller-declared uncertainty; `eco-carbon-cover#EC-04` - same; `eco-water-quality#EW-04` - same.
- Fix sketch: derive uncertainty from persisted evidence or a published per-measurement default and ignore the caller value, reporting it as `ignoredArgs`.
- Acceptance: stale imagery or a low-precision soil test reduces credits; passing 0 cannot raise credits above the state-derived value.
- Priority: P2.

### K9. Program readouts omit pre-action catalog/eligibility state and name wrong enabling tools (6 Medium; 6 findings across 3 audits)
- Root cause: read tools derive entries only from existing applications or enrollments, so catalog terms, base acres, eligibility, deadlines, enrolled acres and expected payments are invisible before acting, and enabling tools point at readouts or at actions already done.
- Modules/files: `advanced-systems.ts#get_ecosystem_markets` (:284-312); `observe.ts:1308-1368`, `:1364-1368`, `:1371-1403`; `observe-views.ts:1252-1261`; `observe-alerts.ts:920-937`.
- Representative findings: `eco-biodiversity#EB-06` - no ecosystem program enumeration; `eco-carbon-cover#EC-05` - same; `crp#CR-05` - CRP shown only post-enrolment; `fsa-arc-plc#FA-06` - FSA observation/enabling-tool gaps.
- Fix sketch: publish the ecosystem program catalog (id, practice, crops, fee, price, unit, term, permanence, measurement); list all base-acre crops with eligibility and constants in `get_programs`; show CRP eligible parcels, payment and `unenroll_crp`; point hints at the real enabling tools.
- Acceptance: a fresh farm lists base acres, eligibility and constants; `get_ecosystem_markets` lists each program before enrollment; after an ARC election without a benchmark the observation names `record_arc_benchmark`.
- Priority: P2 - blocks Reachable-gate discovery rather than corrupting state.

### K10. Contract term and permanence are metadata only (3 Medium; 3 findings across 3 audits)
- Root cause: the season enrollment tools fix `contractYears = 1`, making `permanenceYears = min(catalog, 1)`, while CRP persists no term, expiry or contract id at all, so multi-year commitments and clawbacks are never experienced.
- Modules/files: `ecosystem-markets.ts:36`, `:68-75`, `:189`, `:409-416`; `registry/leases.ts#enroll_crp` (:2234-2274), `#unenroll_crp` (:2277-2330); `observe.ts:1386-1390`.
- Representative findings: `eco-biodiversity#EB-03` - 5-year contract becomes 1 year; `eco-water-quality#EW-02` - 3-year contract becomes 1 year; `crp#CR-02` - CRP term never persisted, unenroll free.
- Fix sketch: keep `permanenceYears = program.permanence_years` for clawback even when settlement is shortened and disclose it; persist a CRP contract id/start/end, expose expiry, and recover on early termination.
- Acceptance: a season record reports term 1 and full permanence, and cancel still claws back; the CRP readout shows a concrete term and year-1 unenroll returns an early-termination code.
- Priority: P2.

### K11. Disaster recovery cap and dedupe are bypassed across field buckets (2 Medium; 2 findings across 2 audits)
- Root cause: recovery and dedupe keys include the field id or the literal `farm`, so a farm-wide claim and a field claim for one event get separate caps and prior-recovery sums; only already-settled insurance is offset, so aid followed by an indemnity can exceed the per-event ceiling.
- Modules/files: `disaster-aid.ts:161-168`, `:170-221`, `:475-499`; `registry/disaster-aid.ts:71-79`, `:250-263`.
- Representative findings: `feed-disaster-aid#FD-03` - cap bypassed across buckets; `grazing-disaster-aid#GD-02` - buckets plus later insurance.
- Fix sketch: compute prior recovery and insurance for the event across all buckets (or require a field id and key the cap on the event); reserve or reconcile pending insurance when it settles.
- Acceptance: a second claim is denied once the shared event cap is exhausted; a late indemnity still leaves total recovery within the cap or triggers reconciliation.
- Priority: P2.

### K12. The 45-day payment lag is clamped to day 365 (2 Medium; 2 findings across 2 audits)
- Root cause: `dueDay = min(365, reportedDay + 45)` silently shortens the lag for late-season claims (25 days at day 340, 0 at day 365).
- Modules/files: `disaster-aid.ts:525`; `registry/disaster-aid.ts:281-283`.
- Representative findings: `feed-disaster-aid#FD-02` - lag clamped; `grazing-disaster-aid#GD-03` - same.
- Fix sketch: roll the due day into the next year using the existing `dueYearIndex` modulo logic.
- Acceptance: a day-340 claim is due day 20 of the next year; a mid-season claim is still due exactly 45 days later.
- Priority: P2.

### K13. `get_disaster_aid_status` hides active events until a complete filing exists (2 Medium; 2 findings across 2 audits)
- Root cause: the pre-filing status surface drops events without a filing or with an incomplete document set, so the agent cannot discover the event, required documents or notice deadline before doing the work.
- Modules/files: `disaster-aid.ts#disasterAidStatus` (:255-322, esp. :278-284); `registry/quotes.ts:912-950`.
- Representative findings: `feed-disaster-aid#FD-04` - active events hidden; `grazing-disaster-aid#GD-05` - same.
- Fix sketch: list every active eligible event with `filed: false`, required documents, notice deadline and `enablingTool: file_disaster_aid_documents`.
- Acceptance: an active drought with no filing appears with documents and deadline; an event outside its window is not listed.
- Priority: P2.

### K14. CRP enrollment effects are advisory and stacking is farm-wide (2 Medium; 2 findings)
- Root cause: `enroll_crp` reports rent relief and a standing delta that are never applied, and `crp:arc`, `crp:plc`, `crp:eqip` conflicts are evaluated farm-wide although CRP is parcel-scoped, so a standard ARC election makes CRP unreachable.
- Modules/files: `leases.ts#enroll_crp` (:2215-2274); `programs.ts#crpEnrollmentEffects` (:728-758), `#programStackingConflict` (:78-105); `obligations-night.ts#leaseRentNight` (:353+); `registry/programs.ts:1275-1288`.
- Representative findings: `crp#CR-03` - reported effects never applied; `crp#CR-04` - farm-wide stacking conflict.
- Fix sketch: apply the effects or label the object as an unapplied projection with `applied: false`; scope conflicts to the parcel/base-acre crop (or document the exclusivity in `enroll_crp` and `get_programs`).
- Acceptance: with consent the next installment drops by the CRP acre share; an ARC election on corn no longer blocks CRP on an unrelated parcel; CRP plus EQIP on the same parcel still conflicts.
- Priority: P2.

### K15. FSA program-document closure marker is not year-scoped (1 Medium; 1 finding)
- Root cause: `program_docs_closed:arc_plc` carries no year and is never cleared, so closure is permanently satisfied after year 0 and is no longer a settlement precondition.
- Modules/files: `programs.ts:289`, `:799-813`, `:1588-1604`; writer `registry/programs.ts:1954-1966`.
- Representative findings: `fsa-arc-plc#FA-04` - closure marker not year-scoped.
- Fix sketch: key the marker as `program_docs_closed:<year>:<programId>` and accept only the year the payment targets.
- Acceptance: year-0 closure satisfies the year-0 gate; a year-1 payment without a fresh closure is withheld `FSA_DOCUMENTS_INCOMPLETE`.
- Priority: P2.

### K16. EQIP cost basis is over-broad and shareable across practices (1 Medium; 1 finding)
- Root cause: the preferred `program_practice_cost:` basis has no writer, so the basis is either every expense debit from any completed work order on the field or a synthesized `acres x 3,800c`; the duplicate guard is per field and practice, so one expense total can back several claims up to the per-acre cap.
- Modules/files: `registry/programs.ts#resolveEqipCostBasis` (:401-437), `#eqipWorkOrderCostCents` (:362-382), duplicate guard (:292-307), `:940-960`.
- Representative findings: `eqip-cost-share#EQ-02` - over-broad, shareable cost basis.
- Fix sketch: bind work-order costs to the preapproved practice, write the practice-cost marker from a real tool, make the fallback non-payable or a small fraction, and track consumed basis per field-year.
- Acceptance: a cover-crop order funds a cover-crop claim once and a second practice on the same cost is refused; a planting order's expenses do not justify a cover-crop claim.
- Priority: P2.

### K17. Ecosystem evidence is neither binding nor exclusive (2 Medium; 2 findings)
- Root cause: `remote_sensing` programs still issue credits without imagery (a missing order only adds 5% uncertainty and an advisory flag), and habitat evidence backing a certification can also earn biodiversity credits because stacking checks compare ecosystem records only.
- Modules/files: `ecosystem-markets.ts:346-357`, `:463-488`, `:288-299`; `registry/imagery.ts:26-55`; `certifications.ts#certificationHabitatWorkRecorded` (:342-376), `:448-455`.
- Representative findings: `eco-biodiversity#EB-02` - remote sensing without remote-sensing evidence; `eco-biodiversity#EB-07` - one habitat acre backs two claims.
- Fix sketch: reject remote-sensing verification without a fresh imagery order (or document the advisory haircut); add an exclusivity/stacking rule between certification habitat evidence and biodiversity records, or document the overlap as intended.
- Acceptance: imagery-backed records verify at full credits and no-imagery records are rejected; if exclusivity is intended, a second claim on the same acre-year is rejected with a specific code.
- Priority: P2.

### K18. Caller-supplied labels and documents are persisted as evidence (1 Medium, 8 Low; 9 findings across 5 audits)
- Root cause: enrollment and filing paths persist caller strings (`cropId`, document ids, raw acres) without checking them against field stand/history or backing state artifacts, and disaster document requirements are kind-blind.
- Modules/files: `advanced-systems.ts:1967-1975`; `ecosystem-markets.ts:107-118`; `registry/logistics.ts:2176-2192`; `disaster-aid.ts:46-58`, `:223-228`, `:404-419`, `#FORAGE_DISASTER_EVENTS` (:12-19); `registry/disaster-aid.ts:302-314`.
- Representative findings: `grazing-disaster-aid#GD-04` - self-attested document ids; `eco-carbon-cover#EC-07` - unverified `cropId`; `feed-disaster-aid#FD-05` - feed filing requires the grazing document; `feed-disaster-aid#FD-06` - receipt records raw caller acres.
- Fix sketch: derive crop from the field, bind document ids to state artifacts, make the filing tool kind-aware with `aidRequiredDocuments(kind)`, use `verifiedAcres` in the receipt, and qualify events by catalog effect rather than an id allowlist.
- Acceptance: a filing naming unbacked documents is rejected; a feed filing needs only feed inventory and loss evidence; the scheduled quantity equals filed acres; `severe_drought` qualifies.
- Priority: P2.

### K19. Documented helpers and constants are not the live authorities (2 Medium, 5 Low; 7 findings across 5 audits)
- Root cause: allocation, service-factor, rate/pool and fund-key authorities exist in multiple places or have no callers, so calibration changes and documented behavior never reach the live path.
- Modules/files: `programs.ts#allocateExtendedPrograms` (:646-678) versus `registry/programs.ts:995-1019`; `infrastructure-service.ts#fieldInfrastructureServiceFactor` (:227-270); `calibrated-finance.ts:339-358`, `#crpContractYears` (:404-412); `programs.ts:1183-1188`; `registry/programs.ts:94-119`; `disaster-aid.ts:22-40`; `registry/disaster-aid.ts:161-165`.
- Representative findings: `eqip-cost-share#EQ-04` - allocation helper not the live path; `fsa-arc-plc#FA-11` - constant and helper drift; `feed-disaster-aid#FD-07` - rate/pool duplicated; `grazing-disaster-aid#GD-09` - same duplication.
- Fix sketch: route claims through `allocateExtendedPrograms` or delete it; consume or de-claim the service factor; use one source for each rate/pool and one pool-key helper; use the FSA constants and fund-key helpers consistently.
- Acceptance: two competing claims consume the pool in the documented order; a calibration change to the band midpoint changes both cap and report; status and claim read the same pool after the refactor.
- Priority: P2.

### K20. Ecosystem settlement bookkeeping diverges between the manual and Night paths (9 Low; 9 findings across 3 audits)
- Root cause: NAV, settlement stamps and expiry are computed differently by the manual tool and the Night sweep: NAV subtracts an already-expensed fee and ignores pending clawback, manual settlement writes only a free-text note, and absolute-day expiry means no year-0 record settles inside a 365-day horizon.
- Modules/files: `ecosystem-markets.ts#ecosystemNavCents` (:773-782), `:170`, `:624-636`, `:667-759`, `:723-728`; `scoring.ts:941-942`, `:1023`; `advanced-systems.ts:2192-2197`.
- Representative findings: `eco-biodiversity#EB-10` - NAV valuation quirks; `eco-carbon-cover#EC-09` - manual settlement note; `eco-water-quality#EW-10` - auto-settlement unreachable; `eco-carbon-cover#EC-06` - same horizon defect.
- Fix sketch: value the NAV bucket gross and net the pending clawback; stamp `settledYearIndex`/`settledDay` in the manual tool; expire the one-season option at the season boundary or document the manual path as the in-horizon route.
- Acceptance: NAV equals settlement value minus pending clawback; both paths leave identical settled fields and a repeat settle returns `ALREADY_SETTLED`; a one-season record started day 1 settles day 365.
- Priority: P2.

### K21. CRP low housekeeping: sweep marker, `leaseId` schema, rental accounting (3 Low; 3 findings)
- Root cause: the yearly `crp_paid` marker is written even with zero parcels so late enrollment silently forfeits the year, the provider schema omits `leaseId` that the handler reads, and rental is posted gross and unprorated unlike ARC/PLC.
- Modules/files: `transfers-night.ts:361-381`, `:423-472`; `leases.ts:2139-2274`; `src/farmbench/tools/input-schema-fallbacks.json`; `programs.ts:1667-1669`.
- Representative findings: `crp#CR-06` - marker written with nothing paid; `crp#CR-07` - schema omits `leaseId`; `crp#CR-09` - rental neither sequestered nor prorated.
- Fix sketch: set the marker only when a parcel was considered and emit skip notices with reasons; add `leaseId`/`lease_id` to the generated keys; document or apply sequestration and day-based proration.
- Acceptance: enrolling after the sweep reports the next payment day; `exportToolSchemas()` shows `leaseId`; a mid-year enrollment pays a prorated rental.
- Priority: P2.

### K22. FSA remaining low correctness and presentation gaps (7 Low; 7 findings)
- Root cause: hard-coded crop lists, a cash-based AGI proxy, generic `PROGRAM_CONFLICT` mapping, a zero-price fallback, a discarded fall-window election, constant drift and replay notices produce wrong or misleading FSA outcomes at the edges.
- Modules/files: `registry/programs.ts:1166-1172`, `:1252-1257`, `:1302-1324`, `:459-464`; `programs.ts:1051-1054`, `:1605-1617`, `:1676-1715`; `fsa.ts:108-120`; `calibrated-finance.ts:281-287`; `scenario.ts:788-791`; `lat.md/information-programs.md:35`.
- Representative findings: `fsa-arc-plc#FA-05` - hard-coded election crops; `fsa-arc-plc#FA-07` - AGI proxy uses cash; `fsa-arc-plc#FA-09` - missing spot price maximizes payment; `fsa-arc-plc#FA-13` - replay notice claims an unposted payment.
- Fix sketch: gate on `state.programs.baseAcres[cropKey]` after `fsaCropKey`; publish an `agiSource`; map each ineligibility reason to a specific code; withhold on a missing price; validate `filedAcres` before mutating; use constants and fund-key helpers; correct the `lat.md` wording (FA-12).
- Acceptance: oats base can elect ARC/PLC; an AGI breach returns `AGI_CEILING_EXCEEDED`; a missing price withholds; a fall election without `filedAcres` records the election; a replay reports `FSA_ALREADY_PAID`.
- Priority: P2.

## Cross-cutting root causes
- Caller-controlled inputs trusted as state - K3 (benchmark price), K8 (uncertainty), K16 (cost basis), K18 (crop/document/raw acres).
- Persisted markers lack year or term scoping - K1 (acre-year), K2 (never-cleared violations), K10 (contract term), K15 (document closure), K21 (sweep marker).
- Guards or authorities exist but are not wired to the live path - K1, K14, K19.
- Read surfaces show only post-action state - K9, K13.
- Disaster-aid shared helpers carry the same defects across feed and grazing - K6, K11, K12, K13, K18.

## Backlog overlap hints
- programs / CRP / EQIP / FSA - likely overlaps CORE_BACKLOG modules: B702 (CRP enrollment state and conflict check), B996 (persisted document filing and multi-year programme contracts), B703 (field conservation condition), B681/B684 (spot-check mechanics, Night posting, once-only guards), B428 (live deadline dates), B1119 (policy-year scoping).
- disaster aid - likely overlaps CORE_BACKLOG modules: B698 (forage events, loss evaluation, rates, pools, acreage caps, posting, recovery stacking), B697 (pool replenishment), B1113 (indemnity Night posting), B138 (conservation-plan policy).
- ecosystem markets - likely overlaps CORE_BACKLOG modules: B686, B689, B692 (credit rates, uncertainty, evidence resolution, clawback, NAV, multi-year accounting), B1062 (programme terms and registry fees), B1064 (permanence breach and clawback), B1065 (credit value in NAV), B112 (habitat accounting), B694 (certification overlap).
- leases / CRP contract - likely overlaps CORE_BACKLOG modules: B599 (annual rate, term, early-exit clawback, NAV bucket), B601 (stacked conservation programs), B1043 (parcel ownership and leases), B600 (payment posting).

## Context notes
- `fsa-arc-plc` is the richest audit (13 findings, 2 High) and includes a disposition table: the duplicate-claim silence is resolved (`FSA_ALREADY_PAID` now exists), the benchmark enabling-tool half is folded into FA-06, and the FSA receivable NAV caller remains open outside the numbered ids.
- `eco-biodiversity`, `eco-carbon-cover` and `eco-water-quality` are near-identical ecosystem audits; their shared findings (the 01, 03-06 and 08-12 series) are one defect set, not 31 independent bugs.
- `feed-disaster-aid` and `grazing-disaster-aid` share FD/GD-01, 02, 03, 05, 06, 07 and 09; only the insurance-race clause (GD-02) and the event allowlist (GD-08) differ.
- All 8 audits state that no runtime probe was performed; every regression scenario is proposed, not executed. All findings are source-verified except FA-12 (verified against `lat.md`).
- `eqip-cost-share` ids start at EQ-02/EQ-03 with numbering gaps; preserve the ids as given.
- `crp#CR-01` (over-blocking) and `eqip-cost-share#EQ-06` (under-blocking) touch the same conservation gate from opposite directions - an owner decision is needed on which violations gate which programs.
- `fsa-arc-plc#FA-12` is documentation-only and belongs with the `lat.md` corrections rather than a code plan.
