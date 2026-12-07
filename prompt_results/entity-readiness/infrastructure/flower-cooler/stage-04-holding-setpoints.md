# Stage 4 - Holding temperature and relative humidity

**Verdict: Partially functional.** Setpoints are persisted and stamp onto the lot,
but the agent cannot set, change or correct them, so no warm-hold state exists.

## Evidence matrix

| Item | Evidence |
| --- | --- |
| Persisted setpoints | `holdingTempC` / `holdingRhPct` on `StructureState` - `storage-state.ts:35-36` (source-verified) |
| Written at build | Fixed to 3.5 C / 92.5% - `infrastructure-assets.ts:614-615` (source-verified) |
| Read by hold action | `holdFlowers` copies cooler setpoints, caller setpoint keys ignored - `storage.ts:1337-1346` (source-verified) |
| Read by harvest | Stamped onto harvested lot - `crop-completion.ts:1479-1486` (source-verified) |
| Invariant bounds | Storage-quality temp/RH range validated - `state/invariants-sensing-marketing-water.ts:199-206` (source-verified) |
| **No setpoint action** | No tool/handler writes `structure.holdingTempC` after build (grep: writes only at `infrastructure-assets.ts:614-615` and `scenario.ts:182-183`) (source-verified) |
| Grain moisture not reused | Flower decay uses temperature/RH and vase life, not 13-15% grain moisture - `flower-quality.ts:160-208`; `crop-quality.ts:1227-1321` (source-verified) |

## Trace

The agent can *see* setpoints (`observe.ts:1326-1327`, `observability.ts:280-316`) but
there is no public action to change them. Since holds always use the optimal fixed
setpoints, the temperature/RH branch of `advanceFlowerQuality` is effectively
constant for a serviceable cooler; a "warmer-than-target hold" cannot be created or
corrected. See F-C4.
