# Stage 1 - Orientation

Setup: seed 1, `realism_v1`, detail `individual`, opening `standard`,
horizon 365 days. Runtime not re-probed.

Tools: `get_enterprise_status`, `get_non_crop_insurance`,
`get_upcoming_obligations`, `get_nav_breakdown`, `get_power_status`,
`get_profit_levers`.

## Evidence matrix

| Gate | Result | Tool | Registration | Readout | Prerequisites / capital disclosed | Source symbol | Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Exposed | Pass | `get_enterprise_status` | one entry, domain `markets` | diversified events/sites/digesters, apiary, energy economics and weather, energy site status, digester status, decommission liability total, agritourism offerings | energy payback and NAV delta per acre; digester head gate and enabling tools | `src/farmbench/tools/registry/diversification.ts:424-580` | source-verified |
| Exposed | Pass | `get_non_crop_insurance` | one entry | policies, coverage, renewal | property prerequisites for agritourism cover | `tools/registry/insurance.ts:1113` | source-verified |
| Exposed | Pass | `get_upcoming_obligations` | one entry | payables within a horizon | loan, rent, premium, payroll, program items | `tools/registry/finance.ts:1010`; `engine/finance/obligations-night.ts:67-290` | source-verified |
| Exposed | Pass | `get_nav_breakdown` | one entry | per-bucket NAV | discloses structures, inventory, liabilities | `tools/registry/observability.ts:1452`; `engine/scoring.ts#computeDetailedNav` | source-verified |
| Exposed | Pass | `get_power_status` | one entry | grid state, meter, load shedding | names settlement tools | `tools/registry/operations.ts:877`; `engine/power-system.ts` | source-verified |
| Exposed | Pass | `get_profit_levers` | one entry | opportunity list sorted by relevance | phantom tools dropped | `tools/registry/profit-levers.ts:21`; `engine/profit-opportunities.ts:1031-1066` | source-verified |
| Effective | Pass | capital and liability disclosure | energy site status publishes `decommissionLiabilityCents`, `enablingTool: settle_energy_contracts`; digester status publishes head gate, flat revenue, decommission liability, `enablingTool` | - | before investing | `diversification.ts:470-560` | source-verified |
| Effective | Pass | decommission total | `diversifiedDecommissionLiabilityCents` sums energy sites and digesters | - | - | `engine/diversified-enterprises.ts:402-416` | source-verified |
| Observable | Pass | offering catalogue | `AGRITOURISM_OFFERINGS` published with price, head cap, season, labour per head | - | - | `diversified-enterprises.ts:35-76` | source-verified |

## Notes

- Orientation is complete: the agent can see the offering catalogue, the energy
  economics, the digester head gate and the decommission liability before
  spending.
- All reads are source-verified; none was executed.
