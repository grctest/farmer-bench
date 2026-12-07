# Gate 6 — Observable and actionable

Run identity: seed 1, standard, full observability, 365-day horizon. Runtime not re-probed.

| Alert / status | Content | Evidence |
|---|---|---|
| Field status stand age | `standAgeFactor`, `forageStage` | `observe-views.ts:1979`, `:1983`, `:1991` |
| Cut window | `forageCutWindow` with `enablingTool: manage_forage`, `operation: mow_forage` | `registry-work-order-forage.ts:312` |
| Moisture band advice | `moistureBandReason`, `cureAdvice` | `registry-work-order-forage.ts:279` |
| Combustion risk | `combustionRiskPct` on lots | `registry-work-order-forage.ts:309` |
| Intercrop/termination alerts | `intercropAlerts` | `intercropping.ts:515` |

The alerts disclose cause, ids, band and enabling tool. Prune/thin windows are a
block concept and not applicable to the annual alfalfa stand. **Verdict: pass (source-verified for the cited fields).**
