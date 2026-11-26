# Stage 8 — Winter, cold and storm exposure

**Verdict:** Partially functional. Flood exposure and protection reach machines (including the header) through live callers; storm structure damage and overnight cold-soak skip headers because those helpers only cover `state.structures` or fuel-regime machines.

## Persona basis
Seed none executed (runtime not re-probed); `standard` (with `realism_v1` noted); opening `standard`; 365-day horizon. Evidence: source-verified.

## Full trace

| Trace element | Source symbol / location | Evidence class |
|---|---|---|
| Public tool + exact schema | `lay_up_machine` (`tools/registry/machinery-logistics.ts:708+`; schema `machineId`, `daysUntilFreeze`, `fuelLitres` in `input-schema-fallbacks.json`); `protect_flood_assets` (`tools/registry/infrastructure.ts:537-566`; schema `assetId`, `fieldId`) | source-verified |
| Registration / availability | `infrastructureToolEntries`, `machinery logistics` domain `operations`/`machinery`, phase `M/A/E`; registry unique | source-verified |
| Handler | `protect_flood_assets` splits comma list → `protectAssetsFromFlood` (`infrastructure.ts:546-564`); `lay_up_machine` sets `layUpRequested`, night pass sets `laidUp` | source-verified |
| Engine mutation | `protectAssetsFromFlood` marks machines `floodSafe` (`engine/infrastructure-assets.ts:432-460`); `applyFloodAssetExposure` damages unprotected machines' condition/resale (`:466-518`); `applyMachineLayUp` (`machinery-system.ts:990-1057`) posts lay-up cost; `applyMachineColdExposure` (`:1064-1136`) | source-verified |
| Scheduler / Night caller | `applyStructureWeatherDamage` called by events system (`engine/events.ts:608-615`); flood exposure only when active flood + overdue open incident (`events.ts:617-636`); lay-up/cold at night in machinery tick (`machinery-system.ts:303-309`) | source-verified |
| Persisted state + invariants | `laidUp`, `layUpYearIndex`, `layUpDay`, `floodSafe`, `coldExposureCount`, `lastColdExposure*`; condition/resale recomputed (`:1107-1117`, `infrastructure-assets.ts:482-492`); notice ids deduped with `uniqueNoticeId` | source-verified |
| Observation / alert | `infrastructure.machines` view (`laidUp`, `coldStartRiskPct`, `freezing`, `mudWorkHours`) (`engine/observe.ts:1433-1441`); laid-up and cold-start alerts (`observe-alerts.ts:921-939`); flood-protected counts (`observe.ts:1498-1501`) | source-verified |
| Ledger / NAV settlement | lay-up posts repairs/cash (`machinery-system.ts:1012-1029`); condition write-down lowers NAV machinery bucket (`scoring.ts:461-462`) | source-verified |

## Evidence matrix

| Claim | Symbol / line | Class | Gate | Result |
|---|---|---|---|---|
| `applyStructureWeatherDamage` reaches stored implements | helper iterates only `state.structures` (`infrastructure-assets.ts:371-403`); live caller `events.ts:610-615`; no machine loop | source-verified | Effective | **FAIL (F-08a)** — storm damage does not touch headers. |
| `protectAssetsFromFlood` reaches machines | machine loop sets `floodSafe` (`infrastructure-assets.ts:443-448`); live tool `infrastructure.ts:556` | source-verified | Executed / Effective | PASS |
| Uncovered winter lay-down produces condition loss | `applyMachineColdExposure` skips machines with `fuelTankL===undefined` (`machinery-system.ts:1087`); header has `fuel_capacity_l:null` (`equipment.json:689`), so no `fuelTankL` from scenario (`scenario.ts:365-371`) | source-verified | Effective | **FAIL (F-08b)** — header takes no cold loss whether laid up or not. |
| Flood damages an unprotected header | `applyFloodAssetExposure` machine loop damages condition (`infrastructure-assets.ts:479-493`); caller gated on active flood + overdue flood incident (`events.ts:617-636`) | source-verified | Effective | PASS (conditional on incident state) |
| Covered, maintained header emerges serviceable next season | no cold/storm loss for header; flood protected via `protect_flood_assets`; serviceable condition persists across year | source-verified | Repeatable | PARTIAL |
| Storm observable with recoverable path | `STRUCTURE_STORM_DAMAGE` notice only for structures (`infrastructure-assets.ts:411-423`); flood notices for assets (`:520-...`); `protect_flood_assets`/`repair_machine` are enabling paths | source-verified | Observable | PARTIAL (F-08a) |

## Gate summary
Exposed PASS · Reachable PASS · Executed PASS · Effective PARTIAL (F-08a/F-08b) · Observable PARTIAL · Settled PASS · Repeatable PARTIAL.

## Findings
F-08a (Medium), F-08b (Medium). See `findings-and-fixes.md`.
