# Stage 8 — Cancellation, penalties and failure modes

**Stage verdict: Partially functional.** Non-crop lapse/re-enrolment and claim denial are live and non-destructive, and rejection codes are specific. Crop policies have no cancellation or lapse seam, and several guard paths still corrupt notice identity or pay without a covered event.

## Evidence matrix

| Claim | Evidence class | Source symbol / location |
|---|---|---|
| Non-crop lapse emits `NON_CROP_LAPSED` and claims pay zero until re-enrolment | source-verified | `engine/non-crop-insurance.ts#settleDueNonCropPremiums` :603-625; `tools/registry/insurance.ts:788-815` (`CLAIM_DENIED`, reason `policy lapsed; re-enrol before claiming`) |
| Re-enrolment clears lapse for later claims | source-verified | `engine/non-crop-insurance.ts#nonCropReEnrolledDay` :554-570; `#policyActive` :144-155 |
| Crop policies have no cancel/lapse tool or state transition | source-verified | `tools/registry/insurance.ts:57-878` has no crop cancel entry; `InsurancePolicy` has no status/lapsed field (`insurance-engine.ts:41-78`) |
| Denied/blocked/void claims get specific, non-destructive notices and no payout | source-verified | `engine/finance/insurance-night.ts:126-177` (fraud fine + notice), :192-216 (coverage void), :217-239 (claim blocked); all leave policy `settledYear` set |
| Returned appeal returns `APPEAL_DENIED` with a reason and no state change | source-verified | `tools/registry/insurance.ts:409-422,447-453`; code registered at `tools/tool-codes.ts:157,506`; used by the handler at `insurance.ts:417,450` |
| Insufficient cash leaves fraud fine unpaid without corrupting state | source-verified | `engine/finance/insurance-night.ts:133` (`next.finance.cashCents >= fine`) |
| `encodeNonCropPolicy`/`reportCropLossNotice` reject invalid amounts/days with typed errors mapped to `VALIDATION_ERROR` | source-verified | `engine/non-crop-insurance.ts:268-295`; `engine/insurance-engine.ts:582-598`; `tools/registry/insurance.ts:209-215,776-787`; `runner/dispatcher.ts:1390-1407` |
| Duplicate notice ids from repeated filing fail the invariant hub | source-verified | `tools/registry/insurance.ts:229,853`; `engine/state/invariants.ts:826-829` |
| A crop policy with no planted acres can still pay a full guarantee | source-verified | `engine/finance/insurance-night.ts:119,126-129,178-183` |
| Non-crop claim on undamaged asset pays and repeats | source-verified | `engine/non-crop-insurance.ts:512-517`; `tools/registry/insurance.ts:817-876` |

## Complete end-to-end trace

- **Public tool/action + exact schema:** `renew_non_crop_policy` (`policyId`), `enroll_non_crop_policy`, `claim_non_crop_loss`, `appeal_insurance_denial`, `report_crop_loss`; generated closed schemas via `fallbackArgKeysFor`.
- **Registration / availability predicate:** M/A/E, no predicate; no crop cancel tool exists anywhere in `TOOL_REGISTRY` (`registry.ts:113-193`).
- **Handler:** `insurance.ts:704-729` (renew), :627-692 (enroll), :741-876 (non-crop claim), :391-507 (appeal), :158-263 (crop notice).
- **Engine mutation:** non-crop re-enrol marker; `settledYear` on crop policies; notices; ledger cash on immediate payouts; no state change on rejection paths.
- **Scheduler / Night caller:** `settlementSweepsNight` (`lending-night.ts:101-102`) runs lapse and PP; `insuranceSettlementNight` (`finance-system.ts:118`) runs fraud/void/blocked branches.
- **Persisted state + invariants:** notices, scheduled items, ledger, `finance.cashCents`; `assertStateInvariants` checks ids/ledger only.
- **Observation / alert:** `NON_CROP_LAPSED`, `INSURANCE_COVERAGE_VOID`, `INSURANCE_FRAUD`, `INSURANCE_CLAIM_BLOCKED` notices are in `state.notices`, filtered into observation (`observe-views.ts:2212-2229`); none is mapped to a remedy tool in `NOTICE_TOOL_BY_CODE` (`observe-alerts.ts:1495-1547`).
- **Ledger / NAV settlement:** fraud fine posts `fines`/`cash`; blocked/void post nothing; `postLedgerEntry` at `ledger.ts:132-191` rejects unbalanced entries.
- **Exact source symbols:** `TOOL_REGISTRY` → `exportToolSchemas` → `availableToolsForState` → `validateToolArgs` → `invokeTool` → handler → `policyActive`/`claimPayoutCents`/`cropClaimReadiness`/`coverageVoidForFilings` → `insuranceSettlementNight`/`settlementSweepsNight` → `buildObservation` → `postLedgerEntry` → `scoreFarmRun` → `assertStateInvariants`.

## Gate assessment

- **Exposed — PASS** for existing tools; crop cancellation is not exposed at all.
- **Reachable — PASS.**
- **Executed — PARTIAL:** denial/lapse branches execute at Night; some rejection paths still produce invalid state.
- **Effective — PARTIAL:** non-crop lapse and denied appeal are effective; crop cancellation/lapse does not exist.
- **Observable and recoverable — PARTIAL:** codes are specific; no enabling tool links a denial notice to appeal or re-enrolment.
- **Settled and durable — PARTIAL:** no cash change on rejection, but duplicate notice ids crash the next tick.
- **Repeatable and economical — NOT VERIFIED.**

## Finding links

- **IA-01 (Critical)** duplicate notice id crash.
- **IA-02 (Critical)** non-crop claim mint/double-pay.
- **IA-07 (Medium)** no crop cancellation/lapse seam.
- **IA-14 (Critical)** indemnity without a covered event.
