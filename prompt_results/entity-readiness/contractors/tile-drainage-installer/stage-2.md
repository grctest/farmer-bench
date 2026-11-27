# Stage 2 — What it actually does versus what it only records

**Frame:** seed `farmbench`, `standard`, 365 days. Source-only; no runtime probe.

## Evidence matrix
| Claim | Source | Class | Result |
|---|---|---|---|
| Hire completes a real `till` op through `applyFieldOperationCompletion` | prompt stage 2 vs `machinery.ts:2865-2877`, `coop-system.ts:783-786` | source-verified | **Different function** |
| Drainage/trafficability state changes on the named field | `coop-system.ts#contractorTileInstallEffect:643-680` → `tile-drainage.ts#installTile:153-161` | source-verified | Present |
| Effect persisted, not a booked-cost record | `machinery.ts:2874-2877` (`tileInstalled`, `tileWaterloggingRelief`); `coop-system.ts:1153-1157` | source-verified | Present |

## Trace
Immediate tiling calls `contractorTileInstallEffect(next, field.id, acres)` (`machinery.ts:2866`), which refuses an already-tiled/frozen field, calls `installTile` and returns `{state, costCents, system, relief}` (`coop-system.ts:653-679`). `installTile` writes `tileInstalled:true` and the `tile` system onto the field (`tile-drainage.ts:153-161`). Night settlement uses the same helper (`coop-system.ts:783-786`) and the settlement notice reports the waterlogging relief (`1153-1157,1190`). The generic `till` branch (`applyFieldOperationCompletion`, `machinery.ts:2878-2904`) is never reached for `service==='tiling'` because the earlier branch handles it. So the field effect is real and durable, but the prompt's exact completion symbol is wrong (TD-02).

## Verdict
**Partially functional** — real drainage effect, different completion function.
