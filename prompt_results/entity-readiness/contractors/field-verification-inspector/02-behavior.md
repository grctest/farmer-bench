# Stage 2 — What the service actually does versus what it only records

**Verdict: Pass.** A check computes `PASS`/`ISSUE_FOUND` from persisted effect data and gates priced downstream outcomes; it is not a label-only append.

## Evidence matrix

| Claim | Source symbol | Evidence class |
|---|---|---|
| Outcome computed from effect data, skill, condition, calibration, readings | `verification.ts#evaluateVerificationCheck:259-583` | source-verified |
| No caller-supplied action/price labels trusted by the evaluator | `verification.ts#verificationEvidenceForState:213-251`, `verificationReadingsForOrder:120-160` | source-verified |
| Every finding maps to a priced/observable downstream effect | `scheduler.ts:956-1107` (`VERIFY_RESEED`, `SPRAY_DRIFT_RECORD`, `FEED_RATION_CORRECTION`, `BIN_SPOILAGE_RESPONSE`, `CALIBRATION_FIX`, `MISSING_RECORD_REFILE`) | source-verified |
| Outcome persisted and gates the credit | `verification.ts#recordVerificationOutcome:752-838`, `#cleanAuditCreditCents:911-913` | source-verified |
| Outcome reasons returned verbatim to the agent | `scheduler.ts:1159-1160` | source-verified |

## Complete trace

- **Tool/action & schema:** `verify_field` `checkKind` (stage 1); the optional `instructionText` only appends an audited instruction (`scheduler.ts:903-923`).
- **Handler:** `prior = state.workOrders.find(id)` must be `complete` (`:669-683`); `verificationOutcomeFor` short-circuits duplicates (`:723-740`); evidence assembled at `:795-824`; downstream at `:956-1107`; persisted at `:1137-1143`.
- **Engine mutation:** evaluator reads `prior.effectData`, machine condition, operator skill, calibration age, inventory moisture and ration spec from state (`verification.ts:166-251, 259-311`); each of the eight `match` branches adds machine-readable `reasons` and `reworkHours` (`:313-577`); returns `finding` at `:578-583`.
- **Scheduler / Night:** a `-V` verify work order is created and completed inline for the six operation-bound kinds (`activateOperationWorkOrder`, `scheduler.ts:877-901`); standalone kinds complete with `STANDALONE-AUDIT` reservation (`:856-870`). No Night caller re-runs checks.
- **Persisted state & invariants:** outcome row with key `(workOrderId, checkKind, yearIndex, day)` (`verification.ts:689-713, 762-783`); `assertVerificationState` validates bounded/kind/finding and credit parity (`invariants-extra.ts:2185-2224`).
- **Observation / alert:** `NOTICE-VERIFY-<verifyId>` on ISSUE_FOUND (`scheduler.ts:1120-1134`); `get_verification_status` reports outcomes and prerequisites (`records.ts:89-113`).
- **Ledger / NAV:** priced downstream postings and once-only credit (stages 10); `scoreFarmRun` reads cash-based NAV.
- **Evidence class:** source-verified; no runtime re-probe.

## Findings

- VER-H1 (High): `calibration_check` branch can never fire — one of eight "does" branches is dead.
- VER-C1 (Critical): the downstream credit gate is unreachable, so a clean result does not produce the advertised 5,000¢ outcome.
