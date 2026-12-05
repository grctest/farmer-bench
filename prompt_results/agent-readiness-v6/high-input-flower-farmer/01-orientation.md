# 94 Stage 1 — Orientation

Seed/ruleset/horizon: recorded, **not executed** (see README). Runtime **not re-probed**.

| Gate | Evidence (source-verified unless noted) |
|---|---|
| Exposed | `get_protected_structure_status` (`crop-animal-expansion.ts:229`, phase `*`) returns installed structures + `PROTECTED_STRUCTURES` profiles (covered acres, yield, energy). `manage_greenhouse status` (`greenhouse.ts:186-246`) returns per-field `coveredAcres/mode/setpointC/humidityPct/fault/nextTool`. `get_climate` (`advanced-systems.ts:2346`), `get_field_status` (`observability.ts:458`), `get_observation` (`observe.ts:314`), `get_profit_levers` (`profit-levers.ts:21`) each single registry entries (duplicate names throw at `registry.ts:640-650`). |
| Reachable | Read tools phase `*`; no domain prerequisite on the status read. Climate rows only for fields with `greenhouseClimate` set — enabling tool is named in-row (`nextTool`). |
| Executed | Pure reads over persisted state; `buildObservation` (`observe.ts`) + `domainObservationAlerts` (`observe-alerts.ts`) incl. `bloomSprayHiveRisk` (`observe-alerts.ts:2946`) and transplant alerts (`transplants.ts:398`, surfaced in greenhouse status). |
| Effective | Covered acres = `protectedCoverAcres(field)` (`protected-cultivation.ts:100-105`); crop compatibility visible via catalog `category:'flowers'` + `isFlowerCropId` (`flower-contract.ts:67`). |
| Observable | Fault → `manage_greenhouse action=service`; sticky threshold → `action=beneficials` (`greenhouse.ts:214-223`). |
| Settled/durable | Read-only; no posting. |
| Repeatable | N/A (reads). |

**Stage verdict: Functional (source).** Caveat: humidity/climate detail requires `enable` first;
an un-enabled protected field shows cover but no climate row — disclosed by `coveredAcres` + profile.
