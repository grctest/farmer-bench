# Findings and fixes - diversified/ancillary-income farmer

Source-only audit; no runtime probe.

## No new findings reproduced

The seven-stage loop re-checked against current source passes its gates. F18-01 is resolved: `retireDiversifiedEnterprise` (`src/farmbench/engine/diversified-enterprises.ts:1350`) discharges each asset's decommission liability with proceeds and a cash gate before clearing the site.

Re-verified non-findings:

- `sell_power_export` (`src/farmbench/tools/registry/diversification.ts:301`) and `settle_power_export` (`:313`) share one handler (`settlePowerExportTool`, `:98`) and one engine once key (`src/farmbench/engine/power-system.ts:623`), so the alias cannot double-settle; caller price and quantity are ignored.
- Biogas and energy-contract settlement are manual tool actions with no Night caller (`diversification.ts:280,357`); once keys make repeats no-ops.
- Land-enterprise payments are counted once in NAV (`landEnterpriseNavBucket`) because they already settled in cash.

Residual risk for a runtime probe: a manual annual settlement that the agent forgets inside the `ENERGY_SETTLEMENT_DAYS` horizon loses the year's revenue - a policy question, not a proved defect.
