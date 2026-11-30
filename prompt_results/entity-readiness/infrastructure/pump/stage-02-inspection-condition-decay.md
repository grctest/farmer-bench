# Stage 2 — Inspection and condition decay

**Stage verdict:** Functional (direct); work-order gap
**Findings:** F-01
**Evidence class:** source-verified (direct reads of current `src/`); no runtime probe.

## Evidence matrix

| Claim | Source symbol | Evidence |
|---|---|---|
| Risk formula / seeded stream | `infrastructure-assets.ts#inspectInfrastructureAsset` | source-verified |
| Night −15 penalty | `infrastructure-assets.ts#advanceInfrastructureNight` | source-verified |
| Last-inspected stamps | `infrastructure-assets.ts#inspectInfrastructureAsset` | source-verified |

## Complete trace

- **Exposed:** `inspect_infrastructure_asset` requires `context.seed`, phase M/A/E
- **Reachable:** registered asset id + seed are the only prerequisites
- **Executed:** draw via `uniform(seed,'machinery',day,'infrastructure:<id>',0)`; failed draw stamps `failed`/year/day
- **Effective:** pass updates `lastInspectedDay`/`lastInspectedYearIndex`; −15 applied only at Night
- **Observable:** failure/due notices emitted at infra-assets.ts 1707-1743
- **Settled:** state persisted; NAV write-down on `failed`
- **Repeatable:** due-day clock advances with `clock.yearIndex`

## Fix / next step

F-01: bind `construct_infrastructure` orders to `assetId` so restoration also reaches this stage.

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Fully functional on current source**. Current authority/authorities: `infrastructureDueDay`, `advanceInfrastructureNight`, `lastDueNoticeYearIndex`. No dispatcher probe, live provider, `bun test` or full suite was run.
