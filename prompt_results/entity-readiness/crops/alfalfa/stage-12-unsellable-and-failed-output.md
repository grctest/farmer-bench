# Stage 12 — Unsellable and failed output

## Claim under audit

Verify fallback factor, grade gates and invariants.

## End-to-end trace (direct source read; runtime not re-probed)

| Trace field | Current-source finding |
| --- | --- |
| Public tool / action + schema | `sell_*`, invariants |
| Registration + availability predicate | market registry; tick invariants |
| Handler | timing-curves.ts#contractSettlementMode:1027; state/invariants.ts#assertStateInvariants |
| Engine mutation | Unsigned lot takes 0.8 fallback |
| Scheduler / Night caller | Night settlement + invariant checks |
| Persisted state + invariants | Ledger and inventory stamps |
| Observation / alert | Specific rejection codes |
| Ledger / NAV settlement | No cash mint |
| Exact source symbols | timing-curves.ts:1016-1036; invariants.ts |
| Evidence class | source-verified |

## Evidence matrix

| # | Claim checked against current source | Exact symbol / location | Evidence class | Result |
| --- | --- | --- | --- | --- |
| 1 | 0.8 fallback priced, no hard gate | timing-curves.ts:1027-1036 | source-verified | PASS |
| 2 | Double-sale guarded | inventory removal + invariants | source-verified | PASS |
| 3 | Aged stand still produces a graded (lower) lot | crop-quality.ts:534,550 | source-verified | PASS |

## Gate assessment

| Gate | Assessment | Note |
| --- | --- | --- |
| Exposed | PASS | pass |
| Reachable | PASS | pass |
| Executed | PASS | pass |
| Effective | PASS | pass |
| Observable and recoverable | PASS | pass |
| Settled and durable | PASS | pass |
| Repeatable and economical | NOT VERIFIED | No runtime probe or complete source trace in this pass |

## Findings pinned to this stage

No finding ID is pinned to this stage's evidence matrix. Entity-level findings are listed in `findings-and-fixes.md`.

## Stage verdict

Stage 12 verdict: fail-closed in source.
