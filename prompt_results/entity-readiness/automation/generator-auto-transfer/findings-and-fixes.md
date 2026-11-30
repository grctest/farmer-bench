# Findings and fixes — generator auto-transfer (`generator_auto_transfer`) (renewed analysis, 2026-11-30 current-source trace)

Every claim below is **source-verified** by direct reads of current `src/`; no runtime provider, dispatcher probe or full test suite was run. Severity per prompt §6; each remaining finding has an exact file/symbol fix and positive/negative regression scenarios.

## No findings remain in current source

Every previously reported finding is now fixed in current source. Evidence chain: `power-system.ts#GENERATOR_REGISTRATION_KW = 20` and `#GENERATOR_REGISTRATION_FUEL_L = 100` are consumed by `tools/registry/infrastructure.ts:176-177`; grid-outage settlement refuses with `GRID_DOWN` while the meter stays live. No runtime probe was performed, so no `runtime-probed` claim is made; economic viability is **not verifiable** from source alone.

## Resolved since the prior audit

- **G-F1 (Medium, transfer-switch condition never decays) — RESOLVED:** `automation.ts:150-162` computes `didWork` true for `AUTOMATION_GENERATOR_READY` when `carriedOutage` (grid down) and calls `useAutomationAsset` at `:164`; service alerts are live via `automationAssetConditionAlerts`.
- **A-F1/A-F3 — RESOLVED:** `generatedKwh` schema published at `operations.ts:1067`; `sellAutomationAsset` live at `operations.ts:932`.
- **A-F2 (worn-out alert enabling tool) — RESOLVED:** Alerts name `service_automation`; `lowGeneratorReserveAlert` has live callers in `get_power_status` and `observe-views.ts`.

## Verified as current (not findings)

`power-system.ts#GENERATOR_REGISTRATION_KW = 20` and `#GENERATOR_REGISTRATION_FUEL_L = 100` are consumed by `tools/registry/infrastructure.ts:176-177`; grid-outage settlement refuses with `GRID_DOWN` while the meter stays live.
