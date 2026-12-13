# Stage 3 - Prevention and obligations

Setup: seed 1, `realism_v1`, detail `individual`, opening `standard`,
horizon 365 days. Runtime not re-probed.

Tools: `get_upkeep`, `complete_upkeep`, `defer_upkeep`, `pay_payroll`,
`file_tax_return`, `file_labour_compliance`, `buy_ppe`, lender and security
tools.

## Evidence matrix

| Gate | Result | Tool | Handler / engine | Effect on risk or penalty | Source symbol | Evidence |
| --- | --- | --- | --- | --- | --- | --- |
| Exposed | Pass | `get_upkeep` | upkeep readout | lists due/deferred/done items and debt | `tools/registry/finance.ts:874`; `engine/upkeep.ts` | source-verified |
| Exposed | Pass | `complete_upkeep` | pays an upkeep item | clears debt points and restores reserve | `finance.ts:918` | source-verified |
| Exposed | Pass | `defer_upkeep` | defers an item or books a fresh deferred one | `deferredDebtPoints` accrues weekly; inspection risk rises | `finance.ts:753-860`; `engine/upkeep.ts:215-240` | source-verified |
| Effective | Pass | deferral consequences | deferring is not just a record: debt points and the inspection-risk table are consumed by the Night upkeep path | - | `upkeep.ts:180-240`; `finance/obligations-night.ts#upkeepReserveNight` (605-...) | source-verified |
| Exposed | Pass | `pay_payroll` | settles `wagesPayableCents`, clears the payroll deadline | overdue penalties stop | `tools/registry/labor-payroll.ts:19` | source-verified |
| Exposed | Pass | `file_tax_return` | tax filing | penalties/interest by lateness | `tools/registry/finance-tax.ts:158` | source-verified |
| Exposed | Pass | `file_labour_compliance` | labour filing with a validated filing id | compliance penalty via the Night sweeper | `tools/registry/compliance.ts:924-948`; `engine/compliance.ts#sweepComplianceFilings` | source-verified |
| Exposed | Pass | `buy_ppe` | purchases PPE for worker safety | affects safety compliance state | `compliance.ts:955` | source-verified |
| Effective | Pass | compliance sweep | filed-but-late reports auto-post their penalty plus reputation hit; never-filed fixed-deadline duties are marked once after the due day so the penalty is not repeated; force majeure extends and waives | - | `engine/compliance.ts:300-360` | source-verified |
| Effective | Pass | preventive spending | upkeep debt, deferred maintenance and inspection risk are the realized consequences; buying PPE is a cost, not a premium | - | `upkeep.ts`, `compliance.ts` | source-verified |
| Recoverable | Pass | penalties | insufficient funds returns `INSUFFICIENT_FUNDS` with `borrow_operating_line` rather than a partial post | - | `compliance.ts:640-660` | source-verified |

## Notes

- Prevention has teeth: deferral accrues debt and inspection risk, and the
  compliance sweeper posts real penalties for late filings.
- The sales-closing filing (INS-01) is one of these obligations; filing it
  late still voids insurance even if the penalty is zero.
