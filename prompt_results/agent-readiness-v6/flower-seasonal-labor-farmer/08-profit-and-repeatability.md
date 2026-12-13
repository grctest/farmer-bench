# Stage 8 - Profit and repeatability

Persona: flower seasonal-labor farmer. Seed `--seed 1`, ruleset `standard`, default opening scenario, 365-day horizon. Source-verified only; runtime not re-probed.

## Evidence matrix

| Claim | Evidence class | Exact source symbol | Result |
| --- | --- | --- | --- |
| Labor, training, payroll, comp, PPE post to one ledger | source-verified | `src/farmbench/engine/ledger.ts#postLedgerEntry` | Balanced entries |
| Wage liability is carried | source-verified | `src/farmbench/engine/labor-system.ts#createLaborSystem` (`wagesPayableCents`) | NAV liability |
| NAV reads the ledger | source-verified | `src/farmbench/engine/state/nav.ts#detailedNavSync`; `src/farmbench/engine/scoring.ts#scoreFarmRun` | Holding + liquidation |
| Fatigue losses are priced | source-verified | `src/farmbench/engine/scheduler/capacity.ts#fatigueCapacityMultiplier` | Capacity floor 0.5 |
| Second seasonal cycle | source-verified | roster persists; hire market reseeds; duties repeat | Repeatable by design |
| Year boundary | source-verified | `src/farmbench/engine/state/invariants.ts#assertStateInvariants`; year stamps on payroll and duties | Durable |
| Profitability | not established | - | Requires a fixed-seed dispatcher run |

## Trace

- Public tool/action + schema: `get_nav_breakdown`, finance reports, `get_worker_performance`.
- Registration/availability: observe/finance/labor reads.
- Handler: projections. Engine mutation: none on read.
- Scheduler/Night: full Night pass.
- Persisted state/invariants: payroll deadlines, duty state, worker seam.
- Observation/alert: crew ramp/pay projection.
- Ledger/NAV: scored NAV.
- Repeatability: next season's hiring cycle.

## Gate verdict

Exposed: yes. Reachable: yes. Executed: yes. Effective: yes. Observable: yes. Settled: yes. Repeatable: yes by design. Economical: **not verified**.

Stage verdict: technically supported; profitability not claimed.
