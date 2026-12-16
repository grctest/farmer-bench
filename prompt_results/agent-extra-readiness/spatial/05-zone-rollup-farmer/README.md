# Zone-rollup farmer — agent-readiness audit

Lens: cell quality rolls into zone means, field quality and NAV. Persona: an AI agent managing
uneven zones through a season on a fixed seed (no live model provider).

**Verdict: READY-WITH-GAPS.** The live rollup is acreage-weighted at the field level and zone
crop value really feeds NAV, but `qDayForCell` is a test-only helper with a different default
weighting than the live close, and the zone cell geometry differs between grid truth (rows) and
coverage (columns).

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Zone/field/NAV views exist; cell quality partial. |
| 2 | Cell quality | [02-cell-quality.md](02-cell-quality.md) | `qDayForCell` bounded geometric blend, test-only. |
| 3 | Zone means | [03-zone-means.md](03-zone-means.md) | Cell mean per zone, then acreage-weighted field. |
| 4 | Uneven zones | [04-uneven-zones.md](04-uneven-zones.md) | `rollupZoneScalars` weights every scalar by acres. |
| 5 | Zone value | [05-zone-value.md](05-zone-value.md) | `zoneCropValues` consumed by scoring. |
| 6 | Field quality and NAV | [06-field-quality-and-nav.md](06-field-quality-and-nav.md) | Zone quality scales zone stand value. |
| 7 | Live callers | [07-live-callers.md](07-live-callers.md) | Rollup and zone value live; qDayForCell not. |
| 8 | Evidence and settlement | [08-evidence-settlement.md](08-evidence-settlement.md) | Tests cover helpers; no tool-driven rollup test. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact;
**runtime-probed** = executed here (none; no targeted test was indispensable);
**historical** = CHANGELOG/lat.md past change.
