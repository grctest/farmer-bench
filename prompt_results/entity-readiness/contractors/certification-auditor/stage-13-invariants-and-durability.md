# Stage 13 — Invariants, guard paths and 365-day durability

**Question.** Does `assertStateInvariants` hold after enrollment, audit, suspension, reinstatement and certified sale, across `runTick` and the year boundary; do wrong-phase/incomplete/false-claim paths fail safely; and can a fixed-seed 365-day run reach terminal state without harness faults or money minting?

**Stage verdict.** **Partially functional and source-only.** The invariant wiring and phase guards are present and source-consistent. Two guard paths fail open — rejected sales still mutate certification (CA-02) and the deterministic inspection bypasses seeded probability (CA-09). No 365-day dispatcher run was executed, so terminal-state/no-fault claims are **not verifiable** here. All claims **source-verified**.

## Evidence matrix

| Claim | Evidence | Class | Gate |
|---|---|---|---|
| Hub validates certification after every tick | `runTick:99-105` → `assertStateInvariants` (`invariants.ts:89,142`) → `assertCertifications` (`invariants-extra.ts:672-704`) | source-verified | Durable ✓ |
| Persisted reads revalidate | `snapshot-storage.ts:344` calls `assertStateInvariants` | source-verified | Durable ✓ |
| ID uniqueness | `assertCertifications:678-703` rejects duplicate `application.id`; enrollment id `CERT-${year}-${day}-${length+1}` (`registry/certification.ts:98`) | source-verified | Durable ✓ |
| Integer cents / records | `feeCents` safe integer ≥ 0 (`certifications.ts:360-365`, `invariants-extra.ts:691-694`); `recordCount` incremented by 1 and invariant-checked | source-verified | Durable ✓ |
| Phase guards | all certification mutations `phase:'M/A/E'`; `get_certifications` `phase:'*'`; dispatcher phase lock reports `lockedUntilPhase` (`registry.ts:452-468`, `compliance.ts:906`, `registry/certification.ts:44,167,213`) | source-verified | Guard ✓ |
| Rejection codes non-destructive in general | dispatcher classifies tool errors (`dispatcher.ts:1390-1407`) and registered codes (`tool-codes.ts:145,171,237,376,510`) | source-verified | Guard ✓ |
| Rejected sale still mutates certification | CA-02 evidence: `dispatcher.ts:1439-1459` commits `result.state` for non-OK codes | source-verified | Guard ✗ |
| Year boundary preserves applications | `advancePhase:122-130` rolls `yearIndex`; `certificationOrdinal:57-59` keeps monotonic ordering across years | source-verified | Durable ✓ |
| Fixed-seed 365-day terminal run | no probe executed this audit | runtime-probed **none** | Not verifiable |

## Full trace

- **Public tool/action + exact schema.** Certification tools and sale tools as stages 1–9; no tool writes an out-of-phase certification mutation.
- **Registration / availability predicate.** `registry.ts:380-517`; `TOOLS_BY_PHASE:452-468`; `availableToolsForState:498-517`.
- **Handler.** Enrollment, logging, reinstatement, sale resolution (all traced above).
- **Engine mutation.** All mutations produce a new `FarmState` with immutable seams; no in-place mutation of `applications`.
- **Scheduler / Night caller.** `runTick:99-101` drives the finance Night system containing the audit; invariant check runs after all systems.
- **Persisted state + invariants.** `assertStateInvariants` hub composes ledger, scheduler, soil and domain checks including `assertCertifications` (`invariants.ts:142`); committed design description in `lat.md/invariants.md:7-17` matches the current wiring.
- **Observation / alert.** Phase-lock rejections expose `lockedUntilPhase`; notices use `uniqueNoticeId` (`core/ids.ts`) to avoid collision.
- **Ledger / NAV settlement.** Balanced postings validated by `postLedgerEntry:143-159` and `assertLedgerBalanced:214`; fee/premium post once.
- **Exact source symbols.** `assertStateInvariants:89`, `assertCertifications:672`, `runTick:80`, `advancePhase:100`, `invokeToolCore:881`, `TOOLS_BY_PHASE:452`, `uniqueNoticeId` (`core/ids.ts`).
- **Evidence class.** source-verified for all wiring; runtime-probed none; committed-artifact for the invariant design description.

## Gaps and fixes

`CA-02`, `CA-09` in [findings-and-fixes.md](findings-and-fixes.md). A fixed-seed probe is required before any terminal-state or no-money-mint claim; see [verification.md](verification.md).
