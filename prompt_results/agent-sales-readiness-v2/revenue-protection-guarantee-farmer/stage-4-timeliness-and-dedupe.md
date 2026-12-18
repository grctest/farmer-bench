# Stage 4 - Timeliness and dedupe

- Status: **partial** (dedupe holds; timeliness basis and remedy do not).
- Probe: no dispatcher probe; seed convention `--seed 1`; arithmetic calendar probe only.
- Design docs: [[information-programs#Insurance]], [[finance-night#Insurance and payroll]], [[finance#Ledger]].
- Symbols inspected: `insurance-engine.ts#rmaClaimTimeliness` (:255-272), `#reportCropLossNotice` (:1068-1114), `#cropClaimReadiness` (:1133-1159), `#preventedPlantingClaimKey` (:574-580), `#settleDuePreventedPlanting` (:654-800), `#insuranceAppealDecision` (:803-853), `#coverageVoidForFilings` (:1181-1200); `insurance.ts#insuranceToolEntries` `report_crop_loss` (:413-685), `claim_prevented_planting` (:687-940), `appeal_insurance_denial` (:942-1104); `insurance-night.ts#insuranceSettlementNight` (:178-455); `finance-system.ts:164`.

## What works

- Exactly one claim per policy-year: `report_crop_loss` refuses a second report with `ALREADY_FILED` when `policy.claimYearIndex === yearIndex` (`insurance.ts:484-495`), and the notice id `NOTICE-INS-CLAIM-<policy>-<year>-<day>` is checked for an existing twin (:584-600). `reportCropLossNotice` also refuses a settled policy (`insurance-engine.ts:1090-1092`).
- Exactly one settlement per policy-year: `insuranceSettlementNight` skips `policy.settledYear === clock.yearIndex` and stamps `settledYear`/`settledCents` on every branch, and the invariant hub refuses `settledCents > 0` without `claimNoticeMet`, complete documents and `claimYearIndex === settledYear` (`invariants-insurance.ts:109-120`).
- Multi-day losses collapse into the one persisted claim clock: `claimLossDay`, `claimReportedDay`, `adjusterHoldUntilDay`, and readiness re-checks notice, documents and hold (`insurance-engine.ts:1133-1159`).
- Prevented planting is deduped on three pools: per policy/event/year (`preventedPlantingClaimKey`), per claim identity (`preventedPlantingPaidKey`), cumulative crop-year acres (`preventedPlantingCumulativeKey`) and per-policy acres (:867-888). A duplicate scheduled item is dropped with a notice instead of paying (`settleDuePreventedPlanting` :672-698). Settlement is wired in `lending-night.ts` (settlementSweepsNight -> `settleDuePreventedPlanting`).

## What is broken or missing

1. **Deadline basis (F70-3, High).** `rmaClaimTimeliness` compares run-day `lossDay` with the Jan-based `dec10CutoffDay` 344 (`insurance-engine.ts:265`), and `claim_prevented_planting` compares run-day `state.clock.day`/`eventStart.day` with the Jan-based Dec 10 (344) and final-planting (151 corn / 166 soybean) values (`insurance.ts:733`, `:748`). Arithmetic probe: day 344 is Feb 7 and day 151 is Jul 29. A loss or claim on run days 286-344 is accepted as before the "Dec 10" cutoff; a prevented-planting event through Jul 29 passes the "May 31" final-planting gate.
2. **Loss day is caller-asserted (F70-6, Medium).** `report_crop_loss` takes `lossDay` from the caller (`insurance.ts:504-515`, default today), constrained only by `1..currentDay` and the coverage start (:556-582). No persisted evidence (harvest day, event window, failed-stand stamp) anchors it, so an agent that discovers a loss weeks later can report `lossDay = today` and satisfy `rmaClaimTimeliness`'s 72-hour window.
3. **72-hour notice is refused when documents are missing (F70-5, Medium).** `report_crop_loss` returns `MISSING_DOCUMENT` before recording the notice (:601-617), although `reportCropLossNotice` accepts `documentsComplete: false` and `cropClaimReadiness` checks documents separately at settlement (:1149-1151). A real, timely loss filed without a pre-existing proof-of-loss is permanently late.
4. **Appeal is a dead end for most losses (F70-7, Medium).** The 60-day window starts at `lossDay` (`insuranceAppealDecision` :816), but the denial notice an appeal must cite is only written at Day-365 settlement (`insurance-night.ts#claimDenialNotice` :35-59). A loss before day 305 can never be appealed in time, even though the denial is not visible until day 365.
5. **Coverage-void trap (F70-4, High).** Indemnity is withheld when `filed:insurance_sales_closing:<day>` is missing or after day 15 (`coverageVoidForFilings` :1181-1200; `insurance-night.ts:326-358`). The only writer is `file_report` (`compliance.ts:554-605`), but the deadline hint names `enroll_insurance` (`observe-alerts.ts:705-712`), and enrollment is allowed until run day 74 (`insurance.ts:329`). An agent that enrolls after day 15 and files the report honestly gets zero indemnity at settlement.
6. **Prevented-planting notice is an unenforced requirement (F70-15, Low).** `COMPLIANCE_FILING_REQUIREMENTS` declares `prevented_planting_notice` with `missedOutcome: 'programme_payment_forfeited'` (`compliance-system.ts:73-80`), but no code reads that filing; `settleDuePreventedPlanting` pays regardless.

## Fix

- Convert all RMA days through `runDayFromJanDayOfYear` before any comparison or deadline observation (F70-3).
- Derive `lossDay` from persisted evidence (`harvestLog.day`, a failed-stand stamp, or the event window) and reject a caller value earlier than that evidence (F70-6).
- Accept the notice with `documentsComplete: false` and let document completion satisfy `cropClaimReadiness` later; keep the `MISSING_DOCUMENT` response but as a warning field (F70-5).
- Anchor the appeal window to the denial notice day, or write the denial at claim-block time rather than only at settlement (F70-7).
- Auto-file or prominently require `insurance_sales_closing` at enrollment, and point the deadline's `enablingTool` at `file_report` (F70-4).
- Gate `settleDuePreventedPlanting` on the prevented-planting notice filing, or remove the declared forfeiture (F70-15).
