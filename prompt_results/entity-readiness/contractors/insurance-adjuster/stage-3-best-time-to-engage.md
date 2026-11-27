# Stage 3 — Best time to engage (notice window and deadlines)

**Stage verdict: Partially functional.** The 72-hour notice and Dec-10 hard cutoff are live, distinct gates and deadlines are published on a 60-day horizon, but the design-doc day numbers are stale, pre-enrollment deadlines are invisible, and "file immediately" is not reinforced by any enabling tool on a covered loss.

## Evidence matrix

| Claim | Evidence class | Source symbol / location |
|---|---|---|
| `CROP_CLAIM_NOTICE_DAYS = 3` (72 hours) | source-verified | `engine/insurance-engine.ts#CROP_CLAIM_NOTICE_DAYS` :530; consumed at :606-608 |
| `report_crop_loss` is valid only inside the window | source-verified | `engine/calibrated-finance.ts#rmaClaimTimeliness` :208-225; `engine/insurance-engine.ts#reportCropLossNotice` :602-608; handler result `CLAIM_LATE` at `tools/registry/insurance.ts:244` |
| Dec-10 hard cutoff (day 344) makes a claim late even inside 72 hours | source-verified | `engine/calibrated-finance.ts#rmaClaimTimeliness` :218-220; `RMA_DEADLINES.dec10CutoffDay` :170 |
| Shipped RMA deadlines are 74 / 196 / 227 / 344, not 15 / 137 / 200 | source-verified | `engine/calibrated-finance.ts#RMA_DEADLINES` :165-174; `engine/insurance-engine.ts#RMA_INSURANCE_DEADLINES` :22-27; `createInsurancePolicy` fallback defaults 15/137/200 at :108-112 are **not** used by `enroll_insurance`, which passes the calibrated deadlines (`tools/registry/insurance.ts:138`) |
| Notice result discloses loss day, reported day, deadline, hold and readiness | source-verified | `tools/registry/insurance.ts:245-261` |
| Sales-closing / acreage-report / premium-due deadlines are published with `daysUntil` on a 60-day horizon | source-verified | `engine/observe-alerts.ts#namedDeadlines` :347-374, insurance loop :402-424; `engine/observe-views.ts:2190-2194` |
| Dec-10 cutoff is always published with enabling tool `report_crop_loss` | source-verified | `engine/observe-views.ts:2180-2208` |
| Before enrollment the three RMA deadlines are not published (loop is over `state.insurance.policies`) | source-verified | `engine/observe-alerts.ts:402-424` |
| Enrollment is blocked after sales-closing day 74, with `currentDay`/`salesClosingDay` in the result | source-verified | `tools/registry/insurance.ts:97-108` |
| Acreage report filing is idempotent and discloses prior filing | source-verified | `tools/registry/finance.ts#file_acreage_report` :1078-1149 (`ALREADY_FILED` at :1129-1133) |
| `risk_loss_claim` opportunity names `report_crop_loss` with a prerequisite | source-verified | `engine/profit-opportunities.ts:248-252`; surfaced via `buildObservation` opportunities |

## Complete end-to-end trace

- **Public tool/action + exact schema:** `enroll_insurance` (`crop`, `coverageLevel`, `insuredAcres`, `unitStructure`, `fields`, `policyId`; ignored `aph`, `projectedPriceCents`, `premiumRate`, `subsidyPct` at `insurance.ts:109-114`); `report_crop_loss` (`policyId`, `lossDay`, `reportedDay`, `yearIndex`); `file_acreage_report` (`crop`, `filedAcres`, `year`); `close_program_documents` (`programId`/`requiredDocuments`, `documents`).
- **Registration / availability predicate:** all insurance entries are M/A/E with no state predicate; `file_acreage_report` is finance-domain M/A/E; `close_program_documents` is finance-domain M/A/E. Dry-run is not supported for `insurance` domain (`registry.ts#DRY_RUN_DOMAINS` :198-209, :212-215).
- **Handler:** `enroll_insurance` :67-146; `report_crop_loss` :158-263; `file_acreage_report` `finance.ts:1084-1149`; `close_program_documents` `programs.ts:931-1019`.
- **Engine mutation:** policy creation with derived APH/price/premium/deadlines (`createInsurancePolicy` :82-141); claim fields via `reportCropLossNotice`; acreage/doc markers in `programsState.applications`.
- **Scheduler / Night caller:** none at filing time; premium billed at `insuranceBillingNight` (`finance-system.ts:116`) on day 227; indemnity at day 365 (`finance-system.ts:118`).
- **Persisted state + invariants:** deadlines are copied into the policy at enrollment (`insurance-engine.ts:127-132`) and persisted in `insurance.policies`; notices carry `day`, `yearIndex`, `phase`. `assertStateInvariants` validates notice uniqueness but not deadline ordering.
- **Observation / alert:** `namedDeadlines` (60-day horizon) and the Dec-10 deadline; `report_crop_loss` result data; `get_observation` (`engine/observe.ts#buildObservation` :1669).
- **Ledger / NAV settlement:** no cash at filing; premium/indemnity as in stage 2/10.
- **Exact source symbols:** `TOOL_REGISTRY` → `exportToolSchemas` → `availableToolsForState` → `validateToolArgs` → `invokeTool` → `enroll_insurance`/`report_crop_loss` → `createInsurancePolicy`/`rmaClaimTimeliness`/`reportCropLossNotice`/`claimDocumentsFiledForCrop` → `cropClaimReadiness` at `insuranceSettlementNight` → `buildObservation`/`namedDeadlines` → `postLedgerEntry` → `scoreFarmRun` → `assertStateInvariants`.

## Gate assessment

- **Exposed — PASS (source-verified).**
- **Reachable — PASS (source-verified):** no hidden prerequisite for enrollment; document prerequisites for a notice are both obtainable through public tools.
- **Executed — PASS for the window gate (source-verified):** `rmaClaimTimeliness` runs on every notice; an out-of-window report still records a claim but returns `CLAIM_LATE` and cannot be ready at settlement.
- **Effective — PARTIAL:** the window changes the payable outcome; the hold and deadline visibility before enrollment do not.
- **Observable and recoverable — PARTIAL:** post-loss result data is explicit; a covered loss/event does not automatically produce an `enablingTool` for `report_crop_loss` (`NOTICE_TOOL_BY_CODE` at `observe-alerts.ts:1495-1547` has no insurance codes).
- **Settled and durable — PASS for the notice window.**
- **Repeatable and economical — NOT VERIFIED.**

## Finding links

- **IA-10 (Low):** design-doc days 15/137/200 contradict shipped calibrated days 74/196/227; the agent sees the calibrated values only after enrollment.
- **IA-05 (Medium):** `documentsComplete` is self-attested through `close_program_documents` rather than a genuinely independent proof-of-loss record.
- **IA-06 (Medium):** the hold adds no intermediate engagement clock.
