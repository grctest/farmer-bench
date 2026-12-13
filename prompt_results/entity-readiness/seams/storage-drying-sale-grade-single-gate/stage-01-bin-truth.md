# Stage 1 - Bin truth

`binMixingDecision` derives the spread from resident lots and the incoming lot,
never from a caller-supplied moisture.

## Evidence matrix

| Attribute | Value | Evidence |
|---|---|---|
| Engine | `binMixingDecision` (pure) | source-verified `src/farmbench/engine/storage-logistics.ts:1190-1233` |
| Inputs | incoming `lot.moisturePct`, resident moistures, handling classes | source-verified `storage-logistics.ts:1190-1198` |
| Limit | `BIN_MOISTURE_SPREAD_LIMIT_PCT = 2` | source-verified `storage-logistics.ts:1175` |
| Codes | `BIN_MOISTURE_SPREAD`, `BIN_HANDLING_CLASS_MISMATCH` | source-verified `storage-logistics.ts:1179-1184`, `:1197-1233` |
| Entry caller | `manage_storage` bin entry resolves residents from `state.inventory` | source-verified `src/farmbench/tools/registry/storage.ts:2661-2705` |
| Caller moisture | no argument accepted; residents and lot moisture come from persisted lots | source-verified `storage.ts:2661-2695` |
| Night caller | `binMixingSpreadPct` for spoilage share | source-verified `src/farmbench/engine/market-system.ts:644-650`, `storage-logistics.ts:1281-1297` |
| Spoilage pricing | `binMixingSpoilageShare` caps at 0.25 | source-verified `storage-logistics.ts:1240-1255` |

## Trace

`manage_storage` action `store`/`move` -> resident lots filtered by
`storageStructureId` (`storage.ts:2668-2675`) -> `binMixingDecision`
(`storage.ts:2687-2694`) -> refusal with the spread and classes, or acceptance.
At Night the same spread feeds `binMixingSpoilageShare` inside
`grainNightShrinkLoss` (`market-system.ts:644-650`).

## Gates

- Exposed: **pass** - part of `manage_storage`, provider-visible.
- Reachable: **pass** - any lot move into an occupied bin.
- Executed: **pass** - pure decision consumed synchronously.
- Effective: **pass** - caller moisture is not an input; the spread comes from
  persisted records, and the Night spoilage charge uses the same helper.
- Observable: **pass** - refusal data names both moisture lists, classes and
  the spread.
- Durable: **pass** - no mutation on refusal.
