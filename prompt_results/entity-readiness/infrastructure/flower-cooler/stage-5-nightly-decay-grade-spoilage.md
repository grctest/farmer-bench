# Stage 5 — Nightly decay and grade/spoilage

**Stage verdict:** Partial
**Findings:** F-C5
**Evidence class:** source-verified (direct reads of current `src/`); no runtime probe.

## Evidence matrix

| Claim | Source symbol | Evidence |
|---|---|---|
| Decay function | `flower-quality.ts#advanceFlowerQuality 138-189` | source-verified |
| Night caller | `crop-quality.ts 1028-1049` | source-verified |
| Failed-cooler spoilage | `infrastructure-assets.ts#failedStorageSpoilageFactor 948-969 / market-system.ts 388` | source-verified |

## Complete trace

- **Exposed:** Night system only
- **Reachable:** perished stored flower lot
- **Executed:** decay runs with persisted lot holdingTempC/RhPct; grade ladder enforced
- **Effective:** warm/dry hold slides grade; failed cooler multiplier reaches sale spoilage
- **Observable:** grade/turgor/damage persisted
- **Settled:** no double decay via ordinal stamp
- **Repeatable:** decay memory persists

## Fix / next step

Have nightly decay read live cooler condition/setpoints and apply `failedStorageSpoilageFactor` there.

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Partially functional — F-C5 nightly decay reads stamped lot values**. Current authority/authorities: `flower-quality.ts#advanceFlowerQuality (stamped values)`, `infrastructure-assets.ts#failedStorageSpoilageFactor`. No dispatcher probe, live provider, `bun test` or full suite was run.
