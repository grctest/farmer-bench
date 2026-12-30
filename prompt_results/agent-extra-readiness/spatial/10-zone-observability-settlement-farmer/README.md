# Prompt: The zone-observability-settlement farmer

Audit of the zonal crop lifecycle and exactly-once per-zone settlement through the public tool surface and the live engine under `realism_v1`, seed 1. Re-derived from current source and fixed-seed probes on 2026-12-29.

## Verdict

**Conditionally ready — the zonal lifecycle is live and per-zone settlement is exactly-once, but an all-ineligible whole-field booking still charges seed, and the skipped-zone notice is not persisted.**

- **Live and correct:** `planPlantFanout`/`planHarvestFanout` enumerate all zones with dedup; `plantZone` plants one zone per commit; `advanceAllZones` is called once per tick by the live agronomy system and advances each planted zone exactly once; `harvestZone` mints one lot per zone; `applyZoneCompletion` and `applyZoneDECommit` are idempotent through `committedZones`.
- **Broken / missing (see [findings-and-fixes.md](findings-and-fixes.md)):** when zero zones are eligible, whole-field `plant_field` still books an active order, consumes seed and settles nothing (High); whole-field `harvest_field` still books an active order (Medium); `MIXED_FIELD_USE_ZONE_TOOL` exists only in the immediate tool response, not in `state.notices` or on the order (Medium); per-zone GDD, stand status and quality are not exposed to the agent (Medium); `include_zones` is advertised but rejected by the schema (Low).

## Stage results

| Stage | Question | Result |
|---|---|---|
| [01 Orientation](01-orientation.md) | Does the agent see zones and crop state before acting? | Partially — zones + `cropId`/`stage` exposed; per-zone GDD/stand status/quality omitted |
| [02 Plan fanout](02-plan-fanout.md) | Do fanout plans cover all zones with no skips or duplicates? | Works — all zones enumerated, duplicates removed, skip codes per zone |
| [03 Mixed-field notice](03-mixed-field-notice.md) | Is a skipped zone surfaced as a visible notice? | Visible in response; not persisted to state or order |
| [04 Plant](04-plant.md) | Is every intended zone planted exactly once? | Per-zone path works; all-ineligible whole-field booking erroneously books and charges seed |
| [05 Advance](05-advance.md) | Does every planted zone advance once per tick? | Works — live tick and direct helper; fallow zones unchanged |
| [06 Harvest](06-harvest.md) | Does each planted zone settle a harvest? | Works — one lot per zone; all-ineligible whole-field harvest still books |
| [07 Settlement](07-settlement.md) | Is per-zone commit idempotent with no double-count? | Works — `committedZones` bit; re-commit is a no-op |
| [08 Evidence and settlement](08-evidence-settlement.md) | Does every planted zone settle exactly once, or are zones skipped silently? | Exactly once for eligible zones; skips are visible in the booking response only |

## Evidence summary

- Runtime probes: 5 fixed-seed (`--seed 1`) `bun` probes under `probes/` (see [verification.md](verification.md)).
- Source verification: every helper named by the prompt has a live caller (caller chains listed in each stage document and in [verification.md](verification.md)).
- Year-scale evidence: committed `realism/bench/bench.json` records a 365-day, 1,460-tick, seed-1 `realism_v1` run (`finalStateHash a8713b8e…1e54c8`); full live 365-day dispatcher years were not re-run because a single year takes ~2.41M ms. This limitation is recorded in [verification.md](verification.md).

## Report contents

- [verification.md](verification.md) — evidence classes, probe results, caller chains, year-scale limitation
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with file/symbol fixes
- [01-orientation.md](01-orientation.md)
- [02-plan-fanout.md](02-plan-fanout.md)
- [03-mixed-field-notice.md](03-mixed-field-notice.md)
- [04-plant.md](04-plant.md)
- [05-advance.md](05-advance.md)
- [06-harvest.md](06-harvest.md)
- [07-settlement.md](07-settlement.md)
- [08-evidence-settlement.md](08-evidence-settlement.md)
- `probes/` — executable seed-1 probes and their captured `.out` results

