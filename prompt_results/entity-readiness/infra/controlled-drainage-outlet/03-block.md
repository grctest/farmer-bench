# 3. Block

## Scope

`setDrainageBlocked` must fail cleanly until a tile system exists, then persist a single `outletBlocked` state that the physics and observation paths both read.

## Gate

**Pass (source-verified) with one Low observation gap (F-O2).** Runtime path not re-probed; audit configuration seed `scenario-farm-year`, ruleset `realism_v1`, scenario `farm-year-1y`, horizon 365 days.

## End-to-end trace

| Trace element | Current source | Evidence class |
|---|---|---|
| Public tool | `manage_water_ops action:block` and `action:unblock` (`src/farmbench/tools/registry/water-operations.ts:302-333`) | source-verified |
| Handler | `setDrainageBlocked(state, fieldId, action === 'block')`; on success returns `outletBlocked` plus the opposite `enablingTool` (`:306-330`) | source-verified |
| Prerequisite gate | Rejects `UNKNOWN_FIELD`; when `field.drainage === undefined` returns `NOT_FOUND` + `enablingTool: 'install_tile'` (`src/farmbench/engine/water-operations.ts:788-807`) | source-verified |
| Mutation | `setOutletBlocked(item.drainage, blocked)` persists one boolean on the field's drainage record (`water-operations.ts:811-818`, `src/farmbench/engine/tile-drainage.ts:254-258`) | source-verified |
| Other writers | `applyTileBlowout` and `repairTileBlowout` also clear/set `outletBlocked` (blowout clears it, repair clears it) — intentional, not a shadow action (`tile-drainage.ts:343-349`, `:735-746`) | source-verified |
| Night caller | Night `advanceDrainageNight` → `drainageNightEffects` recomputes `trafficabilityGain` from the blocked coefficient (`automation.ts:363`, `tile-drainage.ts:905-943`, `:450-460`) | source-verified |
| Physics | Blocked multiplies the coefficient by 0.25 (`effectiveDrainageCoefficientMmPerDay`, `tile-drainage.ts:273`) and adds 0.08 to storm blowout odds (`tileBlowoutProbability`, `:582`) | source-verified |
| Observation | `get_field_status` projects `outletBlocked` (`observe-views.ts:5675-5677`); `get_drainage_status` projects `outletBlocked` and `enablingTool` (`infrastructure.ts:1108`, `:1130-1139`) | source-verified |
| Observation gap | `manage_water_ops action:status` filters `outletControl !== undefined` and does not project `outletBlocked`, so a block-only outlet is absent from that readout (`registry/water-operations.ts:379-388`); no `waterOpsAlerts` entry fires for a blocked outlet | source-verified |
| Ledger effect | None — `costCents: 0` | source-verified |

## Evidence matrix

| Gate item | Required | Observed | Class |
|---|---|---|---|
| Fails cleanly before tile exists | `NOT_FOUND` + `install_tile` | `water-operations.ts:795-806` | source-verified |
| Persists one blocked state | Boolean `outletBlocked` on the matched field | `water-operations.ts:811-818` | source-verified |
| Unblock restores flow | `setOutletBlocked(..., false)` | `water-operations.ts:811-818`, `tile-drainage.ts:273` | source-verified |
| Disclosed in a readout | `get_field_status` + `get_drainage_status` | `observe-views.ts:5675`, `infrastructure.ts:1108` | source-verified |
| Next enabling tool named | Block result names `action:unblock`; `get_drainage_status` only names generic `manage_water_ops` | `registry/water-operations.ts:324-329`; `infrastructure.ts:1138` | source-verified |
| Water-ops status shows block | Not projected (F-O2) | `registry/water-operations.ts:379-388` | source-verified |

## Verdict for this stage

**Pass** on the core contract (clean refusal, one persisted state, live physics consumer). **Low defect:** a block is invisible in `manage_water_ops status` and in `waterOpsAlerts`, and the read-side `enablingTool` does not name `action:unblock`. See F-O2 in findings-and-fixes.md. Runtime not re-probed.
