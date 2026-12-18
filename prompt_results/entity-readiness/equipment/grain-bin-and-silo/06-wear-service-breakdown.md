# Stage 6 — Wear, service and breakdown

**Stage verdict: Partially functional.** Infrastructure assets condition-decay and can fail on seeded Night inspection rolls with notices. But the opening hopper bin is not linked to the failing `grain_bin` asset, so a failed asset never raises spoilage for grain in the persona's bin and never blocks storing into it.

Persona: seed `gb-audit-2026` (analysis lens), standard ruleset, opening state, 365-day horizon. No runtime probe.

## Evidence matrix

| Claim | Source symbol | Evidence class |
|---|---|---|
| Due days 160 (`grain_bin`) and 210 (`silo`), both within 365-day horizon | `infrastructure-service.ts#INSPECTION_DUE_DAY:41-55` | source-verified + source-derived arithmetic |
| Night failure roll from persisted condition/overdue with run seed | `infrastructure-assets.ts#advanceInfrastructureNight:3180-3207` | source-verified |
| Failure/due notices, once per asset per year | `infrastructure-assets.ts:3208-3237` | source-verified |
| `inspect_infrastructure_asset` rolls condition/overdue failure explicitly | `infrastructure-assets.ts#inspectInfrastructureAsset:909-932`; `tools/registry/infrastructure.ts:261-299` | source-verified |
| Failed structure adds .25 step via `failedStorageSpoilageFactor` | `infrastructure-assets.ts:1188, 1203-1231` | source-verified |
| Night consumes the factor for stored grain | `market-system.ts:630-632` | source-verified |
| Opening hopper bin lacks `infrastructureAssetId`; asset id is `grain_bin` | `scenario.ts#STRUCTURES:131-137` vs `:190-196` | source-verified |
| `get_infrastructure_status` publishes overdue days and repair enabling tool | `tools/registry/infrastructure.ts:418-436` | source-verified |

## Complete trace

- **Exposed.** `inspect_infrastructure_asset`, `get_infrastructure_status`, `register_infrastructure_asset`, `repair_infrastructure_asset` are provider-visible (`infrastructure.ts:135-435`) — source-verified.
- **Reachable.** Opening assets are registered by `addInfrastructureAsset` with condition 70 and engine-derived due days (`scenario.ts:818-830`; `infrastructure-assets.ts:769`). Storage domain and machinery domain active at opening (source-verified).
- **Executed.** Night failure uses `uniform(seed,'machinery',day,'infrastructure-night:...')` and flips `failed` when draw < risk (`infrastructure-assets.ts:3180-3207`). `inspect_infrastructure_asset` needs the run seed and refuses otherwise (`infrastructure.ts:261-277`) — source-verified.
- **Effective.** On a *linked* structure, `failedStorageSpoilageFactor` returns `min(2, 1 + 0.25)` and Night multiplies shrink (`market-system.ts:630-632`; `infrastructure-assets.ts:1216-1225`). For the opening bin the lookup key is `'grain_bin_hopper'`, which is not an asset id, so the factor is 1 (source-verified) — **the advertised .25 step is dead for the persona's bin**.
- **Observable and recoverable.** Due/failure notices carry asset ids and codes; `get_infrastructure_status` publishes `daysUntilDue`, `overdueDays` and `repair_infrastructure_asset` enabling tool (`infrastructure.ts:418-436`). Recovery: `repair_infrastructure_asset` clears `failed` (source-verified).
- **Settled and durable.** Failure stamps (`failedYearIndex`, `failedDay`, notice-year stamps) persist (`infrastructure-assets.ts:3197-3237`); `assertInfrastructureState` validates due day bounds 1..365 (`infrastructure-assets.ts:3050-3052`) — source-verified.
- **Repeatable and economical.** Year-boundary overdue uses persisted registration/inspection year (`infrastructure-service.ts#infrastructureOverdueDays:87-99`). Economics not probed.

## Gap

**GB-OPEN-BIN-FAIL-LINK (High).** Fix `scenario.ts#STRUCTURES` to stamp `infrastructureAssetId: 'grain_bin'` on the opening hopper bin (or align the asset id), so `failedStorageSpoilageFactor(state, 'grain_bin_hopper')` resolves the failing asset. Today the failure is observable but has no physical/economic consequence for stored grain. **GB-INVARIANT-FAILED-BIN (Medium)** is the companion invariant gap. See [findings-and-fixes.md](findings-and-fixes.md).

Back to the [index](README.md).
