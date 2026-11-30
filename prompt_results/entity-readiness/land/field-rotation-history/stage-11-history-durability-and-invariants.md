# Stage 11 — History durability and invariants

**Stage verdict:** Field-level durable and invariant-checked; per-zone partial (**source-verified**).

| Claim | Source | Evidence |
| --- | --- | --- |
| `mergeFieldZoneHistoriesToField` keeps series consistent | `field-history.ts:275-295` | source-verified |
| `withFieldAndZoneHistory` records one entry per harvest | `field-history.ts:344-372` (no live caller) | **F-06** — source-verified |
| `assertStateInvariants` rejects over-cap / duplicate-year field history | `assertHistoryAndGradedLots` (`invariants-extra.ts:1910-1938`) via `invariants.ts:132` | source-verified (now-fixed) |
| Per-zone series have no invariant check | no `zoneHistories` check in invariants | **F-06** — source-verified |

**Trace:** harvest → state → `assertStateInvariants` → tick/phase/year boundary → persisted `fieldHistory` → scoring. The field-level four-season guarantee survives the boundary; the per-zone store's guarantee relies on `.slice(-4)` at write time only.

**Findings:** [F-06](../findings-and-fixes.md).

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Partially functional — L-04/F-04 per-zone history does not refresh on harvest**. Current authority/authorities: `field-history.ts#zonedRotationPenaltyFactor`, `crop-zones.ts#harvestZone (zoneHistoryContributions not consumed)`. No dispatcher probe, live provider, `bun test` or full suite was run.
