# Stage 7 - Profit and repeatability

Config: seed 1 (no run executed), `realism_v1`, `standard` opening, 365 days / 1,460 ticks.

## Gates

| Gate | Result | Basis |
|---|---|---|
| Exposed/Reachable/Executed | Pass (source) | Covered by stages 1-6. |
| Effective | Partial | Storage loss, frost loss and clamp multipliers change value; clamp protection can be obtained free (`F24-01`). |
| Observable/recoverable | Pass | Terminal reads and NAV breakdown exist. |
| Settled/durable | Pass (source) | `computeNav` folds inventory and structures into both bases. |
| Repeatable/economical | **Not established** | No run executed; no seed or reference evidence is persona proof. |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Scoring includes inventory and structures | `src/farmbench/engine/scoring.ts#computeNav`, `#scoreFarmRun` | SV |
| Forced-liquidation haircuts apply to inventory/structures | `src/farmbench/engine/scoring.ts#FORCED_LIQUIDATION_HAIRCUTS` | SV |
| State invariants run at Night close | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | SV |
| Committed reference year is unprofitable on all published seeds | `docs/reference/scripted-year-baseline.json` via `lat.md/validity-evidence.md#Baselines` | CA |
| One seed cannot establish persona profitability | `lat.md/README.md` audit contract | SV |

## Trace

- Tool/schema: terminal `get_nav_breakdown`, `get_financial_report`.
- Engine mutation: none beyond stages above.
- Night caller: finance/agronomy Night passes.
- Persisted state: full `FarmState`; snapshots hashed.
- Observation/alert: NAV basis labels (holding/forced).
- Ledger/NAV settlement: both bases returned; bankruptcy forces forced basis.
- Rejection/recovery: n/a.

## Assessment

Technical support for a root-crop year is substantially present. Economic viability is **unproven** for this persona: no fixed-seed run was executed, storage losses and protection economics were not measured, and the committed reference year is a grain/layer script, not a root-crop plan. A second lot/cycle is supported in principle by capacity checks, but was not exercised.
