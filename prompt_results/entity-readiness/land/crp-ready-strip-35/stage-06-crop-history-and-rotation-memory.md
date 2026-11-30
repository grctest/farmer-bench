# Stage — Crop history and rotation memory — CRP-ready strip 35 — Partially functional

Audited against current `src/` for entity `crp_ready_strip_35`. Evidence classes: SV=source-verified, CA=committed-artifact, RP=runtime-probed, H=historical. Runtime was not re-probed; no dispatcher path is claimed to succeed.

## Evidence matrix

| Claim | Evidence | Source symbol | Result |
|---|---|---|---|
| withFieldHistory last 4 seasons live | SV | `field-history.ts:15-24; crop-completion.ts:1391/2427` | PASS |
| rotationAcceptance 0.12·gap / 0.04·yr cap 0.15 / floor 0.7 | SV | `field-history.ts#rotationAcceptance; crop-quality.ts#ROTATION_INTERVAL_YEARS` | PASS |
| Field-level quality reaches stand | SV | `crop-quality.ts#refinedRotationQualityFactor; agronomy.ts:1503` | PASS |
| Zoned penalty live at quality | SV | `agronomy.ts:1507; field-history.ts#zonedRotationPenaltyFactor` | PASS (FIXED) |
| Harvest→zoneHistories refresh | SV | `crop-zones.ts:1084 has no consumer; field-zones.ts:504 only at commit` | GAP — L-04 |
| Dedup helper / history invariant | SV | `field-history.ts:55 unwired; invariants.ts no history check` | GAP — L-05, L-06 |

## Complete trace

- **Tool**: Plant/harvest work orders carry `cropId`, `seedUnits`, `yearIndex`; history reads through get_field_status.
- **Schema**: Year and crop id are required; optional `priorHistory`/`yieldPerAcre` admitted.
- **Availability**: No hidden prerequisite; rotation is advisory (agent free will) with a priced penalty.
- **Handler**: `withFieldHistory` appends and slices to four; `rotationAcceptance` computes the penalty; `harvestZone` appends `priorCropHistory`.
- **Mutation**: Field history persists on harvest; zone histories mirror at explicit zone commit; quality factor reaches stand at agronomy.ts:1503-1510.
- **Night**: Crop-completion writes field history at crop-completion.ts:1391/2427; crop-zone-commit writes per-zone history at 131-157.
- **State**: Four-season bound enforced by slice(-4); no ordering/duplicate invariant (L-06).
- **Observation**: get_field_status publishes last-four fieldHistory; zoneBriefingAlerts exposes zonal history under realism_v1.
- **Ledger**: Rotation affects quality and NAV through yield, not a direct cash posting.

## Open findings for this stage

- `L-04` (see `findings-and-fixes.md`)
- `L-05` (see `findings-and-fixes.md`)
- `L-06` (see `findings-and-fixes.md`)

## Regression scenarios

- **Positive:** a correctly formed action reaches the handler, mutates the expected state once and is observable in the next read/NAV.
- **Negative:** a forged price, wrong crop, insufficient cash, invalid zone or blocked precondition is refused with a specific non-destructive code and a disclosed enabling tool.

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Partially functional — L-04/F-04 per-zone history does not refresh on harvest**. Current authority/authorities: `field-history.ts#zonedRotationPenaltyFactor`, `crop-zones.ts#harvestZone (zoneHistoryContributions not consumed)`. No dispatcher probe, live provider, `bun test` or full suite was run.
