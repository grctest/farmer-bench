# Stage 1 - Identity, registration and discovery

Verdict: **fully functional** (with a Low schema note). Entity `field_entrance`, due day 180.

## Evidence matrix

| Element | Surface / symbol | Evidence | Result |
| --- | --- | --- | --- |
| Kind registered | `INFRASTRUCTURE_ASSET_KINDS` includes `field_entrance` - `infrastructure-assets.ts:161-175` | source-verified | pass |
| Due day 180 | `infrastructureDueDay('field_entrance')` -> `180` - `infrastructure-service.ts:55-56` | source-verified | pass |
| Registration cost | `infrastructureRegistrationCostCents` -> `100_000` flat for field entrance - `infrastructure-service.ts:85-94` | source-verified | pass |
| Public tool | `register_infrastructure_asset` - `tools/registry/infrastructure.ts:113-206` | source-verified | pass |
| Phase / domain | `phase:'M/A/E'`, `domain:'operations'` - infrastructure.ts:118-120 | source-verified | pass |
| Availability predicate | none (`available`/`prerequisite` absent); `availableToolsForState` keeps it - `tools/registry.ts:747-775` | source-verified | pass |
| Schema admits args | fallback keys + `COMMON_TOOL_ARG_KEYS` (`assetId`, `fieldId`, `kind`) - `input-schema-fallbacks.ts:192,762-860` | source-verified | pass |
| Due day cannot be forged | tool forces `dueDay: infrastructureDueDay(assetKind)` and echoes caller `dueDay` in `ignoredArgs` - infrastructure.ts:170-196 | source-verified | pass |
| Unique id | `addInfrastructureAsset` rejects duplicate id - `infrastructure-assets.ts:723-725`; default id `${kind}-${day}` - infrastructure.ts:134 | source-verified | partial |
| Bounds | `assertInfrastructureState`: <=100 assets, kind known, field known, condition 0-100, dueDay 1-365, repairCost>=0 - `infrastructure-assets.ts:2949-3016` | source-verified | pass |
| Invariant wired | `assertStateInvariants` calls it - `state/invariants.ts:200` | source-verified | pass |
| Status discovery | `get_infrastructure_status` exposes condition, dueDay, overdueDays, daysUntilDue, failed, enablingTool - infrastructure.ts:361-415 | source-verified | pass |

## Trace

`register_infrastructure_asset` (operations, M/A/E) validates `kind`, quotes
`infrastructureRegistrationCostCents`, refuses insufficient cash, posts a
`structures` debit / `cash` credit, then calls `addInfrastructureAsset` with
`conditionPct:100` and the engine due day. `addInfrastructureAsset` stamps
`registeredYearIndex` and applies service derates. The asset is discoverable via
`get_infrastructure_status` and via the observation projection
(`observe-views.ts:1873-1881`, which now does include an `assets` array).

## Notes

- Id defaults to `${kind}-${day}`, so two field entrancees registered on the same day
  collide with `VALIDATION_ERROR`; the caller must pass a distinct `assetId`.
- `addInfrastructureAsset` itself accepts an arbitrary `dueDay`
  (`infrastructure-assets.ts:736`), bounded only 1-365; the public tool always
  overrides it, so no agent can forge a longer due day. See finding F-FIELD-ENTRANCE-7.
