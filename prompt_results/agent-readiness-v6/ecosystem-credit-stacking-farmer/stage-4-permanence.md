# Stage 4 — Permanence

**Verdict:** Fully functional. Later reversals debit a clawback and unsettled verified value is booked into NAV once.

## Evidence matrix

| Claim | Current symbol / source | Evidence class | Status |
|---|---|---|---|
| Clawback math | `src/farmbench/engine/ecosystem-markets.ts#ecosystemPermanenceClawback`, called from cancellation/expiry paths | source-verified | pass |
| Pending clawback | `ecosystem-markets.ts#ecosystemPendingClawbackCents` | source-verified | pass |
| NAV once | `ecosystem-markets.ts#ecosystemNavCents`, `#ecosystemCreditsNavCents` (excludes `note:'credits settled'`) | source-verified | pass |
| Expiry | `ecosystem-markets.ts#expireEcosystemRecordsForState` | source-verified | pass |

## Complete trace

- **Exposed / reachable / executed:** cancel/verify/settle tools call the engine clawback and expiry helpers; no shadow.
- **Effective:** a reversal debits a bounded clawback; a settled record leaves the off-balance-sheet NAV bucket; unsettled verified value books once.
- **Observable/recoverable:** clawback amount/status disclosed in record data; cancellation non-destructive apart from priced clawback.
- **Settled/durable:** records/notes persist; invariants bound advanced-systems state.
- **Repeatable/economical:** repeat cycles work; no double NAV credit found.
- No finding in this stage.

## Renewal (current source)

Renewed 2026-11-30: this stage is fully functional in current source; no renewed finding touches it. Current symbols: `requiredActionsForPractice`, `verifyEcosystemCreditsFromState`, `certificationEvidenceCorroborated`, `recordLoanDefaultConsequences`. Historical stage analysis above is retained.
