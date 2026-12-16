# Stage 3 - Loss

Verdict: **Fully functional**.

Goal: a documented peril damages a real asset recorded in state.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Perils | catalog events (flood, fire, wind, hail, storm outage) rolled by `src/farmbench/engine/events.ts#rollEvents` and staged by `stageForTick` | source-verified |
| Asset damage | `src/farmbench/engine/infrastructure-assets.ts#applyStructureWeatherDamage` writes condition/resale; machinery fire damage and incinerated structure paths run from the event system; incidents open from events (`events.ts:1123`) | source-verified |
| Loss derivation | `resolveNonCropLoss` (`src/farmbench/engine/non-crop-insurance.ts:697`) and `deriveNonCropLossCents` (`:626`) derive loss from persisted asset state | source-verified |
| Claim guard | `claim_non_crop_loss` refuses with `NO_LOSS_RECORD` when the loss is not backed by a recorded incident or active event on the insured asset (tool description and handler, `insurance.ts:1442+`) | source-visible |
| Observation | incident notices and asset watch rows disclose damage | source-verified |

## Gate results

- Exposed/reachable/executed: pass - events are seeded and reachable; damage persists on the asset.
- Effective: pass - condition/resale are written by the engine, not the caller.
- Observable: pass - notices + status.
- Settled/durable: pass - damage persists in state and snapshots.
- Repeatable: pass - per-event once keys.

No findings at this stage.
