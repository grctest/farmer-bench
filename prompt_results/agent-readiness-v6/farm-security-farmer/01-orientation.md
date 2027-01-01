# 01 — Orientation

Goal: before a theft night, can the agent see installed controls, open alarms, patrol recency, deterrence, power needs, coverage gaps, and the next enabling tool from the public tool surface?

**Post-remediation status (2026-12-31): Functional.** `get_security_status` now declares and accepts `siteId`/`site_id` (FS-5), so per-site controls, patrol recency and economics are reachable; payback readouts are published.

**Original stage verdict (pre-remediation, 2026-12-29): Partially functional** (source-verified).

## Surfaces traced

| Public tool | Order / phase | Registration | Handler | What it exposes |
|---|---|---|---|---|
| `get_security_status` | 96.5, phase `*`, `readOnly: true` | `farmSecurityToolEntries` → `TOOL_REGISTRY` (`registry.ts:184`) | `securityStatusView(state, siteId?)` (`farm-security.ts:566`) | `controls[]` (with `coverage`, `powerRequired`, `powered`, `persistenceDays`, `daysRemaining`, `conditionPct`), `alarms[]`, `openAlarms`, `theftDeterrenceFactor`, `theftDeterrenceFactors` breakdown, `theftExposureFactor`, `failedPerimeterAssetIds`, `powered`, `patrolDaysRemaining`, `securityCameras[]` |
| `get_observation` | order 0, phase `*` | `observeToolEntries` | `buildObservation` (`observe.ts:…`) → `projectEnvironmental` / `observe-views.ts:4148-4158` | `perimeter` (`theftExposureFactor`, `theftDeterrenceFactor`, gate/fence uplift, failed ids), `securityStatus` (same typed view), plus `securityAlerts(state)` merged into `alerts` (`observe-views.ts:7615`) and the `securityControls` picker (`observe.ts:548`) |
| `get_automation_status` | order 78, phase `*` | `operations.ts:940` | inline handler | `assets[]` (camera condition/wornOut/serviceDue), `totalLoadKw`, `backupCapacityKw`, `security.camerasPowered`, `security.theftDeterrenceFactor`, `security.cameraEffect` (`automation-effects.ts`), note that camera Night effect is notice-only |
| `get_power_status` | order 80, phase `*` | `operations.ts:1045` | inline handler | grid up, generator capacity/fuel, `powerAvailable` (the exact predicate that gates powered controls and cameras) |

## Availability

- All four orientation tools are phase `*` and have no `available` predicate or `prerequisite`; `availableToolsForState` admits them in every phase (`registry.ts:1092`). They are not placeholders, so `providerVisibleTools`/`exportToolSchemas` include them.
- No hidden state is required to read them.

## Observability of the required facts

| Fact the prompt asks for | Exposed? | Where | Evidence |
|---|---|---|---|
| Installed controls | yes | `securityStatusView.controls`, observation `securityStatus` | source-verified |
| Open alarms | yes | `alarms` + `openAlarms`, and one `severity: 'high'` alert each via `securityAlerts` | source-verified |
| Patrol recency | partial | `patrolDaysRemaining` computed from farm-wide `lastPatrolYearIndex/lastPatrolDay` when no site passed; per-site recency unreachable from the tool (FS-5) | source-verified |
| Deterrence factor + terms | yes | `theftDeterrenceFactor` and `theftDeterrenceFactors` (`cameraShare`, `controlShare`, `patrolShare`, `exposureShare`, `rawFactor`, `factor`, `floorApplied`) | source-verified |
| Power needs | yes | per-control `powerRequired`/`powered`, global `powered`, and `powerAvailable` via `get_power_status` | source-verified |
| Coverage gaps | partial | availability advertises each control's `coverage` and `failedPerimeterAssetIds`/failed-asset alert; there is no projection of "which sites have no control" or a suggested next control | source-verified |
| Next enabling tool | partial | failed perimeter asset alert names `repair_infrastructure_asset`; open alarm alert names `investigate_security_alarm`. Missing deterrence has no enabling hint. | source-verified |

## Evidence matrix

| Gate | Result | Detail |
|---|---|---|
| Exposed | pass | one registry entry per tool, no placeholder/shadow; `get_security_status` in `exportToolSchemas` |
| Reachable | pass | phase `*`, no prerequisite/availability predicate |
| Executed | pass (read-only) | dispatcher routes to `securityStatusView`; no mutation |
| Effective | partial | values derive from persisted state; but no per-site filter from the tool (FS-5) and no coverage-gap analysis |
| Observable/recoverable | partial | alerts and next enabling tools present for alarms and failed assets; not for deterrence gaps |
| Settled/durable | n/a | read-only |
| Repeatable | pass (read-only) | same read is repeatable |

## Notes / defects

- **FS-5 (Medium):** the provider-facing `get_security_status` schema declares no `siteId`/`site_id` (only `zone_id`). The handler reads `siteId` and `securityStatusView` supports site narrowing, so a provider that passes `siteId` is rejected with `VALIDATION_ERROR` (`additionalProperties`). Coverage gaps and per-site patrol recency are therefore unreachable from the tool.
- Observation `securityStatus` calls `securityStatusView(state)` with no site, so the panel is always farm-wide (consistent with the event being farm-wide, but inconsistent with patrol being ``siteId``-addressed).

Evidence class: **source-verified** for all rows.
