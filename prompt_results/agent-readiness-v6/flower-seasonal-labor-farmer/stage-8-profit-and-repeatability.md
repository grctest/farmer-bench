# Stage 8 — Profit and repeatability — flower seasonal-labor farmer

Verdict: **Not verifiable**. Evidence: **source-verified** for mechanics; economics **not verifiable**. Audit control: seed 1 (recorded, not executed), `standard`, `standard` scenario, 365 days / 1460 ticks.

## Evidence matrix

| Gate | Public action | Exact source symbol | Current behavior | Evidence |
|---|---|---|---|---|
| Settled | ledger / NAV | `engine/ledger.ts#postLedgerEntry`, `engine/scoring.ts#scoreFarmRun` | payroll/comp post to ledger; flower lots in generic inventory | source-verified |
| Durable | invariants | `engine/state/invariants-extra.ts#assertStandingDutiesState`, `engine/state/invariants.ts#assertStateInvariants` | standing-duty/generic guards, no runtime replay | source-verified |
| Repeatable | second season | `engine/labour-management.ts`, `engine/flower-contract.ts#flowerCutCycleForYear` | hire/cut cycle reusable across year boundary | source-verified |

## Trace

- Reconciliation intended: hire cost + onboarding + payroll + comp + PPE + fatigue losses + (missing) per-cut charge vs bunch revenue.
- A second hiring/cutting cycle and year boundary reuse the same functions.
- **Economic viability:** not computed — no fixed-seed run, no authorized probe; no profitability claim.

## Gaps

- SL-04 (High) per-cut charge; SL-05 (Medium) delivery commitment; SL-06 (High) cull outlet; AUD-02.

## Verdict rationale

Labor mechanics are live, but crew-dependent flower profitability and terminal durability are explicitly not verifiable here.
