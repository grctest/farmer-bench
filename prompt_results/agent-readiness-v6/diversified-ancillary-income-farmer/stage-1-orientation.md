# Stage 1 - Orientation

Verdict: **Fully functional**.

Goal: published offerings, current sites/digesters, policy prerequisites, capital needs and decommission liabilities are visible before investing.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Enterprise status | `get_enterprise_status` (`src/farmbench/tools/registry/diversification.ts:424`) publishes herd gate, flat-revenue flag, structure condition, settlement due day and digestate lots | source-verified |
| Non-crop policy | `get_non_crop_insurance` (`src/farmbench/tools/registry/insurance.ts:1109`), `policyActive` (`src/farmbench/engine/non-crop-insurance.ts:164`) |
| Obligations | `get_upcoming_obligations` -> `upcomingObligationItems` | source-verified |
| NAV | `get_nav_breakdown` -> `computeDetailedNav` with bucket labels (`NAV_BUCKET_BASES`) | source-verified |
| Power | `get_power_status` (`operations` registry) over `powerAvailable`/generator reserve | source-verified |
| Levers | `get_profit_levers` (`profit-levers.ts`) |
| Offerings | `AGRITOURISM_OFFERINGS` (`src/farmbench/engine/diversified-enterprises.ts:32`) | source-verified |
| Decommission | `diversifiedDecommissionLiabilityCents` (`:401`) and `diversifiedDisposalProceedsCents` (`:424`) | source-verified |

Read-only stage; no settlement gates.

No findings at this stage.
