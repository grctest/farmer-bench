# Zone-rollup farmer audit

Lens: whether cell quality rolls into zone means, field quality and NAV end-to-end.
Source tree audited: `src/farmbench` at the time of the audit. Fixed evidence setup: seed 42,
current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime was
**not re-probed** (no dispatcher probe authorized; `bun test`/lat CLI not run).

## Overall verdict

**Fully functional -> Fully functional (re-verified).** The cell → zone → field → NAV chain is live and acreage-weighted. One
published helper (`qDayForCell`) has no live caller and one observability global is not
session-scoped; neither breaks the rollup.

## Enhancement pass

Re-verified against current source: 2 confirmed, 0 corrected, 0 invalidated, 1 new finding
(NEW-01: the per-operation progress rollup is normalized over participating zones only, so a
small worked zone can report 100%). See
[findings-and-fixes.md](findings-and-fixes.md#enhancement-pass-summary).

## Technical result

- Night close builds per-zone cell lists from zone strips, closes per-cell `qDay` with
  `closeDayCell`, then calls `qDayRollup`, which means cells per zone and weights zone means
  by acres (`src/farmbench/engine/spatial/grid-tick.ts:969`, `:996`;
  `src/farmbench/engine/spatial-nutrients-spray-health.ts:1198`).
- Field `qDay`/`qDayByZone` land in `state.gridQuality` and are consumed by
  `gridQualityFactorFor` in harvest/completion (`grid-tick.ts:230`,
  `engine/crop-completion.ts:1415`, `engine/crop-completion-harvest.ts:426`).
- `zoneCropValues` values zone stands and is read by `cropAssetValues` inside NAV
  (`engine/realism/zone-nav.ts:21`, `engine/scoring.ts:1197`).
- `rollupZoneScalars` is acres-weighted and is served by the `get_zones` reader
  (`engine/field-zones.ts:253`, `:557`, `tools/registry/advanced-systems.ts:2229`).
- `createRollupCache` is memo-only; hits return exactly the fresh `zoneMean` value
  (`engine/spatial/parallel/rollup-cache.ts:133`).

## Economic result

Rollup quality changes harvest/completion outcomes and zoned crop NAV, so it can move profit.
The lens does not establish broad profitability, only that quality correctly reaches the
priced path.

## Documents

- [stage-01-orientation.md](stage-01-orientation.md)
- [stage-02-cell-quality.md](stage-02-cell-quality.md)
- [stage-03-zone-means.md](stage-03-zone-means.md)
- [stage-04-uneven-zones.md](stage-04-uneven-zones.md)
- [stage-05-zone-value.md](stage-05-zone-value.md)
- [stage-06-field-quality-nav.md](stage-06-field-quality-nav.md)
- [stage-07-live-callers.md](stage-07-live-callers.md)
- [stage-08-evidence-settlement.md](stage-08-evidence-settlement.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)
