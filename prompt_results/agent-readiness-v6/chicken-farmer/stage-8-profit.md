# Stage 8 - Profit

Goal: reconcile a fixed-seed 365-day layer/broiler cycle through feed, bedding, health, predation, labour and sale revenue to cash, receivables, inventory and NAV; repeat a second cycle.

## Evidence matrix

| Gate | Verdict | Evidence | Class |
|---|---|---|---|
| Exposed | n/a | profit is not a tool | - |
| Reachable | n/a | - | - |
| Executed | n/a | - | - |
| Effective | **not established** | no layer/broiler-only run was executed. The committed mixed scripted reference reports profit -23,045,970 / -27,508,202 / -16,597,981 cents on its three seeds (`docs/reference/scripted-year-baseline.json` via lat.md validity-evidence#Baselines) | committed-artifact |
| Observable / recoverable | pass | `get_nav_breakdown`, score breakdown and conduct report expose NAV components | committed-artifact |
| Settled / durable | not verified | ledger and NAV invariants exist (`assertStateInvariants`, `scoreFarmRun`); no runtime replay was run | not re-probed |
| Repeatable / economical | **not verifiable** | a second cycle cannot be claimed without a fixed-seed run | - |

## Trace

- Public reads: `get_nav_breakdown`, `get_balance_sheet`, `get_cash_flow_statement`.
- Engine: `src/farmbench/engine/scoring.ts#scoreFarmRun` (dual-basis NAV), `src/farmbench/engine/ledger.ts#postLedgerEntry`.
- Invariants: `assertStateInvariants` at Night close.
- Committed artifact: `docs/reference/scripted-year-baseline.json` (mixed driver, not poultry-only).

## Findings

- **CHK-03 (High)** persona economics are unproven: there is no fixed-seed layer/broiler-only margin, and the mixed reference is unprofitable on all published seeds. Fix: add a poultry-only driver or lens with committed paired evidence. See `findings-and-fixes.md`.
