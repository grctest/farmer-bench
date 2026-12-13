# Stage 6 - Monetization, exit, and NAV

Setup: seed 1, `realism_v1`, detail `individual`, opening `standard`,
horizon 365 days. Runtime not re-probed.

## Evidence matrix

| Gate | Result | Path | Detail | Source symbol | Evidence |
| --- | --- | --- | --- | --- | --- |
| Revenue reconciliation | Pass | agritourism | gross posted to other income, labour to custom-work expense, cash netted | `diversified-enterprises.ts:573-632` | source-verified |
| Revenue reconciliation | Pass | energy | contracted revenue to other income; export share to the power meter, settled once by `sell_power_export` | `diversified-enterprises.ts:936-975`; `power-system.ts:634-730` | source-verified |
| Revenue reconciliation | Pass | biogas | flat revenue to other income, digestate to inventory, handling to expense | `diversified-enterprises.ts:1238-1301` | source-verified |
| Revenue reconciliation | Pass | ancillary | gross to custom_work credit, costs to expense debits, net to cash | `finance.ts:2942-3050` | source-verified |
| Structures in NAV | Pass | energy/digester structures are `structures[]` rows, condition-scaled, counted once in the structures bucket; decommission payable is a liability | `src/farmbench/engine/scoring.ts:805-840,1085-1120` | source-verified |
| Both NAV bases | Pass | holding basis and forced-liquidation basis both price structures and payables through shared pricers | `scoring.ts:1270-1276,1399-...`; `state/nav.ts:54-68` | source-verified |
| Decommission liability | Pass | booked at installation (`accounts_payable`), disclosed by `get_enterprise_status`, summed by `diversifiedDecommissionLiabilityCents` | `diversified-enterprises.ts:402-416,723-740` | source-verified |
| Retirement | Partial | `retireDiversifiedEnterprise` pays condition-scaled disposal proceeds, discharges each asset's booked decommission payable once up to the pooled `accounts_payable` balance, removes sites/structures/field seams, and refuses when cash+proceeds cannot cover the payable. If the pooled payable balance is below the assets' booked liability, the assets are still removed and the shortfall is reported as `unpaidDecommissionCents` without recovery (F18-01) | `diversified-enterprises.ts:1369-1510` | source-verified |
| Repeat retirement | Pass | second call returns `NOT_FOUND`; once keys prevent a second discharge | `diversified-enterprises.ts:1377-1379,1436-1464` | source-verified |
| Land-enterprise payments | Pass | `terminate_land_enterprise` posts the clawback once as program-account debit with cash credit only for what can be paid and accounts-payable for the rest, so cash plus receivable is not double-counted | `src/farmbench/engine/land-enterprises.ts:348-431` | source-verified |
| Obligations | Pass | decommission payable is inside `accounts_payable` and appears on the payable wall through the balance-sheet report | `engine/finance/obligations-night.ts:67-290` | source-verified |

## Notes

- Every revenue leg is balanced and once-keyed; the decommission payable is
  booked as a real liability, which is why retirement must discharge it.
- F18-01's original shape ("clears energySites while liabilities remain") is
  largely addressed in current source by the discharge loop; what remains is
  the pooled-balance shortfall case, which is reported but not recovered.
- Nothing was executed.
