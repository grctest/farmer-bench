# Flower-zone specialist farmer - agentic readiness audit

Audit header (applies to every document here):

- Persona: zone-based cut-flower producer tracking per-zone cut counts, units, quality and lot ids with no bushel fallback.
- Seed: `--seed 1` (fixed recorded seed; no dispatcher probe run).
- Ruleset: `standard` default; zones are enabled by `SPATIAL_DEFAULTS` in current source (single realism mode).
- Opening scenario: default opening farm (opening strip zones are materialized on every field via `buildOpeningStripZonesForField`), 365-day horizon. No live model provider.
- Evidence classes: **source-verified**, **committed-artifact**, **runtime-probed** (none), **historical**.
- Runtime behavior is **not re-probed**.

## Verdict

- Overall: **Partially functional**.
- Technical support: **Partially functional** - per-zone planting/harvest, per-zone flower lots with `cutN`, bunch units and the flower zone-observability line are real; zoned flower cuts bypass the flower cooler gate and `zoneStandPlanterParity` has no live caller.
- Economic viability: **Not verifiable** from source alone.

## Index

| Document | Stage |
| --- | --- |
| [01-orientation.md](01-orientation.md) | Orientation |
| [02-zone-setup.md](02-zone-setup.md) | Zone setup |
| [03-per-zone-planting.md](03-per-zone-planting.md) | Per-zone planting |
| [04-per-zone-cut-counts.md](04-per-zone-cut-counts.md) | Per-zone cut counts |
| [05-units-and-quality-per-zone.md](05-units-and-quality-per-zone.md) | Units and quality per zone |
| [06-lot-ids-and-no-bushel-fallback.md](06-lot-ids-and-no-bushel-fallback.md) | Lot ids and no bushel fallback |
| [07-repeat-cut-parity.md](07-repeat-cut-parity.md) | Repeat-cut parity |
| [08-observation-durability-profit.md](08-observation-durability-profit.md) | Observation, durability, profit |
| [findings-and-fixes.md](findings-and-fixes.md) | Ranked findings |
| [verification.md](verification.md) | Method and limits |

Severity counts: High 1, Medium 1, Low 1.

## Headline

Zone flower production is real in current source: `harvestZone` mints a `-cutN` lot per zone cut, keeps bunch units, books per-zone cut labour, and `zone-observability.ts` publishes `cutCount`/`flowerGrade`/`vaseLifeDaysRemaining` with a flower alert line (ZO-05 resolved). The gaps are that zoned cuts never pass the cooler gate that whole-field cuts must pass, and the planter-parity helper is dead code (ZO-04).
