# Stage 1: Orientation — labour-compliance farmer

Evidence: **source-verified** from current `src/` reads on 2026-11-27; prior audits are historical leads only. No operator-authorized fixed-seed dispatcher probe, `bun test`, check chain or model provider was run — runtime behavior is **not re-probed**. Design horizon: 365 days / four phases; no seed, ruleset or opening scenario is claimed as run evidence.

## Verdict
Technical support: **Fully functional** — status, safety, obligations and observation disclose deadlines, PPE, hazard factor and payroll state.

## Evidence matrix
| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Public tools | `complianceToolEntries` `tools/registry/compliance.ts:446`; `laborPayrollToolEntries` `labor-payroll.ts:15`; spreads `tools/registry.ts:170,183` | source-verified | pass |
| Status payload | `get_labour_compliance_status` `compliance.ts:869-889` returns requirements, filings, ppe, allocation, hazard factor, liability previews | source-verified | pass |
| Safety/obligation reads | `get_safety_status`, `get_upcoming_obligations`, `get_observation` | source-verified | pass |
| Alert enabling tools | `observe-alerts.ts:676-691,701` names `file_labour_compliance`/`pay_payroll` | source-verified | pass |

## Complete trace
- **Tools**: `file_labour_compliance`/`buy_ppe` domain `compliance` phase M/A/E; `pay_payroll` domain `labor` phase M/A/E; status `*`.
- **State**: `extendedSystems.labourCompliance.{filings,obligations,ppe}`, `labour.wagesPayableCents`.
