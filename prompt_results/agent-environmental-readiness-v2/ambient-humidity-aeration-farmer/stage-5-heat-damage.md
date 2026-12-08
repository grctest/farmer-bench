# Stage 5 — Heat damage

Does `heatDamageShare` dock grade at settlement?

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Yes | dryer plan and storage dry path |
| Reachable | Yes | `manage_storage` drying |
| Executed | Yes | `dryingHeatShare` (`src/farmbench/tools/registry/infrastructure.ts:99-109`) and `planDryerBatch` (`drying.ts:779-805`) |
| Effective | Yes | above 60 C the share is positive and bounded 0..1 (`drying.ts:1509-1523`) |
| Observable | Yes | `heatDamageShare` returned (`storage.ts:1214`) |
| Settled/durable | Yes | value × (1-share), grade `heat_damaged`, stamp persisted (`storage.ts:968-981`) |
| Repeatable/economical | Yes | per batch |

## Trace

- `heatDamageShare = clamp((temp-60)/40 * wetness * hours * 0.05, 0..1)`, zero at ≤60 C
  (`drying.ts:1517-1522`).
- Effective air temperature comes from persisted dryer state, not a caller label
  (`drying.ts:1494-1502`, `infrastructure.ts:99-109`).
- The engine defines a 35 C dry-bean ceiling (`drying.ts:1476-1486`, `1530-1539`), but the live
  `manage_storage` path uses the generic 60 C `heatDamageShare` and never passes the crop/drying
  options, so beans are not actually held to 35 C through the tool. See NEW-01.
- Settlement docks value and forces `heat_damaged` (`storage.ts:968-981`).

## What works

Over-drying is not free: heat share reduces lot value and grade, is stamped on the lot, and persists as a
residual dock across a later safe re-dry (`drying.ts:538-565`).

## What is broken or missing

The dry-bean 35 C ceiling is not enforced through the live tool path: heat is priced with the
generic 60 C onset and the tool reports `maxDryingAirTempC: 60` even for beans. See NEW-01. The
generic path (all other crops) is functional.

## Source symbols

`src/farmbench/engine/drying.ts#heatDamageShare`,
`src/farmbench/engine/drying.ts#planDryerBatch`,
`src/farmbench/tools/registry/storage.ts:968-981`. Evidence class: source-verified.
