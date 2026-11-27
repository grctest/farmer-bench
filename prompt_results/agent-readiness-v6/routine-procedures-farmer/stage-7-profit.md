# Stage 7 — Profit (not verifiable)

Source arithmetic establishes costs and bounds, but no authorized fixed-seed 365-day run was performed, so no profitability claim can be made for this persona.

## Gate matrix

| Gate | Status | Evidence class | Exact source |
|---|---|---|---|
| Exposed | Pass | source-verified | fee cells in `ROUTINE_PROCEDURES` (`routine-husbandry.ts:35`) |
| Reachable | Pass | source-verified | per-head integer charge `max(1, round(cost*max(1,head)))` |
| Executed | Pass | source-verified | balanced ledger posting |
| Effective | Partial | source-verified | welfare benefit is bounded (`procedurePoints` max ~3); sale multiplier is published but not settled |
| Observable | Pass | source-verified | `costCents` and `complication` returned |
| Settled | Pass | source-verified | cash from `accountBalanceCents(ledger,'cash')`; NAV scoring `scoreFarmRun` |
| Repeatable | Not verifiable | — | no run executed; committed reference seeds 1–3 are unprofitable (committed-artifact `README.md:3`) |

## Trace

Clean-record welfare uplift: at 20 clean records, `husbandryProcedureScore` saturates at 1, adding `round(0.5*6)=3` welfare points; complications subtract `0.12` each from the score and 5 health points each. Economic viability requires comparing clean vs under-skilled vs skipped vs complicated paths through welfare premium, sale access and cash. `procedureSaleMultiplier` would add up to +3% at a clean history but has no settlement caller, so the modeled benefit is capped by the welfare premium only.

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| Per-head cost makes large herds expensive | source-verified | `routine-husbandry.ts:236-240` |
| No sale-side realization of procedure quality | source-verified | `livestock-welfare.ts#procedureSaleMultiplier` sole import `observe.ts:48` |
| Reference seeds unprofitable | committed-artifact | `README.md:3`, `docs/reference/scripted-year-baseline.json` |

Finding: RP-01, RP-04. No **runtime-probed** claim.
