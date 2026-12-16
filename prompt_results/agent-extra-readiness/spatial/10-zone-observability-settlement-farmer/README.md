# Zone-observability-settlement farmer — agent-readiness audit

Lens: zonal crop lifecycle and per-zone settlement settle each planted zone exactly once under
realism. Persona: an AI agent planting and harvesting a multi-zone field through the tools and
driving the zone helpers from a bun probe at a fixed seed (no live model provider).

**Verdict: READY-WITH-GAPS.** The fanout planners enumerate each target zone once with explicit skip lines, the agronomy tick advances every zone once, and zone commits are idempotent. Zone-level engine refusals still throw `TypeError` (a harness fault at the tool boundary), and whole-field skips live only in the tool result, not in persisted notices.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Zone crop state is visible per zone. |
| 2 | Plan fanout | [02-plan-fanout.md](02-plan-fanout.md) | Deduped target list with per-zone outcome lines. |
| 3 | Mixed-field notice | [03-mixed-field-notice.md](03-mixed-field-notice.md) | Skips headlined with codes. |
| 4 | Plant | [04-plant.md](04-plant.md) | One `plantZone` per planned zone. |
| 5 | Advance | [05-advance.md](05-advance.md) | `advanceAllZones` maps every zone once. |
| 6 | Harvest | [06-harvest.md](06-harvest.md) | One `harvestZone` per planned zone. |
| 7 | Settlement | [07-settlement.md](07-settlement.md) | Commit bit makes completion idempotent. |
| 8 | Evidence and settlement | [08-evidence-settlement.md](08-evidence-settlement.md) | Exactly-once holds; notices not persisted. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact;
**runtime-probed** = executed here (none; no targeted test was indispensable);
**historical** = CHANGELOG/lat.md past change.
