# Stage 2 — Inspection and condition decay

**Stage verdict:** Functional (direct); work-order gap
**Findings:** F-01
**Evidence class:** source-verified (direct reads of current `src/`); no runtime probe.

## Evidence matrix

| Claim | Source symbol | Evidence |
|---|---|---|
| Risk formula | `infrastructure-assets.ts#inspectInfrastructureAsset` | source-verified |
| Night −15 | `infrastructure-assets.ts#advanceInfrastructureNight` | source-verified |

## Complete trace

- **Exposed:** `inspect_infrastructure_asset` requires seed
- **Reachable:** registered id + seed
- **Executed:** seeded `machinery` stream `infrastructure:<id>`
- **Effective:** failure stamps + Night condition loss
- **Observable:** failure/due notices
- **Settled:** state persisted
- **Repeatable:** year-indexed due clock

## Fix / next step

Bind construct work orders to the asset (F-01).

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Fully functional on current source**. Current authority/authorities: `infrastructureDueDay`, `advanceInfrastructureNight`, `lastDueNoticeYearIndex`. No dispatcher probe, live provider, `bun test` or full suite was run.
