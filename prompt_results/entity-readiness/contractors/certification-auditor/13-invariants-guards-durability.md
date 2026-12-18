# Stage 13 - Invariants, guard paths and 365-day durability

Audit context: seed `farmbench-audit-certification-auditor-02`; ruleset
`realism_v1`; opening `standard`; horizon 365 days / 1,460 ticks. No runtime
probe (not re-probed).

## Gate

`assertStateInvariants` must hold after enrollment, audit, suspension,
reinstatement and a certified sale, after `runTick` and across the year
boundary; incomplete-record, false-claim and wrong-phase paths must fail safely;
and a fixed-seed 365-day run using certification must reach a terminal state
without harness faults or money minting.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Invariants run after every tool call | `src/farmbench/runner/dispatcher.ts:1620` calls `assertStateInvariants(nextState)` on the post-call state | source-verified |
| Invariants run after every tick | `src/farmbench/engine/tick.ts:105-119` `assertSummaryInvariants` always and `assertStateInvariants` on the validate cadence | source-verified |
| Certification validator scope | `src/farmbench/engine/state/invariants-extra.ts:900-955` checks id uniqueness, certificationId, status label, acres, fee cents, recordCount, start day/ticks and each record's day/year/kind/field-or-herd. It does **not** check `certifiedAt`, `suspendedUntil*`, record uniqueness or status/clock consistency. | source-verified |
| Year-boundary arithmetic | `certifications.ts:62-64` `certificationOrdinal = yearIndex * 365 + day`; `clock.ts:100-131` rolls day 365 to year+1 day 1, so ordinals are continuous | source-verified |
| Wrong-phase path fails safely | `registry-types.ts:152-163` `isToolAvailableInPhase`; dispatcher returns `PHASE_NOT_ALLOWED` before the handler (mutation tools are `M/A/E`) | source-verified |
| Incomplete-record path fails safely | Premium 0 and notice; audit may suspend/fine (`certifications.ts:1132-1204`) | source-verified |
| False-claim path fails safely | 50,000 c fine posted as a payable when cash is short; violation marked; no premium paid (`:666-730`, `:1181-1211`) | source-verified |
| Harness-fault path | A tiny positive `acres` rounds the fee to 0, `postLedgerEntry` throws, and `classifyToolError` returns `HARNESS_ERROR` (`ledger.ts:664-686`; `tool-codes.ts:1017-1031`); the same applies to a zero reinstatement fee | source-verified (CERT-19) |
| Money-minting path | Ledger postings for fee, fine and premium are balanced; the economic issue is a price multiplier (CERT-10/CERT-11), not an unbalanced ledger | source-verified |
| 365-day terminal state | Not executed. No runtime evidence; the normal path has no obvious throw, but the zero-fee path above is a harness fault | not re-probed |

## Full trace

| Trace element | Value | Evidence class |
|---|---|---|
| Public tool/action | All certification tools plus sale tools | source-verified |
| Exact schema | As in stages 1 and 4 | source-verified |
| Registration / availability predicate | Phase gates only | source-verified |
| Handler | `certification.ts`, `compliance.ts`, sale handlers, `labor.ts` | source-verified |
| Engine mutation | `createCertificationApplication`, `recordCertificationPractice`, `auditCertificationsNight`, `suspendCertification`, `reinstateCertification`, `resolveCertificationSale` | source-verified |
| Scheduler/Night caller | `finance-system.ts#createFinanceSystem` -> `settlementSweepsNight` | source-verified |
| Persisted state and invariants | `assertCertifications` via `assertStateInvariants`; `assertLedgerBalanced`; `assertProgramsState` (markers) | source-verified |
| Observation / alert | Credentials slice, deadlines, premium-withheld notice | source-verified |
| Ledger / NAV settlement | Balanced entries for fee/fine; premium inside revenue; NAV bucket | source-verified |
| Exact source symbols | `tick.ts#runTick`, `invariants.ts#assertStateInvariants`, `invariants-extra.ts#assertCertifications`, `certifications.ts#certificationOrdinal` | source-verified |
| Evidence class | source-verified; no runtime-probed durability | - |

## Assessment

**Not verifiable at runtime; source paths hold with one harness-fault edge.**
The invariant hub runs after every tool call and tick, and the certification
validator accepts every state the audited paths write; the ordinal arithmetic is
continuous across the year boundary. Guard paths are non-destructive (premium
withheld, fine booked as payable). But the invariant does not catch duplicate
records, stale suspension labels or missing dates, so those survive a tick
unchanged; and a schema-valid sub-cent-acre enrollment produces a
`HARNESS_ERROR` rather than a validation refusal (CERT-19). No fixed-seed
365-day run was executed, so terminal-state durability and the absence of
harness faults on the normal path remain unproven.
