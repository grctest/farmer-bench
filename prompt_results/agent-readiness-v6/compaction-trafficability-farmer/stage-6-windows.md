# Stage 6 - Windows

Goal: `manage_work_windows action=read|enable` (`M/A/E`) and `get_field_microclimate` (`*`); trace `workWindowForDay`, `advanceWorkWindowNight` and `assessWorkWindow` into smoke/lightning/trafficability statuses for spray, harvest and outdoor work, including default-enabled caching and next-day recovery.

## Fixed setup

Seed `1`, `realism_v1`, canonical opening, 365 days. No probe run: runtime not re-probed.

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Tool entry | `src/farmbench/tools/registry/work-windows.ts#workWindowToolEntries` order 108.0, `M/A/E`, actions `enable`/`read` (`:22-50`) | source-verified |
| Enable | `enableWorkWindows(state, seed)` seeds the optional seam | source-verified |
| Day flags | `src/farmbench/engine/work-windows.ts#workWindowForDay` draws on the isolated `weather.ops` stream: smoke index 0-100, lightning base probability 0.06 doubled in summer days 120-260, 2-hour restart delay | source-verified |
| Night cache | `#advanceWorkWindowNight` caches the *upcoming* day (day+1 with year rollover), called from `src/farmbench/engine/labor-system.ts:553` on both owner-only and crew paths | source-verified |
| Assessment | `#assessWorkWindow` combines smoke, lightning and trafficability into spray/harvest/outdoor statuses with canonical codes `LIGHTNING_WINDOW`, `SMOKE_RESTRICTED`, `TRAFFICABILITY`, `OK` | source-verified |
| Gate | `#workWindowGate` / `#workWindowGateForOrder` refuse work with an actionable reason and enabling tool | source-verified |
| Microclimate read | `get_field_microclimate` (`src/farmbench/tools/registry/observability.ts:2380`) exposes the per-field profile | source-verified |
| Alerts | `#workWindowAlerts` feeds observation with `manage_work_windows` enabling | source-verified |
| Next-day recovery | cached flags are per-day; a closed window reopens when the next day's draw is clear | source-verified |

## Trace

`enable` -> seam. Night -> `advanceWorkWindowNight` -> cached upcoming day. `read`/order creation -> `assessWorkWindow`/`workWindowGate` -> statuses and refusals -> alerts. Work windows are default-enabled in new runs (`choreReserveEnabled`-style run config) and neutral when absent.

## Verdict

Functional (source-verified).
