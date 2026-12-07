# Stage: ruleset contract and system order

Docs: `lat.md/architecture.md#Rulesets and comparability`,
`lat.md/simulation.md#Tick ordering`.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Yes | `resolveRunConfig`, `runTick` |
| Reachable | Yes | every run |
| Executed | Yes | `createRun` -> `resolveRunConfig` |
| Effective | Yes | single `realism_v1` config |
| Observable | Yes | `runConfig.rulesetId` |
| Settled/durable | Yes | persisted in state |
| Repeatable/economical | Yes | |

## Per-stage trace

- **Config:** `resolveRunConfig` always returns `rulesetId: 'realism_v1'`
  (`run-config.ts:241`); `SPATIAL_DEFAULTS` pins `cellM: 1`, zones and grid on
  (`run-config.ts:89`, `:119-133`); livestock detail defaults to `individual`
  (`:135`). `RunConfigSelection` has no ruleset switch.
- **Ruleset id is ignored:** `catalogSystemOptions` accepts a ruleset id but
  discards it (`systems.ts:77 _rulesetId`). Only `realism_v1` exists, so this
  is inert but silent.
- **Stale references:** `parseRulesetId`, `STANDARD_SPATIAL` and
  `REALISM_SPATIAL` do not exist anywhere in the source (F-12-01). The
  current owners are `resolveRunConfig` and `SPATIAL_DEFAULTS`.
- **System order:** `CANONICAL_SYSTEM_ORDER` has sixteen slots
  (`tick.ts:33-50`); `runTick` calls `assertSameSystemSet` when `expected` is
  supplied (`tick.ts:94-96`) and `validateSystemOrder` always
  (`tick.ts:97`, `:127-140`), throwing on unknown, duplicate or out-of-order
  systems rather than silently changing physics.
- **Mixed-ruleset guard:** `authorized-probe.ts#mixedRulesetRejection` is a
  defensive no-op now that there is one ruleset.
- **Source symbol:** `src/farmbench/engine/run-config.ts#resolveRunConfig`,
  `src/farmbench/engine/tick.ts#runTick`.
- **Evidence class:** source-verified.
