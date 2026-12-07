# Stage 7 - Profit

Reconcile seed, grazing labor, feed value, manure/N, competition, termination timing, yield and NAV across repeated cycles and a year boundary.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | Pass | All four intercrop tools are registered. |
| Reachable | Pass | Opening diversified farm has fields and (for grazing) livestock domains; not runtime-probed. |
| Executed | Pass | Source paths exist for plant, graze, terminate and status. |
| Effective | Partial | Feed/manure/N move, but the graze mass is area-inflated and cover forage does not regrow. |
| Observable/recoverable | Partial | Alerts and status exist; some enabling-tool advice is wrong. |
| Settled/durable | Pass | Ledger and persisted field/herd state exist; year-aware age math exists. |
| Repeatable/economical | Not established | Repeat cycles are allowed, but the economics are dominated by a source-proven mint. |

## Reconciliation

- **Companion seed:** `acres * seedCostCentsPerAcre`, posted to seed/cash (`src/farmbench/engine/intercropping.ts:182-207`).
- **Grazing labor:** `consumedKgHa * 0.4` cents, not area- or hour-based (`345`).
- **Feed value:** `consumedKgHa * acresToHectares(acres) * 30` cents (`397-406`). This is the dominant term and is area-inflated (IC-60-1).
- **Manure/N:** herd manure is `manureKgHa * areaHa`; soil N is `manureKgHa * 0.02` per ha (`365-385`, `407-408`). The two are not on one unit basis.
- **Competition:** `intercropFactor` multiplies daily quality for ages 0..60 inclusive (`498-512`).
- **Termination:** fixed profile N plus 60% residue; sets forage to zero (`432-480`).
- **Yield/NAV:** competition reaches daily quality; feed value reaches NAV inventory; termination N reaches the soil pool. No runtime result exists to prove a season profit.

## Repeatability and year boundary

- Age math is year-aware: `(yearIndex difference * 365) + day difference` (`src/farmbench/engine/intercropping.ts:150-154`, `446-449`, `491-495`).
- After termination, `plantIntercrop` permits a new companion on the same field because the guard only rejects an unterminated seam (`176-181`). A 30-day cycle can therefore repeat the full N credit within one crop year (IC-60-5).
- Releases/records are per-field and bounded at eight grazing records; there is no Night regrowth to make a second graze meaningful after a full take (IC-60-2).

## Result

- **Technical support:** partial. The seam is real and the tools mutate state; regrowth and some recovery reads are incomplete.
- **Economic viability:** not established. The area-inflated feed credit makes any apparent profitability untrustworthy, and the fixed 30 cents/kg reserve value is a NAV credit for a few cents of labor.
- **Runtime:** not re-probed under seed 42, current ruleset, standard diversified farm, 365 days.
