# Zone-rollup farmer audit

Lens: cell quality rolls into zone means, field quality and NAV.

**Verdict: PARTIAL** (0 High, 3 Medium, 2 Low)

Premise correction: the suspected seam "acreage weighting may be replaced by arithmetic means" does not hold for the cross-zone rollup. `qDayRollup` averages cells inside a zone (equal-area cells, so this is effectively area-weighted) and then weights zone means by zone acres. `rollupZoneScalars` is also acres-weighted. The real weaknesses are the within-zone denominator (all cells, not worked cells) and a dead per-cell close helper.

Evidence policy: source-only audit. No dispatcher probe, app run, full test suite or live model provider, per `_rerun/RULES.md`. Runtime behavior is **not re-probed**.

## Documents

| File | Stage |
| --- | --- |
| [stage-1-orientation.md](stage-1-orientation.md) | Orientation: per-zone state, acreage, quality, NAV |
| [stage-2-cell-quality.md](stage-2-cell-quality.md) | `qDayForCell` and the live close |
| [stage-3-zone-means.md](stage-3-zone-means.md) | `qDayRollup` weighting |
| [stage-4-uneven-zones.md](stage-4-uneven-zones.md) | `rollupZoneScalars` with very different acreage |
| [stage-5-zone-value.md](stage-5-zone-value.md) | `zoneCropValues` consumed by scoring |
| [stage-6-field-quality-and-nav.md](stage-6-field-quality-and-nav.md) | One zone's quality to field quality and NAV |
| [stage-7-live-callers.md](stage-7-live-callers.md) | Live callers of the rollup helpers |
| [stage-8-evidence-and-settlement.md](stage-8-evidence-and-settlement.md) | Fixed-seed evidence |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings and fixes |
| [verification.md](verification.md) | Method and coverage limits |

## Core reading

- `lat.md/spatial-internals.md#Cell nutrient and spray health`
- `lat.md/engine-support.md#Zones and spatial readers`
- `lat.md/spatial-realism.md#Field zones`
- `lat.md/scoring.md`
- `lat.md/simulation.md`
- `src/farmbench/engine/spatial-nutrients-spray-health.ts#qDayRollup`
- `src/farmbench/engine/realism/zone-nav.ts#zoneCropValues`

## Headline

The cell → zone → field → NAV chain is live and acre-weighted. It is not worked-area weighted: unworked cells sit at quality 1 and dilute any damage in a partially worked zone. The documented `qDayForCell` is not the live close (`closeDayCell` is).
