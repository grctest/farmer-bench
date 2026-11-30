# Stage 7: profit (seasonal-hiring, v6 re-run)

**Verdict:** Not verifiable. Audit control: seed 1 (recorded, not executed), `standard`, `standard`, 365 days / 1460 ticks; runtime not re-probed.

## Evidence matrix

| Gate | Symbol | Current source | Settlement / invariant | Evidence |
|---|---|---|---|---|
| Settled | `postLedgerEntry`, `accountBalanceCents` | `engine/ledger.ts` | wages, premiums, claims, penalties post once | source-verified |
| Effective | `scoreFarmRun` | `engine/scoring.ts` | dual-basis NAV includes labour effects | source-verified |
| Durable | `assertStateInvariants`, `assertFoundationSeams` | `engine/state/invariants.ts`, `invariants-foundation.ts` | survive retry/phase/year | source-verified |
| Effective | `capacityResourcesForState` | `engine/scheduler/capacity.ts` | thin vs timely crews change schedulable capacity | source-verified |

## Trace

Hiring surge, payroll fines, comp claims, emergency losses and onboarding ramp effects reach cash and dual-basis NAV through the live ledger/scoring paths; invariants guard retries, phase changes and year boundaries, and a second peak/hire cycle is structurally reachable. Yet a thin-versus-timely crew comparison under one fixed seed was not executed, and caller-authored reliability (H-02) plus a caller-only emergency resolver (H-01) mean the persona's market-timing edge is not fully enforced. Economic viability is **not verifiable**; the published reference driver's unprofitability (`README.md:3`) is whole-farm evidence, not a persona A/B.

Finding links: [H-01](../findings-and-fixes.md#h-01--resolvenightemergency-has-no-night-caller-it-is-a-caller-invoked-public-tool-path), [H-02](../findings-and-fixes.md#h-02--reliability-and-no-show-odds-are-caller-authored-without-a-market-ceiling).

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. **Partially functional** — still-open finding(s) H-02 map to this stage (see `findings-and-fixes.md`). Implementation context: New/relevant symbols: `src/farmbench/engine/workforce.ts#MAX_SPEND_AUTHORITY_CENTS`, `src/farmbench/engine/delegation.ts#FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`.
Changed files: `src/farmbench/engine/labor-system.ts`, `src/farmbench/engine/workforce.ts`, `src/farmbench/engine/delegation.ts`, `src/farmbench/engine/labour-compliance.ts`. Historical stage analysis above is retained; no runtime probe was run.
