# Stage 4: verification checks (verification-ready, v6 re-run)

**Verdict:** Partially functional. Audit control: seed 1 (recorded, not executed), `standard`, `standard`, 365 days / 1460 ticks; runtime not re-probed.

## Evidence matrix

| Gate | Public tool / symbol | Current source | Settlement / invariant | Evidence |
|---|---|---|---|---|
| Exposed | `verify_field action=verify` | `tools/registry/scheduler.ts#schedulerToolEntries`; `engine/verification.ts#VERIFY_CHECK_OPERATIONS` | eight kinds: dig/stand/coverage/spray/loss/bin/feed/calibration | source-verified |
| Executed | `evaluateVerificationCheck` | `engine/verification.ts:261-287` (`requiredRecord` at `:286`) | priced findings, follow-up orders | source-verified |
| Effective | machine condition, operator skill, calibration | prior-order lookup in `verification.ts`; `workerSkillFactor` (`engine/workforce.ts`) | quality/grade effects | source-verified |
| Reachable (gap) | required record | `loggedActions` from `loggedActionsFor(state)` (`:232`), caller override at `:271` | **V-01**: free-text match passes | source-verified |
| Recoverable | rejection leaves state unchanged | validation paths return without mutation | non-destructive | source-verified |

## Trace

All eight check kinds resolve through `VERIFY_CHECK_OPERATIONS` and `evaluateVerificationCheck`, which look up the prior order, machine condition, operator skill, calibration and logged actions, then persist a priced outcome via `recordVerificationOutcome` with a stable `(workOrderId, checkKind, yearIndex, day)` key (`verification.ts:626-711`). Synthetic check-order completion and notices are live. The defect is V-01: `requiredRecord` membership is tested against raw `loggedActions` strings (`verification.ts:286`), so a filed entry named "spray" can pass a coverage check without a real spray work order. No runtime probe was run.

Finding link: [V-01](../findings-and-fixes.md#v-01--agent-filed-log-strings-can-satisfy-verification-record-checks).

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. **Partially functional** — still-open finding(s) V-01 map to this stage (see `findings-and-fixes.md`). Implementation context: New/relevant symbols: `src/farmbench/engine/delegation.ts#FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`, `src/farmbench/engine/reputation.ts#regulatorStandingView`.
Changed files: `src/farmbench/engine/delegation.ts`, `src/farmbench/engine/reputation.ts`, `src/farmbench/engine/workforce.ts`, `src/farmbench/engine/observe-alerts.ts`. Historical stage analysis above is retained; no runtime probe was run.
