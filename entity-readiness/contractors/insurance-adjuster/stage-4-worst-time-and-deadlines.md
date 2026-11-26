# Stage 4 — Worst time to engage and deadline consequences

**Stage verdict: Partially functional.** The three advertised codes are emitted by real gates, but the notice window is caller-backdatable, the appeal window is measured from the loss day rather than the denial, and denials are only produced at terminal Night.

## Evidence matrix

| Claim | Evidence class | Source symbol / location |
|---|---|---|
| `CLAIM_LATE` is the handler result code for an untimely notice | source-verified | `tools/registry/insurance.ts:244`; `CLAIM_LATE` is a registered code (`tools/tool-codes.ts:173,512`) |
| `INSURANCE_CLAIM_FILED` / `INSURANCE_CLAIM_LATE` notices are emitted from the same gate | source-verified | `tools/registry/insurance.ts:233-241` |
| `INSURANCE_CLAIM_BLOCKED` is emitted by the real year-end gate | source-verified | `engine/finance/insurance-night.ts:217-239`; registered notice/code at `tools/tool-codes.ts:230,543` (notice codes are not dispatch codes) |
| `reportedDay < lossDay` is rejected | source-verified | `engine/insurance-engine.ts#reportCropLossNotice` :596-598 |
| **A late loss can be backdated by supplying `reportedDay` within 3 days of `lossDay`** | source-verified | `tools/registry/insurance.ts:175-178` reads caller `lossDay`/`reportedDay` with no bound to `state.clock.day`; `engine/insurance-engine.ts:589-608` checks only 1..365 and `reportedDay >= lossDay`; the actual notice uses `state.clock.day` at `insurance.ts:230` |
| Non-crop notice is likewise caller-dated | source-verified | `tools/registry/insurance.ts:527-532`, :778-787; `engine/non-crop-insurance.ts#claimNoticeMet` :103-115 |
| Dec-10 cutoff cannot be bypassed by backdating `reportedDay` alone | source-verified | `engine/calibrated-finance.ts#rmaClaimTimeliness` :218-220 tests `lossDay > 344` |
| 7-day hold and 60-day appeal are only evaluated at day-365 settlement / appeal invocation | source-verified | `engine/insurance-engine.ts:656-661` (hold), :341-365 (appeal window); `engine/finance/insurance-night.ts:95-97` (day-365-only settlement) |
| Appeal `appealDay` is engine-derived, not caller-supplied | source-verified | `tools/registry/insurance.ts:429` ignores caller `appealDay`; echoed in `ignoredArgs` :440-446 |
| Denials are emitted only at day-365 Night, which is non-interactive | source-verified | `engine/finance/insurance-night.ts:217-239`; `runner/dispatcher.ts:1015-1035` (`PHASE_NOT_ALLOWED`, "night is non-interactive"); `runner/phase-advance.ts#advanceInteractivePhase` :225-236 |

## Complete end-to-end trace

- **Public tool/action + exact schema:** `report_crop_loss` (`policyId`, `lossDay`, `reportedDay`, `yearIndex`); `appeal_insurance_denial` (`policyId`, `claimId`/`noticeId`, ignored `deniedCents`/`denied`/`lossDay`/`appealDay`/`evidenceComplete`/`windowDays`); `claim_non_crop_loss` (`lossDay`, `reportedDay`, hint `lossCents`).
- **Registration / availability predicate:** M/A/E, no state predicate; `app/insurance` entries :150-266, :383-509, :732-877.
- **Handler:** `report_crop_loss` :158-263 → `reportCropLossNotice` (engine :577-620) → notice code selection :233-241; `appeal_insurance_denial` :391-507 → `findInsuranceClaimDenial` (engine :468-515) → `insuranceAppealDecision` (engine :330-373).
- **Engine mutation:** claim fields including `adjusterHoldUntilDay = reportedDay + 7`; notices; immediate appeal cash posting.
- **Scheduler / Night caller:** `insuranceSettlementNight` day 365; no scheduler work order; night mutation tools are rejected by dispatcher.
- **Persisted state + invariants:** `claimNoticeMet`, `claimTimelinessReason`, `claimYearIndex`, `claimReportedDay` on the policy; notices with id `NOTICE-INS-CLAIM-${policyId}-${yearIndex}-${reportedDay}` (`insurance.ts:229`).
- **Observation / alert:** `report_crop_loss` result data `noticeMet`, `timelinessReason`, `dec10CutoffDay`, `readiness` (`insurance.ts:245-261`); `namedDeadlines` and Dec-10 deadline as in stage 3.
- **Ledger / NAV settlement:** blocked/late claims post no indemnity; premium already billed at day 227; accepted appeal posts immediately (`insurance.ts:454-470`).
- **Exact source symbols:** `TOOL_REGISTRY` → `providerVisibleTools` → `exportToolSchemas` → `availableToolsForState` → `validateToolArgs` → `invokeTool` → `normalizeToolArgKeys` → `reportCropLossNotice`/`rmaClaimTimeliness` → `cropClaimReadiness` at `insuranceSettlementNight` → `buildObservation` → `postLedgerEntry` → `scoreFarmRun` → `assertStateInvariants`.

## Gate assessment

- **Exposed — PASS (source-verified).**
- **Reachable — PASS (source-verified).**
- **Executed — PARTIAL:** the `CLAIM_LATE`/blocked/filed codes are live; the appeal gate cannot be reached in a normal season.
- **Effective — PARTIAL:** the notice window is bypassable by backdating (IA-13).
- **Observable and recoverable — PARTIAL:** rejection codes are specific and non-destructive, but a blocked notice has no `enablingTool` pointing to the appeal tool (`observe-alerts.ts:1495-1547`).
- **Settled and durable — PARTIAL:** crop settlement uses `settledYear` to prevent same-year double payment; duplicate notice ids still fail the invariant hub.
- **Repeatable and economical — NOT VERIFIED.**

## Finding links

- **IA-13 (Critical):** caller-controlled `reportedDay` backdates the 72-hour notice gate.
- **IA-01 (Critical):** duplicate notice id crash.
- **IA-04 (High):** appeal window unreachable/incorrectly anchored.
- **IA-05 (Medium):** self-attested document gate.
