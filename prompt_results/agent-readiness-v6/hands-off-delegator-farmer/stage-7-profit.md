# Stage 7: profit (hands-off delegator, v6 re-run)

**Verdict:** Not verifiable. Audit control: seed 1 (recorded, not executed), `standard`, `standard`, 365 days / 1460 ticks; runtime not re-probed.

## Evidence matrix

| Gate | Symbol | Current source | Settlement / invariant | Evidence |
|---|---|---|---|---|
| Settled | `postLedgerEntry`, `accountBalanceCents` | `engine/ledger.ts` | pay, rework, urgency premiums, withheld wages once | source-verified |
| Effective | `scoreFarmRun` | `engine/scoring.ts` | dual-basis NAV | source-verified |
| Durable | `assertStateInvariants`, `assertDelegationState` | `engine/state/invariants.ts`, `invariants-extra.ts` | hierarchy/task invariants survive phase/year | source-verified |
| Counterfactual | persona lens | `CHANGELOG.md:16` (nine persona-mechanic lanes) | harness proxies, not game gates | committed-artifact |

## Trace

Pay, rework, urgency cover and withheld wages post through the ledger and dual-basis NAV; hierarchy/task invariants guard retries, phase changes and year boundaries, and a second delegation/review cycle is structurally reachable. A calibrated-versus-blind-trust comparison under one fixed seed was not executed, and D-01/D-02 mean the persona's guardrails are not fully enforced at runtime. Economic viability is **not verifiable**; the reference driver is whole-farm evidence only (**committed-artifact**).

Finding links: [D-01](../findings-and-fixes.md#d-01--delegated-task-review-outcomes-never-feed-rankability-verification-telemetry), [D-02](../findings-and-fixes.md#d-02--owner-unavailable-emergency-cover-is-caller-invoked-not-a-night-domain-pass).

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. **Partially functional** — still-open finding(s) D-01, D-02 map to this stage (see `findings-and-fixes.md`). Implementation context: New/relevant symbols: `src/farmbench/engine/delegation.ts#FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`, `src/farmbench/engine/workforce.ts#MAX_SPEND_AUTHORITY_CENTS`.
Changed files: `src/farmbench/engine/delegation.ts`, `src/farmbench/engine/workforce.ts`, `src/farmbench/engine/labor-system.ts`, `src/farmbench/engine/facade.ts`. Historical stage analysis above is retained; no runtime probe was run.
