# Stage 8 - The cooler as an enabling tool

**Verdict: Partially functional.** Sale/harvest require *a* cooler to exist, but
nothing requires the sold bunches to have been cooled, so warm/unstored bunches
settle at premium grade.

## Evidence matrix

| Item | Evidence |
| --- | --- |
| Observation discloses cooler | `flowerCoolerAlerts` (serviceability, capacity) - `observe-alerts.ts:2284-2323` (source-verified) |
| Harvest gate | `flowerCoolingGate` queues the order when no serviceable cooler - `crop-completion.ts:1445-1477` (source-verified) |
| Market-channel gate | `flowerCoolingGate(state)` (global, not lot-scoped) - `src/farmbench/tools/registry/market-channels.ts:699-713` (source-verified) |
| Florist sale | Failed holding -> cull; **unstored lot -> unheld, not failed** - `infrastructure-assets.ts:532-554`; `flower-enterprise.ts:313-319` (source-verified) |
| Availability predicate | `availableToolsForState` in `src/farmbench/tools/registry.ts:747`; no per-lot cooler prerequisite beyond the above (source-verified) |
| **Bypass** | `flowerCoolingGate(state)` ignores the lot; a lot with no `storageStructureId` passes - `infrastructure-assets.ts:409-455` (source-verified) |

## Trace

The cooler gates *cutting* and *holding*, and a failed cooler forces cull at sale. But
because harvest stamps setpoints without binding the lot to the cooler (Stage 3), and
`flowerLotHoldingFailed` returns `false` for an unstored lot, an agent can harvest,
never call `hold_flowers`, and still sell at the persisted (premium) grade as long as
one cooler exists. The enabling-tool gate is therefore advisory for the actual lot.
See F-C3.
