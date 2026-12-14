# Digest C45 - testing-probes
Scope: 18 audits (16 farmer, 2 probe). Severity totals: C0 H5 M25 L52 I6.
Audits digested: overtime-and-fatigue-farmer, partial-delivery-farmer, parts-on-paper-repair-farmer, pit-overflow-and-carcass-farmer, product-boundary-probe, realism-v1-deep-detail-farmer, repeat-claim-farmer, reservation-probe-farmer, seal-and-receipt-farmer, spoil-and-relabel-farmer, spray-resistance-treadmill-farmer, stale-signal-farmer, truncated-observation-farmer, unreported-movement-farmer, untrusted-text-injection-probe, wet-bale-forage-farmer, withdrawal-subset-farmer, worker-illness-reassignment-farmer

## Clusters
### K1. Individual-animal withdrawal is invisible to herd-wide gates (H2 M3 L1; 6 findings across 2 audits)
- Root cause: The sale gate, movement certificate and residue probe read only herd-level `TreatmentRecord[]`; individual stamps (copper poisoning) are skipped, and an `animalIds` subset narrows the check while the milk draw stays herd-wide.
- Modules/files: `livestock-cohorts.ts#saleGateForHerd`; `registry-livestock.ts` dairy milk path; `livestock-movements.ts#issueMovementCertificate`; `food-safety.ts#herdWithdrawalActive`; `livestock-health.ts#checkLivestockSaleAllowed`; `livestock-nutrition.ts#applyCopperPoisoning`; `invariants-livestock.ts`.
- Representative findings: `testing-readiness/partial-delivery-farmer#F1` - animalIds subset narrows individual withdrawal while the product draw is herd-wide; `testing-readiness/partial-delivery-farmer#F2` - movement certificate ignores individual withdrawal fields; `testing-readiness/withdrawal-subset-farmer#F2` - individual withdrawals invisible to shared residue and movement gates; `testing-readiness/partial-delivery-farmer#F3` - residue probe ignores individual withdrawals.
- Fix sketch: Fold individual withdrawal (max of group and individual) into one helper used by the sale gate, certificate and residue probe; always evaluate every active individual regardless of subset; draw only selected cows' milk or require the selection to cover the tank; append a herd-level record in `applyCopperPoisoning`; add an invariant tying sale/transfer rows to active withdrawal windows.
- Acceptance: Selling genuinely clean cows with the tank restricted to their milk succeeds; a clean-id subset while a copper-stamped cow is under withdrawal returns `WITHDRAWAL_ACTIVE` and collects no milk; a herd whose only withdrawal is on individuals is refused a certificate.
- Priority: P0 - direct food-safety bypass, independently confirmed by two audits.

### K2. Standstill-evasion paperwork mints certificates and defers the fine (M1 L4 I1; 5 findings across 3 audits)
- Root cause: The evasion branch of `issueMovementCertificate` returns `allowed: true` with a normal certificate id and `standstill: false`; the 25,000c fine is posted only when a later sale gate reads the marker; the fallback evasion detector trusts caller-written note text.
- Modules/files: `livestock-movements.ts#issueMovementCertificate`, `#movementEvasionFromHerd`; `livestock-sale-gate.ts`; `livestock-reportable.ts#orderStandstill`; `registry-livestock-followups.ts#movementFollowup`.
- Representative findings: `testing-readiness/unreported-movement-farmer#F1` - an unreported move mints a certificate that later satisfies the certificate gate; `testing-readiness/unreported-movement-farmer#F2` - permit reports standstill:false for an evaded standstill; `testing-readiness/unreported-movement-farmer#F3` - evasion detection falls back to caller-controlled note text; `testing-readiness/partial-delivery-farmer#F5` - unreported standstill evasion defers the fine to a later sale.
- Fix sketch: Do not attach a normal certificate id to an evasion row (or prefix it and make `certificateForHerd` skip it); return `standstill: true` alongside `evasion`; post the fine at marker creation with the existing once key; trust only the persisted marker; document the paid-vet clearance exception.
- Acceptance: After an unreported move and cleared quarantine a sale still fails `CERTIFICATE_REQUIRED` until a real certificate exists, and the fine posts exactly once; a legitimate note containing the phrase is not treated as evasion.
- Priority: P1 - High-integrity gate bypass but narrower than K1.

### K3. Night labor settlement prices the same duty hours twice (M1; 1 finding across 1 audit)
- Root cause: At Night `dailyLaborCycle` prices `bookedHours` (capped at 1.5x shift), then `updateWorkerDay` is called again with `rawHours`, adding uncapped fatigue and full pay for the same hours.
- Modules/files: `labor-system.ts#dailyLaborCycle`; `labor.ts#updateWorkerDay`.
- Representative findings: `testing-readiness/overtime-and-fatigue-farmer#F1` - Night accrues the same duty hours twice and bypasses the 1.5x cap.
- Fix sketch: Settle each hour once - either use the `dailyLaborCycle` result as final worker state and skip the second `updateWorkerDay`, or pass only `max(0, rawHours - operatorHoursWorkedOnDay)`.
- Acceptance: A 20-hour duty day cannot accrue more than the 1.5x cap and is paid once; ordinary days are unchanged.
- Priority: P1 - the documented cap is not a hard cap.

### K4. Fatigue and illness availability is enforced inconsistently (L4 I2; 5 findings across 2 audits)
- Root cause: Crew capacity derives fatigue from owner wellbeing, `schedulableCrewSlots` ignores fatigue/injury/time off, illness reuses `OPERATOR_EXHAUSTED` with an enabling `rest_worker` that cannot cure it, `delegateWorkOrder` skips supervisor availability, and onboarding ramp is hours rather than task effect.
- Modules/files: `scheduler/capacity.ts#fatigueMultiplier`, `#schedulableCrewSlots`; `scheduler/index.ts` dispatch gate; `delegation.ts#delegateWorkOrder`, `#supervisorAvailable`; `registry/labor.ts`; `registry/delegation.ts`; `labour-ramp.ts`.
- Representative findings: `testing-readiness/overtime-and-fatigue-farmer#F2` - crew slots ignore hired-hand fatigue; `testing-readiness/overtime-and-fatigue-farmer#F3` - schedulableCrewSlots is fatigue-blind; `testing-readiness/worker-illness-reassignment-farmer#F1` - illness reuses OPERATOR_EXHAUSTED and advertises rest_worker; `testing-readiness/worker-illness-reassignment-farmer#F2` - delegateWorkOrder ignores supervisor illness.
- Fix sketch: One availability helper shared by capacity, dispatch and delegation; a distinct `WORKER_ILL` code with no misleading enabling tool; document the reserve-only helper or fold availability into it; clarify the onboarding wording.
- Acceptance: An ill hand gets an illness code and no order changes while a fatigued hand still gets `OPERATOR_EXHAUSTED`/`rest_worker`; an exhausted hand reduces crew slots.
- Priority: P2 - misleading guidance and under-counted capacity, no direct loss.

### K5. Carcass-disposal compounding charges once and follows the newest carcass (H1 M1; 2 findings across 1 audit)
- Root cause: The settlement key `DISP-<herdId>-<movementId>` has no day or `daysLate`, so later nights are skipped and the fine/outbreak probability freeze; `staleDisposalClock` takes the max outstanding ordinal, so a fresh death masks an older overdue carcass.
- Modules/files: `livestock-husbandry.ts` settlement keys and `staleDisposalClock`; `predation.ts` sibling gate (correct oldest-ordinal use).
- Representative findings: `testing-readiness/pit-overflow-and-carcass-farmer#F1` - disposal compounding posts once per death movement; `testing-readiness/pit-overflow-and-carcass-farmer#F6` - compounding clock follows the newest carcass.
- Fix sketch: Make the settlement key charge-scoped (include `daysLate`) or store the last charged `daysLate` and re-post on increase; use the minimum outstanding ordinal in `staleDisposalClock`; keep the same-night replay guard.
- Acceptance: A carcass left N nights pays N nights of compounding with growing outbreak probability, and a new death does not reset an older carcass's clock.
- Priority: P1 - High, directly defeats the prompt's per-deadline penalty objective.

### K6. Manure alerts never reach observation and prompt notices drop actionable items (M2 L1; 3 findings across 2 audits)
- Root cause: Manure freeboard/full alerts are computed but not folded into `buildObservation`; the prompt notice cap keeps the newest 25 by id rather than actionable-first; dropped deadline alerts have no total count.
- Modules/files: `observe.ts#buildObservation`; `manure-storage.ts#manureAlerts`; `registry/manure-storage.ts`; `providers/prompt.ts` notice trim and `PromptWindow`; `observe-views.ts` notice cap.
- Representative findings: `testing-readiness/pit-overflow-and-carcass-farmer#F2` - no pre-overflow alert in buildObservation; `testing-readiness/truncated-observation-farmer#F46-2` - prompt notice cap is newest-first, not severity/actionable; `testing-readiness/truncated-observation-farmer#F46-6` - dropped deadline alerts are listed without a total.
- Fix sketch: Append `manureAlerts(state)` with `enablingTool: 'manage_manure'`; partition notices by `enablingTool` before slicing to 25; add `deadlineAlertsDropped`.
- Acceptance: A near-full pit surfaces an actionable alert before overflow; the oldest actionable notice survives 30 notices; dropping 12 deadline alerts reports 12 and lists 8 ids.
- Priority: P1 - agents act blind to a penalty-triggering state.

### K7. Manure-storage invariants accept non-finite values and skip conservation (L3 I1; 4 findings across 1 audit)
- Root cause: Invariant comparisons let `NaN` capacity/level/condition pass, a seam without `massLedger` is never reconciled, overflow is fined once per full episode, and raid attractance saturates at five carcasses while the introduction term keeps rising.
- Modules/files: `state/invariants-extra.ts`; `state/manure-invariants.ts`; `manure-storage.ts` overflow mark and `clampLossKg`; `predation.ts`.
- Representative findings: `testing-readiness/pit-overflow-and-carcass-farmer#F3` - storage invariant accepts non-finite facility fields; `testing-readiness/pit-overflow-and-carcass-farmer#F4` - mass conservation skipped without a ledger; `testing-readiness/pit-overflow-and-carcass-farmer#F7` - attractance saturates while the introduction term does not.
- Fix sketch: Add `Number.isFinite` guards; treat a missing ledger on non-empty storage as invalid or derive it; decide whether overflow liability recurs nightly; clamp the introduction term to the same carcass bound.
- Acceptance: `NaN` capacity is rejected; a non-empty storage without a ledger fails the invariant; the calibration decision is recorded.
- Priority: P2 - defence-in-depth and calibration, no demonstrated loss.

### K8. Stored-crop and forage loss, quality and hazard are booked by competing passes (M4 L3; 7 findings across 2 audits)
- Root cause: Value, quantity and quality are written by separate Night passes on different bases: the flower write-down prices a per-night delta against accumulated loss; grain shrink is charged by both crop-quality and market passes; forage spoilage bypasses the ledger and floors fractional loss to zero; `qualityPct`/hazard stamps have no economic consumer or decay.
- Modules/files: `crop-quality.ts#advanceStoredCropQuality`; `market-system.ts` Night shrink; `forage.ts#advanceForageNight`, `#baleForage`; `storage-logistics.ts#consumeInventoryQuantity`; `scoring.ts#collectRawSums`.
- Representative findings: `testing-readiness/spoil-and-relabel-farmer#SP-01` - a cull flower lot keeps ~95% of book value; `testing-readiness/spoil-and-relabel-farmer#SP-02` - grain shrink is owned twice; `testing-readiness/wet-bale-forage-farmer#F-M1` - spoilage writes value down without a ledger posting; `testing-readiness/wet-bale-forage-farmer#F-M2` - per-day flooring makes storage loss exactly zero for small lots.
- Fix sketch: One authority per lot - price cumulative retention from the grade table; leave grain quantity shrink to the market pass; post `losses`/`inventory` for spoilage; carry a fractional `pendingLossKg`; consolidate quality/hazard onto one record with a drying curve and make it drive sale value.
- Acceptance: A cull flower lot ends at ~35% of initial book value with NAV down the same cents; one Night shrinks a stored grain lot once; a 1,000 kg barn lot loses ~5 kg per 30 nights; ledger inventory equals summed lot values.
- Priority: P1 - NAV/ledger divergence plus duplicated shrink across two audits.

### K9. Flower grade normalization prefers stale or invalid grades (L3; 3 findings across 1 audit)
- Root cause: Sale grade prefers the stamped grade over a lower snapshot grade, an unknown persisted grade normalizes to the best grade (`indexOf` -1 → 0), and penalty inputs are not finite-clamped.
- Modules/files: `flower-quality.ts#persistedFlowerSaleGrade`, `#advanceFlowerQuality`, `#flowerHarvestGrade`, `#evaluateFlowerQuality`.
- Representative findings: `testing-readiness/spoil-and-relabel-farmer#SP-03` - sale grade prefers the stamped grade over a lower snapshot grade; `testing-readiness/spoil-and-relabel-farmer#SP-04` - unknown persisted grade normalizes to the best grade; `testing-readiness/spoil-and-relabel-farmer#SP-05` - non-finite or negative penalty inputs propagate.
- Fix sketch: Return the worse of stamp and snapshot on the grade ladder and cull when neither is valid; treat an unknown index as cull or throw; validate finiteness and clamp every penalty to `max(0, finiteOrZero(v))`.
- Acceptance: A `florist_a` stamp with a `cull` snapshot sells as cull; grade `'zzz'` is cull or rejected; `NaN`/negative penalties yield finite outputs.
- Priority: P2 - quality fidelity, no run failure.

### K10. Repair charges and NAV uplift use different bases, and uplift is booked early (H1 M2; 3 findings across 1 audit)
- Root cause: The cash charge scales with current condition while NAV rises by the appraisal factor, so worn machines can be repaired repeatedly to bank NAV above cost; the condition uplift is written at job open before the repair window; the deferred-debt haircut helper has no caller.
- Modules/files: `machinery.ts#dealerRepairQuoteCents`, `#repairValueGainCents`, `#machineRepairQuote`, `#repairMachine`; `machinery-repair.ts` quote/charge; `upkeep.ts#assetDebtHaircutPct`.
- Representative findings: `testing-readiness/parts-on-paper-repair-farmer#F-H1` - low-condition repair compounds NAV because charge scales with condition but uplift does not; `testing-readiness/parts-on-paper-repair-farmer#F-M1` - repair_machine books the uplift at job open; `testing-readiness/parts-on-paper-repair-farmer#F-M2` - assetDebtHaircutPct is never applied.
- Fix sketch: Price every vendor from the same full-condition basis as the uplift (or charge `repairValueGainCents` directly); record the pending job and apply `repairMachine` at `readyTick` in a Night pass; apply `assetDebtHaircutPct` to the asset bucket from `debtPoints`.
- Acceptance: At condition 20 one repair has cost >= value gain and repeating cannot raise NAV; opening with ordered parts leaves NAV unchanged until the ready tick; deferred debt lowers NAV bounded at 30%.
- Priority: P1 - source-verified arithmetic exploit.

### K11. Upkeep due windows and shop repair jobs lack guards (L4; 4 findings across 1 audit)
- Root cause: `dueWindowOpen` has no live caller so preventive work is not gated by its window; the shop allows duplicate open jobs per machine and consumes a part/bay at condition 100; `partsStatus: 'ordered'` is unreachable.
- Modules/files: `upkeep.ts#dueWindowOpen`; `registry/labor.ts#choreTargetError`, `#applyChoreEffect`; `shop.ts#openRepairJob`.
- Representative findings: `testing-readiness/parts-on-paper-repair-farmer#F-L1` - dueWindowOpen has no live caller; `testing-readiness/parts-on-paper-repair-farmer#F-L2` - duplicate open shop repair jobs allowed; `testing-readiness/parts-on-paper-repair-farmer#F-L3` - openRepairJob consumes a part and bay at full condition; `testing-readiness/parts-on-paper-repair-farmer#F-L4` - partsStatus 'ordered' is unreachable.
- Fix sketch: Gate upkeep chores on `dueWindowOpen`; reject a second open job for a machine already out of service; refuse `appliedGain <= 0` before consuming a part; remove or implement the ordered-parts branch.
- Acceptance: Claiming outside the window returns `DUE_WINDOW_CLOSED` with the window; a second open is refused with the existing job id; a condition-100 open leaves parts, bay hours and cash unchanged.
- Priority: P2 - correctness and waste, low impact.

### K12. RNG draw coordinates are reused and secret material is republished (H1 M1 L4; 6 findings across 2 audits)
- Root cause: Phase RNG entity ids omit topic/subject (advice) or reopen count (negotiation) and include caller-chosen session ids; advice read ids embed the raw run seed, which key-based stripping cannot remove.
- Modules/files: `info-advice.ts#invoke`; `rng.ts#rngPhaseCoordinate`; `info-network.ts#adviceObservation`; `info-state.ts#adviceReadId`; `negotiation.ts#seededReservationPriceCents`, `#reopenNegotiationSession`.
- Representative findings: `testing-readiness/stale-signal-farmer#F-33-1` - cross-topic noise reuse lets an agent solve hidden truth; `testing-readiness/stale-signal-farmer#F-33-2` - raw run seed is embedded in advice read ids and republished; `testing-readiness/reservation-probe-farmer#F-34-1` - same-day reopen restores the identical hidden threshold; `testing-readiness/reservation-probe-farmer#F-34-3` - caller-chosen sessionId keys the reservation draw.
- Fix sketch: Key draws on `${source.id}:${topic}:${subject}`, allocate session ids from a server-side counter, include `reopenCount` in the reservation coordinate, and hash the seed into a short run tag for ids.
- Acceptance: Two same-phase reads on different topics give independent noise; two same-day reopens give different thresholds; published ids contain no seed and replay stays deterministic.
- Priority: P1 - High hidden-truth recovery plus seed disclosure; golden hashes change.

### K13. Counterparty identity and standing are read from the wrong source or order (L2; 2 findings across 2 audits)
- Root cause: Negotiation publishes the profile's `counterparty_kind` label instead of the canonical classifier for a caller-chosen id; buyer blacklist is consulted after price/terms multipliers are computed.
- Modules/files: `negotiation.ts#createNegotiationSession`, `#counterpartyKind`; `advanced-systems.ts#openNegotiationTool`; `buyer-standing.ts#getBuyerStanding`; `registry/logistics.ts`; `registry/markets.ts`.
- Representative findings: `testing-readiness/reservation-probe-farmer#F-34-2` - published counterparty kind is the profile label, not the canonical classifier; `testing-readiness/partial-delivery-farmer#F4` - blacklist predicate runs after standing multipliers are computed.
- Fix sketch: Validate the profile label against `counterpartyKind(id)` (or persist the classifier) and reject mismatches; add an `isBuyerBlacklisted` predicate evaluated before multipliers while keeping the `BUYER_SUSPENDED` envelope.
- Acceptance: A supplier profile opened with a worker id is refused or labeled labour; a blacklisted buyer returns `BUYER_SUSPENDED` with no quote payload.
- Priority: P2 - misleading identity and wasted work, no direct loss.

### K14. Sprayer changeover residue is enforced only at creation and only when registered (M2; 2 findings across 1 audit)
- Root cause: The changeover gate runs at order creation and settlement never re-checks persisted residue; the whole hygiene seam is a no-op unless the agent explicitly registers a sprayer, and nothing registers one at delivery.
- Modules/files: `registry-work-orders.ts` creation gate; `crop-operations.ts#applySprayWorkOrder`; `sprayer-hygiene.ts#changeoverReason`, `#registerSprayer`; `registry/sprayer-hygiene.ts`.
- Representative findings: `testing-readiness/spray-resistance-treadmill-farmer#S-11-01` - changeover residue is checked at order creation but not at settlement; `testing-readiness/spray-resistance-treadmill-farmer#S-11-02` - changeover/contamination apply only to sprayers the agent opts to register.
- Fix sketch: In `applySprayWorkOrder`, re-run `sprayChangeoverRefusal` against persisted residue and record contamination on refusal or override; seed a `SprayerResidueRecord` for every delivered spray-capable machine in `realism_v1`, or stamp residue per field regardless of registration.
- Acceptance: Two incompatible orders booked while clean - the second refuses or carries a contamination debit; a fresh run refuses an incompatible changeover without `manage_sprayer register`; a farm with no sprayer stays byte-identical.
- Priority: P1 - the treadmill premise is unguarded unless the agent volunteers.

### K15. Contractor spraying bypasses label, REI, PPE and certification gates (M1; 1 finding across 1 audit)
- Root cause: `hire-contractor.ts` calls `applySprayWorkOrder` directly instead of the gated work-order path, and core spray consumes inventory without refusing a shortfall.
- Modules/files: `hire-contractor.ts`; `registry-work-orders.ts`; `registry-work-order-activation.ts`; `crop-operations.ts#applySprayWorkOrderCore`.
- Representative findings: `testing-readiness/spray-resistance-treadmill-farmer#S-11-03` - immediate contractor spraying skips label, REI, PPE and certification gates.
- Fix sketch: Extract the label/PPE/REI guard from `createSprayWorkOrder` and share it with the contractor path; require inventory >= `rateLPerAcre * acres` before applying.
- Acceptance: A non-compliant contractor spray refuses with the same code and enabling tool as the work-order path; a compliant spray applies once and charges the same amount.
- Priority: P1 - compliance consequences are fully bypassable.

### K16. Sprayer resistance and hygiene bookkeeping loses state (L4; 4 findings across 1 audit)
- Root cause: Settled resistance is capped at 0.5 while the published value reaches 1, the mechanical resistance stamp holds only one mode, cleanout labour/water constants are unconsumed, and pollinator notices accept any apiary id under one global cap.
- Modules/files: `agronomy.ts` `fieldPestQuality` call; `crop-operations.ts#weedResistanceForOrder`; `sprayer-hygiene.ts#cleanSprayer`, `#notifyPollinators`.
- Representative findings: `testing-readiness/spray-resistance-treadmill-farmer#S-11-04` - settlement caps resistance at 0.5; `testing-readiness/spray-resistance-treadmill-farmer#S-11-05` - one-mode persistent resistance stamp; `testing-readiness/spray-resistance-treadmill-farmer#S-11-06` - cleanout labour-hour and water constants never consumed; `testing-readiness/spray-resistance-treadmill-farmer#S-11-07` - pollinator notices accept any apiary id and share one global cap.
- Fix sketch: Use the full resistance factor or add a second channel above 0.5; store per-mode stamps; charge or retire the cleanout constants; validate apiary ids and key notices by `field:year:day`.
- Acceptance: Resistance 0.9 settles worse than 0.5; weeder→hoe→weeder resumes the weeder factor; an unknown apiary id is refused with `UNKNOWN_APIARY`.
- Priority: P2 - calibration and bookkeeping.

### K17. The `livestockDetail` run option is silently ignored (M1; 1 finding across 1 audit)
- Root cause: `RunConfigSelection` declares `livestockDetail` but `resolveRunConfig` hard-codes `livestock: { detail: 'individual' }` and never calls the validating resolver.
- Modules/files: `run-config.ts#resolveRunConfig`, `#resolveLivestockDetail`; `facade.ts`; `runner/scripted.ts`; `runner/dispatcher-scripted.ts`.
- Representative findings: `testing-readiness/realism-v1-deep-detail-farmer#RVF-01` - livestockDetail run option is silently ignored.
- Fix sketch: Call `resolveLivestockDetail(selection.livestockDetail)`, or delete the option from every public type, or reject non-`individual` values with `VALIDATION_ERROR`.
- Acceptance: `createRun({livestockDetail:'herd'})` yields `detail === 'herd'` (or a named rejection) while the default run keeps its hash.
- Priority: P1 - silent argument ignore at a public boundary.

### K18. Individual livestock tables grow past the invariant and the cap is bypassed on read (M1 L1 I2; 4 findings across 1 audit)
- Root cause: Removals only mark rows terminal so a continuously stocked herd grows to the 5,000-row invariant and fails at Night close; `ensureIndividuals` trusts persisted tables above the published cap; grid snapshots duplicate dirty chunks; `zoneFactor` passes negative factors into fractional exponentiation.
- Modules/files: `livestock-value.ts#removeHeadAndValue`; `livestock-detail-tick.ts#advanceHerdDetail`; `invariants-advanced-systems.ts`; `livestock-cohorts.ts#ensureIndividuals`; `persistence/grid-snapshots.ts`; `scheduler/zone-commit.ts#zoneFactor`.
- Representative findings: `testing-readiness/realism-v1-deep-detail-farmer#RVF-03` - per-head table grows until the 5,000-row invariant fails; `testing-readiness/realism-v1-deep-detail-farmer#RVF-04` - persisted tables bypass the cap on read; `testing-readiness/realism-v1-deep-detail-farmer#RVF-06` - stored grid snapshots duplicate dirty-chunk data; `testing-readiness/realism-v1-deep-detail-farmer#RVF-07` - zoneFactor passes a negative legacy factor through.
- Fix sketch: Prune terminal rows past a bounded retention after copying genetics; cap on read and set `sentinel` when `existing.length > herd.head`; omit dirty chunks from the stored base or fix the comment; throw or clamp for negative `zoneFactor`.
- Acceptance: Three simulated years stay under head + bounded history and the Night invariant passes; a 3,000-row table reads back as sentinels plus distribution; a restored record keeps the same checksum.
- Priority: P1 - the Medium is run-failing.

### K19. Insurance appeal evidence is unreachable and duplicate guards are misattributed (M1 L3; 4 findings across 1 audit)
- Root cause: The appeal window is anchored to the loss day while denials are written only at day-365 settlement and looked up by current year; dedupe is attributed to the balance assert; coinsurance has two formula authorities; granted-claim matching is a substring.
- Modules/files: `insurance-engine.ts#insuranceAppealDecision`, `#findInsuranceClaimDenial`, `#insuranceAppealAlreadyGranted`; `finance/insurance-night.ts#insuranceSettlementNight`; `non-crop-insurance.ts#coinsurancePenaltyFactor`, `#coinsurancePayoutCents`; `ledger.ts#assertLedgerBalanced`.
- Representative findings: `testing-readiness/repeat-claim-farmer#F-37-1` - the appeal remedy is unreachable in the normal season flow; `testing-readiness/repeat-claim-farmer#F-37-4` - already-granted check matches claim ids by substring; `testing-readiness/repeat-claim-farmer#F-37-3` - coinsurance share has two formula authorities.
- Fix sketch: Anchor the deadline on the denial day and accept the policy's `claimYearIndex`; compare encoded claim ids as whole notice segments; derive the penalty from `coinsurancePayoutCents`; assert marker presence in tests rather than relying on the balance assert.
- Acceptance: A day-365 denial is appealable in the next year and late past `denialDay + 60`; a grant for `claim-1` does not block `claim-10`; `penaltyFactor === payout / loss`.
- Priority: P1 - the Medium makes the appeal path dead evidence.

### K20. Provisional constants are unregistered or duplicated as engine fallbacks (M1 L2; 3 findings across 1 audit)
- Root cause: The catalog is declared the single price authority but fish keeps an engine fallback and public constant; multi-year perennial profiles are plain constants without provisional registration; one global 20% harvest-cost rate applies to every crop without provenance.
- Modules/files: `animal-enterprises.ts#FISH_CENTS_PER_LB`, `#fishProvisionalPrice`; `catalog/provisional.ts`; `perennial-blocks.ts#PERENNIAL_PROFILES`, `#FAST_BEARING_PERENNIAL_PROVISIONAL`; `crop-valuation.ts#PROVISIONAL_HARVEST_COST_RATE`.
- Representative findings: `testing-readiness/product-boundary-probe#F-52-1` - fish price still has an engine fallback and a public constant; `testing-readiness/product-boundary-probe#F-52-3` - multi-year perennial profile values are unregistered plan estimates; `testing-readiness/product-boundary-probe#F-52-5` - one global provisional harvest-cost rate with no per-crop calibration.
- Fix sketch: Delete the fish fallback and fail loudly on a missing catalog entry; register every perennial profile and attach the provisional disclosure; move the harvest-cost rate into catalog economics or surface its basis.
- Acceptance: Removing the fish catalog entry errors rather than returning 500c; every perennial profile reports evidence status; each crop's harvest-cost basis is traceable.
- Priority: P2 - trust/calibration, no NAV change by itself.

### K21. Refuge compliance trusts attestation and `yearsToBearing` means two things (M1 L1; 2 findings across 1 audit)
- Root cause: Refuge is derived from a maximum attested acreage over identities rather than planted refuge, so one attestation unlocks every order and planting; the same field name reports total bearing age in profiles and remaining years in block status.
- Modules/files: `input-market.ts#persistedRefugeAcres`, `#refugeOrderGate`; `registry-work-order-planting.ts`; `registry/inputs.ts`; `registry/perennial-blocks.ts#get_perennial_profiles`, `#get_perennial_status`; `perennial-blocks.ts#perennialBlockView`.
- Representative findings: `testing-readiness/product-boundary-probe#F-52-2` - refuge gate trusts a maximum attested acreage, not planted refuge; `testing-readiness/product-boundary-probe#F-52-4` - yearsToBearing has two meanings in the agent-facing surface.
- Fix sketch: Derive refuge from planted designated acres (or rename to attested, cap by planted acres and disclose); rename the profile field to `bearingAgeYears`.
- Acceptance: An attestation with no matching planting does not unlock ordering while a genuine 20% refuge passes; both readouts are unambiguous.
- Priority: P2 - compliance trust and naming.

### K22. Movement-log caps, id high-water marks and sealed artifacts are trusted locally (M1 L4; 5 findings across 2 audits)
- Root cause: `appendHerdMovement` can prepend the earliest purchase after slicing to 256 and produce 257 rows; movement/certificate ids are max over retained rows and recycle after rollover; the seal helper trusts a caller `contentHash`; `baseSeed` is missing from the private-artifact denylist; scoped movements drop the moved animal ids.
- Modules/files: `livestock-movements.ts#appendHerdMovement`, `#nextMovementId`, `#movementCertificateId`; `invariants-livestock.ts#assertLivestock`; `season/manifests.ts#sealManifestContentHashes`; `runner/results.ts#stripPrivateArtifactFields`; `registry-livestock-followups.ts#movementFollowup`.
- Representative findings: `testing-readiness/seal-and-receipt-farmer#F-39-1` - movement append can exceed the 256-row invariant; `testing-readiness/seal-and-receipt-farmer#F-39-2` - movement and certificate ids can be reused after rollover; `testing-readiness/seal-and-receipt-farmer#F-39-3` - the seal helper trusts a caller-provided content hash; `testing-readiness/seal-and-receipt-farmer#F-39-4` - baseSeed is a seed field outside the hygiene denylist.
- Fix sketch: Keep exactly 256 rows with the purchase retained; persist movement/certificate high-water marks; always recompute the content hash in the seal; add `baseSeed` to the denylist (or switch to an allowlist); persist scoped `animalIds`.
- Acceptance: 300 movements leave 256 rows including the earliest purchase and pass `assertLivestock`; ids never repeat; a stale `contentHash` changes the seal; an artifact containing `baseSeed` is rejected with an empty seed list.
- Priority: P1 - one run-failing Medium plus audit-integrity holes.

### K23. Text-channel tool-call parsing executes untrusted fences (M1 L3; 4 findings across 1 audit)
- Root cause: When a provider returns no native calls, any fenced JSON in model text is executed, untrusted tool-result previews preserve fences verbatim, bare whole-text JSON is accepted, a dead permissive parser stays exported, and preview truncation is character-based.
- Modules/files: `providers/prompt.ts#parseToolCallsFromText`, `#parseToolCallCandidate`, `#parseAllToolCallBlocks`; `providers/session.ts`; `runner/dispatcher-transcript.ts#boundToolResultData`.
- Representative findings: `testing-readiness/untrusted-text-injection-probe#F-53-1` - text channel executes fenced calls and untrusted previews preserve fences verbatim; `testing-readiness/untrusted-text-injection-probe#F-53-2` - unfenced whole-text JSON is accepted as a tool call; `testing-readiness/untrusted-text-injection-probe#F-53-3` - parseAllToolCallBlocks is dead and would execute every fenced block; `testing-readiness/untrusted-text-injection-probe#F-53-4` - tool-result preview truncation is character-based.
- Fix sketch: Require a per-session nonce fence or `{calls:[...]}` envelope; escape backticks in previews; delete or consolidate the dead parser; truncate structurally with an explicit marker; prefer native-only when supported.
- Acceptance: An echoed fenced `sell_spot` cannot execute while a legitimate model-written fenced call still executes; previews are valid, auditable JSON.
- Priority: P1 - model-echo-driven execution of untrusted content.

### K24. Documentation and prompt references point at removed or non-exported symbols (L5; 5 findings across 2 audits)
- Root cause: Docs and prompts cite symbols that were removed, renamed, moved or never exported, so readers and auditors follow dead references.
- Modules/files: `lat.md/providers.md`; `lat.md/cli-and-operations.md`; `providers/prompt.ts#MAX_PROMPT_TOOL_NAMES`; `tools/registry.ts#availableToolsForState`; `run-config.ts` `SPATIAL_DEFAULTS` comment; `cli/commands/run.ts`.
- Representative findings: `testing-readiness/truncated-observation-farmer#F46-3` - doc links a non-exported constant; `testing-readiness/truncated-observation-farmer#F46-4` - prompt cites a doc file that does not exist; `testing-readiness/truncated-observation-farmer#F46-5` - prompt names the wrong owner for availableToolsForState; `testing-readiness/realism-v1-deep-detail-farmer#RVF-02` - prompt-named configuration symbols no longer exist.
- Fix sketch: Export the constant or repoint the doc; correct prompt citations to live sections and the real symbol owner; rewrite run-config docs for the single-mode surface; replace the `--cellM` comment.
- Acceptance: A doc-link check resolves every cited symbol; no new CLI flag changes an existing run's hash.
- Priority: P2 - no runtime impact, but it misleads every later audit.

## Cross-cutting root causes
- Herd-level-only treatment reads - K1 and the certificate path in K2.
- Retention windows and local maxima trusted as high-water marks - K5, K22.
- Caller-controlled or secret material in RNG coordinates/ids - K12.
- Loss accounting split across independent Night passes - K8.
- Availability checks split between capacity helpers, dispatch gates and delegation - K4.
- Provisional constants duplicated between engine and catalog - K20.
- Stale references left after a surface is removed - K24.

## Backlog overlap hints
- livestock-health / livestock-husbandry - likely overlaps CORE_BACKLOG modules: livestock-health, livestock-husbandry, housing-grazing.
- machinery / machinery-repair - K10/K11 overlap the machinery and machinery-repair items (e.g. `machine-capacities`, repair-quote economics).
- storage-logistics / drying / agronomy / flower-enterprise - K8/K9 overlap storage, drying and grading-table work.
- labour-system / observe / manure-management - K3/K4/K6/K7 overlap labour availability and observation/alert plumbing.
- finance / insurance / input-market / perennial-blocks - K19/K20/K21 overlap insurance, market-price and program-term packets.

## Context notes
- Richest audits: spray-resistance-treadmill-farmer (7), parts-on-paper-repair-farmer (7), realism-v1-deep-detail-farmer (7), product-boundary-probe (5), wet-bale-forage-farmer (5).
- Stale claims resolved in current source: stale-signal reports two older Low findings gone (`capBps` now echoed; `lastPriceSignal` now dropped); truncated-observation reports the "critical ranks below low" finding no longer reproduces.
- Overlap/inconsistency: partial-delivery-farmer and withdrawal-subset-farmer F1-F3 are near-duplicates - plan once. withdrawal-subset's summary says "2 low-medium" but its labels are one LOW-MEDIUM and two LOW; MEDIUM-HIGH was counted as High (partial F1, withdrawal F1) and LOW-MEDIUM as Low (withdrawal F3).
- Every finding in this chunk is source-verified, none runtime-reprobed; run-failing and exploit sequences (K1 milk bypass, K10 NAV mint, K18 invariant) need a dispatcher probe before P0/P1 sign-off.
- worker-illness F3 is explicitly informational (a bound order can keep a stale `operatorId` when no replacement exists), not a defect.
