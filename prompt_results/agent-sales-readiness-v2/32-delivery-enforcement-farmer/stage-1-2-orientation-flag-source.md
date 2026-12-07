# Stage 1-2 - Orientation and flag source

Does observation expose the enforcement setting, and where is `deliveryEnforcementEnabled` set/what is its default?

## Evidence matrix

| Item | Source symbol | Evidence class | Result |
|---|---|---|---|
| Flag function | `deliveryEnforcementEnabled` [[src/farmbench/engine/market-system.ts#deliveryEnforcementEnabled]] 253-284 | source-verified | State-derived, escalate-only |
| Default for standard | market-system.ts:262 `if (state.configId === 'standard') return true;` | source-verified | **Defaults ON** |
| Standard run config | scenario.ts:764 `configId: 'standard'` | source-verified | Applies to default run |
| Caller override | market-system.ts:261 `override === true` only; `false` ignored | source-verified | Escalate-only |
| Effective wrapper | `effectiveDeliveryEnforcement` logistics.ts:280-286 | source-verified | Delegates |
| Observation exposure | observe.ts logistics block 288-299 (queued/paused/pending counts + `enablingTool: 'schedule_delivery'`) | source-verified | **No enforcement field** |

## Trace

- `deliveryEnforcementEnabled` returns true for a standard run, true if an elevator exists, true for config ids containing "delivery", and true for several persisted markers. A caller can only escalate.
- The observation's logistics slice reports workload counts but not the enforcement setting and not whether a given buyer requires delivery.

## What is broken/missing

- The setting is not observable (D32-2, Medium): an agent cannot tell from observation whether delivery is required.
- The prompt's "defaults off" premise is stale: the default is ON (recorded, not a defect).
