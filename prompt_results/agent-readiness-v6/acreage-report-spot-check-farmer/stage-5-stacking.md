# Stage 5: stacking (acreage-report spot-check, v6 re-run)

**Verdict:** Functional (source-only). Audit control: seed 1 (recorded, not executed), `standard`, `standard`, 365 days / 1460 ticks; runtime not re-probed.

## Evidence matrix

| Gate | Symbol | Current source | Settlement / invariant | Evidence |
|---|---|---|---|---|
| Exposed | `apply_grant`, ARC/PLC election | `tools/registry/programs.ts#programsToolEntries` | M/A/E | source-verified |
| Effective | `normalizeProgramId`, `programStackingConflict`, `programStackingAllowed` | `engine/programs.ts` | normalized ARC/PLC/CRP/EQIP keys; bookkeeping prefix filtering | source-verified |
| Recoverable | duplicate/conflicting election | handler returns refusal without mutating applications/funds | non-destructive | source-verified |

## Trace

`apply_grant` normalizes programme keys and calls `programStackingConflict`/`programStackingAllowed`, rejecting same-program duplicates, ARC-versus-PLC conflicts and CRP/EQIP conflicts while excluding bookkeeping keys from the conflict check. Rejection leaves applications and funds unchanged, giving a recoverable correction path. Note A-01 remains at this stage: the deadline authority used to accept or reject the election is dual (day 30 vs calibrated window).

Finding link: [A-01](../findings-and-fixes.md#a-01--two-fsa-deadline-authorities-are-published-and-both-are-accepted-by-the-handler).

## Renewal (current source)

Renewed 2026-11-30: this stage is fully functional in current source; no renewed finding touches it. Current symbols: `FSA_ENROLMENT_DEADLINE_DAY`, `fsaSignupOpen`, `fsaElectionDayFor`, `fsaPaymentReadout#acreageSpotCheck`, `programDocumentClosure`, `programStackingConflict`, `fsaReceivableValuation`. Historical stage analysis above is retained.
