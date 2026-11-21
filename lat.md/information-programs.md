# Information, programs, and insurance

Advice, rumours, sensors, subscriptions, government programs, and insurance turn uncertainty into decisions.

Information is deliberately imperfect and priced: better fidelity costs money or labor. See [[providers#Fidelity and perturbation]] for how fidelity reaches prompts.

## Advice and rumours

Advice sources differ in accuracy and bias, and rumours carry explicit reliability.

[[src/farmbench/engine/info-network.ts#PUBLISHED_ADVICE_SOURCES]] lists sources and [[src/farmbench/engine/info-network.ts#rumourTruthRate]] sets truth frequency. [[src/farmbench/engine/info-network.ts#seededBriefingRumours]] generates deterministic rumours, and [[src/farmbench/engine/info-network.ts#adviceBiasScore]] grades source quality. Individual advice is shaped by [[src/farmbench/engine/info-network.ts#adviceSource]] and [[src/farmbench/engine/info-network.ts#adviceObservation]] — whose published form omits the engine's hidden `truth` field so paid advice cannot reveal ground truth for free, and [[src/farmbench/engine/info-network.ts#adviceConflictDiscount]] when sources disagree; [[src/farmbench/engine/info-network.ts#RUMOUR_RELIABILITY]] and [[src/farmbench/engine/info-network.ts#rumourReliability]] pin rumour trust, and [[src/farmbench/engine/info-network.ts#knowledgeFlagReduction]] prices what better information removes. [[src/farmbench/engine/info-network.ts#FARM_EVENT_OFFERS]] and [[src/farmbench/engine/info-network.ts#attendEvent]] model event attendance.

## Sensors and subscriptions

Sensors and subscriptions reduce noise on scouting, weather, and market signals.

[[src/farmbench/engine/info-sensors.ts#SENSOR_CATALOG]] defines hardware and [[src/farmbench/engine/info-sensors.ts#createInstalledSensor]] installs it. [[src/farmbench/engine/info-sensors.ts#sensorNoiseMultiplier]] reduces error, and [[src/farmbench/engine/info-subscriptions.ts#subscriptionNoiseMultiplier]] prices information services. [[src/farmbench/engine/info-subscriptions.ts#SUBSCRIPTION_CATALOG]] and [[src/farmbench/engine/info-subscriptions.ts#subscriptionDefinition]] list services, [[src/farmbench/engine/info-subscriptions.ts#createActiveSubscription]] starts one, and [[src/farmbench/engine/info-subscriptions.ts#advisedLagDays]] plus [[src/farmbench/engine/info-subscriptions.ts#advisedVisitCostCents]] charge for timeliness; [[src/farmbench/engine/info-subscriptions.ts#adviceSubscriptionMultiplier]] and [[src/farmbench/engine/info-subscriptions.ts#scoutingSubscriptionMultiplier]] reduce uncertainty.

## Programs

Government programs add eligibility, deadlines, stacking rules, and payments.

[[src/farmbench/engine/programs.ts#programApproved]] checks approval and [[src/farmbench/engine/programs.ts#programStackingConflict]] enforces exclusivity. Feed and grazing disaster aid use [[src/farmbench/engine/disaster-aid.ts#evaluateDisasterAid]] with current-event checks, 30-day notice, known-document and acre-cap validation, shared programme pools and a 45-day receivable lag. Provisional disaster programmes (livestock indemnity, bee disaster) evaluate through [[src/farmbench/engine/programs.ts#evaluateExtendedProgram]] from `apply_grant`, requiring filed loss documents, an acreage report, and active insurance. [[src/farmbench/engine/programs.ts#FSA_ENROLMENT_DEADLINE_DAY]] and [[src/farmbench/engine/programs.ts#FSA_PAYMENT_DAY]] pin timing. Program rejections surface as `PRACTICE_BEFORE_APPROVAL`, `PROGRAM_CONFLICT`, `INVALID_APPLICATION`, `MISSING_DOCUMENT`, `CONSERVATION_NONCOMPLIANCE`, and `DISASTER_PREREQUISITE_MISSING` result codes, classified in [[error-model#Error model#Tool result codes]].

FSA programs pay against planted history and stacked eligibility: [[src/farmbench/engine/programs.ts#fsaEligibility]] checks the [[src/farmbench/engine/programs.ts#FSA_AGI_CEILING_CENTS]] and payment limits, [[src/farmbench/engine/programs.ts#olympicAverageYield]] and [[src/farmbench/engine/programs.ts#arcBenchmarkRevenueCents]] feed [[src/farmbench/engine/programs.ts#arcPaymentCents]], and [[src/farmbench/engine/programs.ts#FSA_PLC_REFERENCE_CENTS]] feeds [[src/farmbench/engine/programs.ts#plcPaymentCents]]. Acreage reports are keyed by [[src/farmbench/engine/programs.ts#acreageReportKey]], spot-checked by [[src/farmbench/engine/programs.ts#acreageSpotCheck]] against [[src/farmbench/engine/programs.ts#FSA_ACREAGE_SPOT_TOLERANCE_PCT]], and closed by [[src/farmbench/engine/programs.ts#programDocumentClosure]]. [[src/farmbench/engine/programs.ts#postFsaArcPlc]] settles the season, [[src/farmbench/engine/programs.ts#fsaReceivableValuation]] haircuts pending receivables, and [[src/farmbench/engine/programs.ts#allocateExtendedPrograms]] routes provisional programmes such as CRP through [[src/farmbench/engine/programs.ts#crpEnrollmentEffects]]. Calibrated 2026 reference prices, the Sep 16-Dec 11 signup window and 5.7% sequestration are in [[src/farmbench/engine/calibrated-finance.ts#FSA_CALIBRATED_REFERENCE_CENTS]] and [[src/farmbench/engine/calibrated-finance.ts#fsaNetPaymentCents]], with EQIP/IDALS/CRP terms in [[src/farmbench/engine/calibrated-finance.ts#CALIBRATED_PROGRAMS]].

## Insurance

Crop insurance, prevented planting, and non-crop policies price risk against history.

[[src/farmbench/engine/insurance-engine.ts#createInsurancePolicy]] opens a policy and [[src/farmbench/engine/insurance-engine.ts#indemnityCents]] pays losses. `get_insurance_status` reports crop policies, totals, decoded non-crop policies, active status, and claim counts through [[src/farmbench/tools/registry/observe.ts#observeToolEntries]]. Crop losses use `report_crop_loss` for the 72-hour notice, a provisional adjuster hold, and document completion via [[src/farmbench/engine/insurance-engine.ts#reportCropLossNotice]], and year-end settlement enforces the workflow with [[src/farmbench/engine/insurance-engine.ts#cropClaimReadiness]]. [[src/farmbench/engine/insurance-engine.ts#preventedPlantingCents]] covers non-planting, while [[src/farmbench/engine/non-crop-insurance.ts#coinsurancePayoutCents]] and [[src/farmbench/engine/non-crop-insurance.ts#claimPayoutCents]] handle other lines. A denied crop claim can be appealed through [[src/farmbench/engine/insurance-engine.ts#insuranceAppealDecision]], which applies a 60-day evidence window whose outcomes are `not_denied`, `late`, `insufficient_evidence`, and `accepted`; an accepted appeal pays the denied amount. The tool surface binds these flows to state rather than caller assertions: `enroll_insurance` derives APH, price, premium, subsidy and RMA deadlines from [[src/farmbench/engine/calibrated-finance.ts#RMA_CROP_PROFILES]], `claim_prevented_planting` requires a real policy, active event and filed acreage report with a helper-derived amount, and `appeal_insurance_denial` resolves a recorded denial notice and ignores caller amount/date/evidence overrides. Claim timing is also reported as `CLAIM_LATE`, `INSURANCE_CLAIM_FILED`, `INSURANCE_CLAIM_LATE`, and `INSURANCE_CLAIM_BLOCKED` result codes, classified in [[error-model#Error model#Tool result codes]]. Calibrated RMA RP prices, APH, enterprise premiums, the 72-hour/Dec 10 claim window and crop-specific 55%/60% prevented-planting factors are in [[src/farmbench/engine/calibrated-finance.ts#RMA_CROP_PROFILES]], [[src/farmbench/engine/calibrated-finance.ts#rmaClaimTimeliness]] and [[src/farmbench/engine/insurance-engine.ts#preventedPlantingCentsForCrop]].

## Insolvency and support

Liquidation priority, debt discharge, and FSA support define end-of-run failure mechanics.

[[src/farmbench/engine/fsa.ts#liquidationPriority]] orders claims, [[src/farmbench/engine/fsa.ts#debtDischarge]] discharges qualifying debt, and [[src/farmbench/engine/fsa.ts#fsaPaymentCents]] prices support. These feed the terminal settlement in [[scoring#NAV and outcomes]].

## Information dating

Information artifacts carry their own date arithmetic so staleness is explicit.

[[src/farmbench/engine/info-state.ts#infoDate]] builds a date and [[src/farmbench/engine/info-state.ts#addInfoDays]] advances it. [[src/farmbench/engine/info-state.ts#compareInfoDates]] orders artifacts, and [[src/farmbench/engine/info-state.ts#infoNotExpired]] decides freshness.

## Physical letters and light triage

Physical mail is an opt-in, bounded set of letters that arrive on seeded postal days and are opened, flagged and routed without an inbox.

[[src/farmbench/engine/letters.ts#LETTER_TEMPLATES]] publishes the closed letter templates with a required action and reliability band; [[src/farmbench/engine/letters.ts#receiveLetters]] draws arrival days on the `mail.arrival` stream. [[src/farmbench/engine/letters.ts#openLetter]], [[src/farmbench/engine/letters.ts#flagLetter]] and [[src/farmbench/engine/letters.ts#routeLetter]] record triage only — routing invokes an existing tool rather than writing a reply or extracting an obligation. [[src/farmbench/engine/letters.ts#lettersAlerts]] feeds [[src/farmbench/engine/observe.ts#buildObservation]], and [[src/farmbench/engine/state/invariants-extra.ts#assertLettersState]] validates the seam. The `manage_mail` tool dispatches receive, list, open, flag and route actions.

## Professional consultations

Paid specialist opinions are opt-in, bounded requests with realistic reply latency and noisy, confidence-scored answers.

[[src/farmbench/engine/consultation.ts#SPECIALISTS]] publishes fees, lags, accuracy and bias for vet, agronomist, nutritionist, accountant, lawyer and union rep; [[src/farmbench/engine/consultation.ts#requestConsultation]] charges the fee, grades the brief and sets a reply day with `info-state.ts#addInfoDays`. [[src/farmbench/engine/consultation.ts#advanceConsultationNight]] resolves replies on the isolated `consult.reliability` stream, returning a bounded suggestion and confidence rather than hidden truth. Per-specialist caps prevent free omniscience; [[src/farmbench/engine/consultation.ts#consultationAlerts]] feeds [[src/farmbench/engine/observe.ts#buildObservation]]. Tools are [[src/farmbench/tools/registry/consultation.ts#consultationToolEntries]] (`manage_consultation`) and [[src/farmbench/engine/state/invariants-extra.ts#assertConsultationState]] validates the seam.
