# Stage 3 - Settings

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## Gates

| Gate | Result |
|---|---|
| Exposed | Pass - settings keys accepted by `harvest_field`/`createHarvestWorkOrder` |
| Reachable | Pass - combine machine |
| Executed | Pass (source) - validated, persisted in effectData |
| Effective | **Partial** - settings only add penalties; no setting improves outcome and ground speed has no work-rate cost (`C32-R2`) |
| Observable/recoverable | Pass - loss reported on the lot and in the notice |
| Settled/durable | Pass (source) - harvest stamp prevents Night double count |
| Repeatable/economical | Not established |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Settings are parsed for whole-field and zoned orders | `src/farmbench/tools/registry-work-order-harvest.ts#parseHarvestSettingFields` | SV |
| Bounds are concave 0-30 mm, fan 400-1500 rpm, speed 2-12 kph | `src/farmbench/engine/state/foundation-seams.ts#COMBINE_BOUNDS` | SV |
| Harvest settlement uses `combineLossFromSettings` | `src/farmbench/engine/crop-completion-harvest.ts:1048`, `src/farmbench/engine/crop-zone-commit.ts:389` | SV |
| Rotor loss caps at 25% and dockage is priced per bushel | `src/farmbench/engine/harvest.ts#combineLossFromSettings`; `lat.md/crop-operations.md#Harvest losses and field history` | SV |
| The single-writer stamp exists | `src/farmbench/engine/harvest.ts#hasCombineLossApplied`; stamp at `crop-completion-harvest.ts:1433` | SV |
| Night copy uses `combineRotorLossPct`/`crackedGrainDockPct` | `src/farmbench/engine/machinery-system.ts:1547-1551` | SV |
| `combineRotorLossPct` returns percent units but the Night copy treats it as a fraction | `src/farmbench/engine/machinery.ts:1708` (`loss = COMBINE_ROTOR_LOSS_BASE_PCT; loss += 1...`) vs `machinery-system.ts:1552` (`lot.quantity * (1 - lossPct)`) | SV |
| The Night copy only targets `L-<order.id>` | `machinery-system.ts:1555` (`next.inventory.findIndex(lot => lot.id === \`L-${order.id}\`)`) | SV |

## Trace

- Tool: `harvest_field` with `cylinderConcaveMm`, `fanRpm`, `groundSpeedKph`, `rotorSpeedRpm`, `sieveOpeningMm` (aliases via `parseHarvestSettingFields`).
- Availability: combine bound to the order.
- Handler mutation: effectData settings; at completion rotor loss, dockage, grade.
- Night: machinery-system shadow pass (stamped out in normal harvests).
- Persisted state: lot `combineLossApplied`.
- Observation: loss notice.
- Ledger/NAV: dockage reduces lot value.
- Rejection/recovery: out-of-bounds settings refused at booking.

## Notes

`C32-R2`: `combineLossFromSettings` never rewards a setting - a mid-window setting equals the no-settings default - and faster ground speed saves no phase time, so the agent only avoids penalties rather than optimising a trade-off.
