# Information, programs, and insurance

Advice, rumours, sensors, subscriptions, government programs, and insurance turn uncertainty into decisions.

Information is deliberately imperfect and priced: better fidelity costs money or labor. See [[providers#Fidelity and perturbation]] for how fidelity reaches prompts.

## Advice and rumours

Advice sources differ in accuracy and bias, and rumours carry explicit reliability.

[[src/farmbench/engine/info-network.ts#PUBLISHED_ADVICE_SOURCES]] lists sources and [[src/farmbench/engine/info-network.ts#rumourTruthRate]] sets truth frequency. [[src/farmbench/engine/info-network.ts#seededBriefingRumours]] generates deterministic rumours, and [[src/farmbench/engine/info-network.ts#adviceBiasScore]] grades source quality.

## Sensors and subscriptions

Sensors and subscriptions reduce noise on scouting, weather, and market signals.

[[src/farmbench/engine/info-sensors.ts#SENSOR_CATALOG]] defines hardware and [[src/farmbench/engine/info-sensors.ts#createInstalledSensor]] installs it. [[src/farmbench/engine/info-sensors.ts#sensorNoiseMultiplier]] reduces error, and [[src/farmbench/engine/info-subscriptions.ts#subscriptionNoiseMultiplier]] prices information services.

## Programs

Government programs add eligibility, deadlines, stacking rules, and payments.

[[src/farmbench/engine/programs.ts#programApproved]] checks approval and [[src/farmbench/engine/programs.ts#programStackingConflict]] enforces exclusivity. Provisional disaster programmes (livestock indemnity, bee disaster) evaluate through [[src/farmbench/engine/programs.ts#evaluateExtendedProgram]] from `apply_grant`, requiring filed loss documents, an acreage report, and active insurance. [[src/farmbench/engine/programs.ts#FSA_ENROLMENT_DEADLINE_DAY]] and [[src/farmbench/engine/programs.ts#FSA_PAYMENT_DAY]] pin timing. Program rejections surface as `PRACTICE_BEFORE_APPROVAL`, `PROGRAM_CONFLICT`, `INVALID_APPLICATION`, `MISSING_DOCUMENT`, `CONSERVATION_NONCOMPLIANCE`, and `DISASTER_PREREQUISITE_MISSING` result codes, classified in [[error-model#Error model#Tool result codes]].

## Insurance

Crop insurance, prevented planting, and non-crop policies price risk against history.

[[src/farmbench/engine/insurance-engine.ts#createInsurancePolicy]] opens a policy and [[src/farmbench/engine/insurance-engine.ts#indemnityCents]] pays losses. `get_insurance_status` reports crop policies, totals, decoded non-crop policies, active status, and claim counts through [[src/farmbench/tools/registry/observe.ts#observeToolEntries]]. Crop losses use `report_crop_loss` for the 72-hour notice, a provisional adjuster hold, and document completion via [[src/farmbench/engine/insurance-engine.ts#reportCropLossNotice]], and year-end settlement enforces the workflow with [[src/farmbench/engine/insurance-engine.ts#cropClaimReadiness]]. [[src/farmbench/engine/insurance-engine.ts#preventedPlantingCents]] covers non-planting, while [[src/farmbench/engine/non-crop-insurance.ts#coinsurancePayoutCents]] and [[src/farmbench/engine/non-crop-insurance.ts#claimPayoutCents]] handle other lines. A denied crop claim can be appealed through [[src/farmbench/engine/insurance-engine.ts#insuranceAppealDecision]], which applies a 60-day evidence window whose outcomes are `not_denied`, `late`, `insufficient_evidence`, and `accepted`; an accepted appeal pays the denied amount. Claim timing is also reported as `CLAIM_LATE`, `INSURANCE_CLAIM_FILED`, `INSURANCE_CLAIM_LATE`, and `INSURANCE_CLAIM_BLOCKED` result codes, classified in [[error-model#Error model#Tool result codes]].

## Insolvency and support

Liquidation priority, debt discharge, and FSA support define end-of-run failure mechanics.

[[src/farmbench/engine/fsa.ts#liquidationPriority]] orders claims, [[src/farmbench/engine/fsa.ts#debtDischarge]] discharges qualifying debt, and [[src/farmbench/engine/fsa.ts#fsaPaymentCents]] prices support. These feed the terminal settlement in [[scoring#NAV and outcomes]].

## Information dating

Information artifacts carry their own date arithmetic so staleness is explicit.

[[src/farmbench/engine/info-state.ts#infoDate]] builds a date and [[src/farmbench/engine/info-state.ts#addInfoDays]] advances it. [[src/farmbench/engine/info-state.ts#compareInfoDates]] orders artifacts, and [[src/farmbench/engine/info-state.ts#infoNotExpired]] decides freshness.
