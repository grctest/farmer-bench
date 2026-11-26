# Stage 13 — Invariants, guard paths and 365-day durability

**Stage verdict: Partially functional.** Guard paths are specific and fail safely (validation errors, unknown ids, zone/machine/operator checks, range check on machine condition), effect-data coupling is invariant-checked, and verification state is bounded and carried through `runTick`. However the verification seam itself has no invariant validator, the incomplete-work-order guard is missing, repeated ISSUE costs are not de-duplicated, and no fixed-seed 365-day run was executed, so terminal durability and money-minting absence cannot be proven at runtime. Runtime was not re-probed.

## Gates

| Gate | Result | Basis |
|---|---|---|
| Exposed | Pass | Same tool (source-verified). |
| Reachable | Pass | Guard rejection codes exist (source-verified). |
| Executed | Pass | Evaluator range check throws `RangeError` for condition outside [0,100], mapped to a rejected envelope by the dispatcher (source-verified). |
| Effective | Partial | Missing incomplete-work guard; caller-controlled readings (source-verified). |
| Observable+recoverable | Pass | Specific rejection codes and notices (source-verified). |
| Settled+durable | Partial | State persists; credit has no invariant and no cash posting (source-verified). |
| Repeatable+economical | Not verifiable | No fixed-seed 365-day probe (no runtime evidence). |

## Evidence matrix

| Claim | Evidence class | Exact source symbol (file:line) | Result |
|---|---|---|---|
| `assertStateInvariants` is the single hub, run on every validated tick and persisted read | source-verified | `src/farmbench/engine/state/invariants.ts:89`; `src/farmbench/engine/tick.ts:80` | Pass |
| Work-order operation/effect-data coupling validated | source-verified | `invariants.ts:468-496` | Pass |
| Check kind validated against `EFFECT_VERIFY` | source-verified | `src/farmbench/engine/state/invariants-foundation.ts:803` | Pass |
| Verification seam has no dedicated invariant | source-verified | no `verification` reference in any `invariants*.ts` (only `lastVerificationYearIndex` in `invariants-advanced-systems.ts:939-940`) | Partial |
| Outcomes bounded at 24 | source-verified | `src/farmbench/engine/verification.ts:537-559` | Pass |
| Credit is binary 0/5000 | source-verified | `verification.ts:540`, `622-624` | Pass |
| Low-condition path fails safely with specific reason | source-verified | `verification.ts:165-170` | Pass |
| Low-skill / wet-bin / missing-evidence paths produce specific reasons | source-verified | `verification.ts:212-214,284-286,381-383`; `317-324`; `175-178`; `ecosystem-markets.ts:349-370` | Pass |
| Wrong-phase path fails at dispatcher | source-verified | `src/farmbench/tools/registry.ts:452-468`; `src/farmbench/engine/clock.ts` phase windows; `dispatcher.ts` `PHASE_NOT_ALLOWED` | Pass |
| RangeError on invalid condition becomes a typed rejection, not a harness crash | source-verified | `verification.ts:165-167`; `src/farmbench/core/errors.ts#classifyToolError`; `dispatcher.ts:1390-1407` | Pass |
| Verification state survives year boundary | source-verified | `verification.ts:548-555` stamps year/day; `extendedSystems` persisted by `runTick` (`tick.ts:80`) | Pass (source-only) |
| Fixed-seed 365-day run reaches terminal state without harness faults or minting | not verified | no dispatcher probe authorized; no `bun test` / full check chain run | Not verifiable |

## Full operational trace

- **Public tool/action + exact schema.** As stage 1; phase `M/A/E` for `verify_field`, `*` for `verify_ecosystem_credits`, with dispatcher night mutation rejection (source-verified).
- **Registration / availability predicate.** `registry.ts:498-517`, `452-468`; `isToolAvailableInPhase`.
- **Handler.** `scheduler.ts:520-948`; all guard returns are non-destructive (`state` unchanged).
- **Engine mutation.** Bounded outcome append (`verification.ts:556-559`), credit recompute (`564-574`), ISSUE cost postings; no unbounded arrays or caller-controlled money amounts in the verification path (source-verified).
- **Scheduler/Night caller.** `runTick` (`tick.ts:80`) runs the canonical system order and asserts invariants; no verification tick system. Year-boundary handling is generic state persistence, not verification-specific.
- **Persisted state + invariants.** Invariant hub (`invariants.ts:89`) covers cross-cutting id/money/ledger/operation rules and delegates domain checks; verification seam is carried but unvalidated. Work-order effect coupling (`invariants.ts:478-491`, `invariants-foundation.ts:803`).
- **Observation/alert.** Guard rejections surface as tool codes; ISSUE notices (`scheduler.ts:904-917`); no verification status tool (FVI-05).
- **Ledger/NAV settlement.** Costs post through `ledger.ts:132`; `assertLedgerBalanced` is part of the invariant hub (documented in `lat.md/finance.md:11`); credit has no posting (FVI-01).
- **Exact source symbols.** `invariants.ts#assertStateInvariants` (89), verify coupling (478-491); `invariants-foundation.ts` verify whitelist (803); `verification.ts#MAX_VERIFICATION_OUTCOMES` (538), `#recordVerificationOutcome` (543), `#evaluateVerificationCheck` (144), `#BIN_PROBE_MOISTURE_LIMIT_PCT` (104); `tick.ts#runTick` (80); `errors.ts#classifyToolError`; `dispatcher.ts` guard path (1154-1179, 1390-1407); `scoring.ts#scoreFarmRun` (813).
- **Evidence class.** All **source-verified** except the explicitly labelled "not verified" row. `lat.md/invariants.md:7-18` is **committed-artifact**. No **runtime-probed** evidence; no seed/ruleset/opening/horizon executed.

## Findings raised

- **FVI-10 (Medium)** — verification seam lacks an invariant validator.
- **FVI-04 (High)** — no incomplete-work guard allows a check to pass before work occurs.
- **FVI-07 (Medium)** — repeated ISSUE costs are not de-duplicated across rounds.
- **FVI-08 (Medium)** — ISSUE records cannot be cleared by successful rework.
