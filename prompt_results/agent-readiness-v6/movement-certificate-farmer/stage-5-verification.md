# Stage 5 — Verification (movement-certificate farmer)

**Stage verdict: Partially functional.** Movement actions write chain-audit evidence consumed by reports and scoring, but no public verification action samples movement records; stored flags are trusted (MV-02).

## Evidence matrix

| Claim | Source symbol / file | Evidence class | Status |
|---|---|---|---|
| Movement actions write chain-audit evidence | `recordChainAudit:115` (`chain-audit.ts`) | source-verified | pass |
| Chain-audit report consumers | `chainAuditReport:37`; consumers `community.ts:334`, `verification.ts:800`, `conduct.ts:350`, `foundation.ts:904` | source-verified | pass |
| No verification action samples movement records | `evaluateVerificationCheck:253` sole tool caller `scheduler.ts:738` | source-verified | MV-02 (Medium) |

## Complete trace

- **Public tools:** `get_chain_audit` (`foundation.ts:144,903-904`); scheduler verification tool.
- **Registration / availability predicate:** `foundationToolEntries:1021`; `scheduler.ts:738`.
- **Handler → engine:** `evaluateVerificationCheck:253` runs on scheduler work-order verification only.
- **Scheduler / Night caller:** `scheduler.ts:738`.
- **Persisted state / invariants:** chain-audit evidence rows; `assertStateInvariants:115`.
- **Observation / alert:** audit report readouts.
- **Ledger / NAV:** conduct scoring consumes report.
- **Repeatability:** recomputed per verification.

**MV-02 (Medium):** add a verification check kind that samples `herd.movements` against `chainAuditReport` evidence and feeds conduct scoring. Positive: a forged/mismatched audit flag fails verification. Negative: correct movement evidence passes verification.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. **Partially functional** — still-open finding(s) MV-02 map to this stage (see `findings-and-fixes.md`). Implementation context: New/relevant symbols: `src/farmbench/engine/livestock-cohorts.ts#MOVEMENT_RECORD_CAP`, `src/farmbench/engine/livestock-movements.ts#HERD_MOVEMENT_CAP`.
Changed files: `src/farmbench/engine/livestock-cohorts.ts`, `src/farmbench/engine/livestock-sale-gate.ts`, `src/farmbench/engine/livestock-tick.ts`, `src/farmbench/tools/livestock/registry-livestock.ts`. Historical stage analysis above is retained; no runtime probe was run.
