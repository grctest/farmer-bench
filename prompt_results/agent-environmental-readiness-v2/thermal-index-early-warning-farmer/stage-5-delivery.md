# Stage 5 — Delivery (thermal early warning)

## Intent

`lat.md/information-programs.md` and `lat.md/tool-domains.md` intend advisory indices and danger flags to reach the agent through observation/tools with an enabling next step before losses.

## Verified implementation

- Indices reach the agent via `buildObservation` and `get_herd_status` (stages 1-4). `source-verified`.
- There are thermal **alerts with enabling tools** for hot-day intake: `observe-alerts.ts:1177-1184` and `:1207-1214` attach `enablingTool: 'manage_livestock action:shelter'` for poultry/feedlot forecast heat windows. `source-verified`.
- `salesAlertEnablingTool` maps `herd:` alerts to `get_herd_status` (`observe-alerts.ts:2342`). `source-verified`.

## Verdict

**Partial.** Two gaps:

- **F1 (MEDIUM):** the THI/wind-chill `heatDanger`/`coldDanger` booleans themselves remain bare in both projections (`observe-views.ts:2158-2169`, `foundation.ts:440-453`); no enabling tool names `shelter` / ventilation / heated trough on those rows. The enabling-tool alerts are for a different (intake) threshold. `source-verified`.
- **F4 (LOW):** no dedicated thermal advisory tool returns an index payload; delivery is observation-only. `input-schema-fallbacks.ts` carries advisory keys but no index tool exists. `source-verified`.

## Fix

Attach `enablingTool: 'manage_livestock action:shelter'` / `'manage_water_ops heat_trough'` to the danger rows; document observation-only delivery in `lat.md/information-programs.md` or add a read-only `get_thermal_status` in `registry/observability.ts`.
