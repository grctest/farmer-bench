# Prompt: The zone-observability-settlement farmer

Audit of the zonal crop lifecycle and exactly-once per-zone settlement through the public tool surface and the live engine under `realism_v1`, seed 1. Re-derived from current source and fixed-seed probes on 2026-12-29; findings implemented, regression-tested and re-verified on 2027-01-01.

## Verdict

**Ready — the zonal lifecycle is live, per-zone settlement is exactly-once, all-ineligible whole-field bookings now refuse instead of charging seed, and the skipped-zone notice is persisted for later reads.**

- **Live and correct:** `planPlantFanout`/`planHarvestFanout` enumerate all zones with dedup; `plantZone` plants one zone per commit; `advanceAllZones` is called once per tick by the live agronomy system and advances each planted zone exactly once; `harvestZone` mints one lot per zone; `applyZoneCompletion` and `applyZoneDECommit` are idempotent through `committedZones`.
- **Implemented (see [findings-and-fixes.md](findings-and-fixes.md#implementation-status)):** an all-ineligible whole-field `plant_field` returns `FIELD_OCCUPIED` without booking or consuming seed (F-01); an all-ineligible whole-field `harvest_field` returns `ZONE_NOT_MATURE` without booking (F-02); `MIXED_FIELD_USE_ZONE_TOOL` is persisted to `state.notices` and readable through `get_notices` (F-03); `get_field_status` zone rows and `get_zone_detail` expose `standStatus`, `plantingDay`, `plantingYear`, `gddAccrued`, `gddTarget` and `cumulativeQuality` (F-04); `include_zones` is accepted by the `get_field_status` schema (F-05).
- **Regression coverage:** `tests/unit/runner/zone-tools.test.ts` (`describe('zone fan-out empty eligibility and persisted skip notice')`) covers F-01..F-05; seed-1 probes in `probes/` were re-run against the current tree.

## Stage results

| Stage | Question | Result |
|---|---|---|
| [01 Orientation](01-orientation.md) | Does the agent see zones and crop state before acting? | Works — zones plus `cropId`/`stage`/`standStatus`/`plantingDay`/`plantingYear`/`gddAccrued`/`gddTarget`/`cumulativeQuality`; `include_zones` accepted |
| [02 Plan fanout](02-plan-fanout.md) | Do fanout plans cover all zones with no skips or duplicates? | Works — all zones enumerated, duplicates removed, skip codes per zone |
| [03 Mixed-field notice](03-mixed-field-notice.md) | Is a skipped zone surfaced as a visible notice? | Works — visible in the response and persisted to `state.notices` (`get_notices`) |
| [04 Plant](04-plant.md) | Is every intended zone planted exactly once? | Works — per-zone path plants once; all-ineligible whole-field plant refuses without booking or charging seed |
| [05 Advance](05-advance.md) | Does every planted zone advance once per tick? | Works — live tick and direct helper; fallow zones unchanged |
| [06 Harvest](06-harvest.md) | Does each planted zone settle a harvest? | Works — one lot per zone; all-ineligible whole-field harvest refuses without booking |
| [07 Settlement](07-settlement.md) | Is per-zone commit idempotent with no double-count? | Works — `committedZones` bit; re-commit is a no-op |
| [08 Evidence and settlement](08-evidence-settlement.md) | Does every planted zone settle exactly once, or are zones skipped silently? | Exactly-once for eligible zones; skips are visible in the response and persisted to `state.notices` |

## Evidence summary

- Runtime probes: 6 fixed-seed (`--seed 1`) `bun` probes under `probes/` (see [verification.md](verification.md)).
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

