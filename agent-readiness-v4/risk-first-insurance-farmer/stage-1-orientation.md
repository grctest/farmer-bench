# Stage 1 — Orientation

**Current state: works, with discovery debt (RF-18, RF-9).**

`get_insurance_status`, `get_upcoming_obligations`, `project_cash_flow`, `get_climate`, `manage_work_windows`, `manage_markets` and `get_profit_levers` are public reads. `get_profit_levers` exposes a `risk` lever family (`risk_crop_policy`, `risk_noncrop_policy`, `risk_loss_claim`, `risk_disaster_aid`) and the Dec-10 cutoff is a named `Observation.deadline` (`src/farmbench/engine/observe.ts:946-968`). Reflection allows `get_*` reads without consuming the exit budget (`src/farmbench/runner/dispatcher.ts:482-496`).

**Gaps.** `apply_grant` prerequisites are now stated in its description (`src/farmbench/tools/registry/programs.ts:220`) but the rejection still carries no `enablingTool` hint (RF-9). Generated fallback schemas still omit `itemId`/`filedAcres` (RF-18), so a schema-driven provider may not be able to call `complete_upkeep`/`file_acreage_report` even though the handlers work. Source-verified, runtime not re-probed.
