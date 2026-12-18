# Stage 13 — Invariants, guard paths and 365-day durability

**Verdict: Pass with findings.** Verification state is structurally validated on every checked tick and persists across ticks and the year boundary; the remaining risk is the dead rework-clearing path (VER-H2), not a harness crash. No fixed-seed 365-day run was executed.

## Evidence matrix

| Claim | Source symbol | Evidence class |
|---|---|---|
| Hub calls verification invariant | `invariants.ts#assertStateInvariants:160` → `invariants-extra.ts#assertVerificationState:2185-2224` | source-verified |
| Outcome bounds, kinds, integer rework, day/year validity, key uniqueness | `invariants-extra.ts:2192-2213` | source-verified |
| Credit/gate parity invariant | `invariants-extra.ts:2217-2223` | source-verified |
| `runTick` does not rewrite verification state | `tick.ts` (no verification references) | source-verified |
| Ledger balance after credit/corrections | `ledger.ts#postLedgerEntry` (balanced postings), `verification.ts:805-817`, `scheduler.ts:1031-1047` | source-verified |
| Year boundary keeps once-only marker | `verification.ts:672-674, 796-798, 829` | source-verified |
| Guard paths fail safely (low condition, low skill, wet bin, missing evidence, wrong phase) | `verification.ts:293-577`; `scheduler.ts:669-791`; `ecosystem-markets.ts:657-662` | source-verified |
| Fixed-seed 365-day terminal run | not probed | not re-probed |

## Complete trace

- **Tool/action & schema:** `verify_field`, `verify_ecosystem_credits` (stages 1–2).
- **Registration/availability:** as stage 1; phase `M/A/E` / `*`, so wrong-phase calls are rejected by the phase index (`registry.ts#toolsForPhase:1037-1039`).
- **Handler:** all guard paths return the original or activated state with a specific code (stage 8).
- **Engine mutation:** balanced ledger entries; `finance.cashCents` recomputed; no money minting path found — the credit is guarded by `cleanAuditCreditCents(state) === 0` and `creditSettlementYearIndex` (`verification.ts:800-804`).
- **Scheduler/Night:** no Night verification pass; verification state is carried forward by immutable spreads.
- **Persistence/invariants:** `assertVerificationState` is one delegate of the single hub; the book-credit parity check is conditional on an outcomes array, so lens-supplied credit buckets without outcomes are tolerated (`invariants-extra.ts:2214-2223`).
- **Observation/alert:** status tool and notices; no harness crash on the listed guards.
- **Ledger/NAV:** once-only posting; scoring bucket neutralized after settlement (`scoring.ts:689-707`).
- **Evidence class:** source-verified for structure; runtime 365-day behavior NOT re-probed.

## Findings

- VER-H2 (High): an ISSUE remains open across ticks and years because no producer stamps `reworkComplete`; durability of the *lock* is correct, but the advertised recovery is absent.
- VER-C1 (Critical): durability of the once-only marker is correct but no credit is ever settled, so the year-boundary settlement path is unexercised.
