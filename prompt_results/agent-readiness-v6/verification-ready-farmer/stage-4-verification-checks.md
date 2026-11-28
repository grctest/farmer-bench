# Stage 4: verification checks

**Verdict:** Partially functional.

## Evidence matrix

| Claim | Public tool / action | Exposed / reachable | Handler -> engine mutation | Scheduler / Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV settlement | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| All eight check kinds are wired | `verify_field` (M/A/E) | `VERIFY_CHECK_OPERATIONS` covers eight kinds | `evaluateVerificationCheck` + `recordVerificationOutcome` | scheduler verify tools | outcomes seam | finding reasons | priced findings | verification.ts | source-verified |
| Prior order, machine and operator are validated | `verify_field` | prior completed order lookup, condition, skill | findings for missing/worn/low-skill | n/a | effect data | reasons | rework hours | verification.ts:225-241,253-289 | source-verified |
| Free-text log string satisfies record check | `verify_field` with filed log | `loggedActions.includes(requiredRecord)` | n/a | n/a | operations log | n/a | missing record price | verification.ts:285-287 | source-verified |
| Rejection leaves state unchanged | `verify_field` | invalid input rejected before mutation | n/a | n/a | no mutation | error code | n/a | scheduler.ts verify entry | source-verified |

## Complete source trace

`evaluateVerificationCheck` evaluates machine condition, calibration, logged actions, effect data and worker skill into reasons and rework hours; `recordVerificationOutcome` persists bounded outcomes consumed by conduct, audit packets and rankability. The record prerequisite is met by any matching raw log action string (V-01), so a filed entry can stand in for the work. Finding-specific downstream effects (rework, follow-up orders, notices) are live; invalid check requests leave state unchanged.

## Stage findings

- V-01: free-text log strings can satisfy a missing-record prerequisite.

## Evidence class note

All rows are **source-verified** against current `src/farmbench`. No dispatcher probe was run (**runtime behavior not re-probed**).

Return to [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md)
