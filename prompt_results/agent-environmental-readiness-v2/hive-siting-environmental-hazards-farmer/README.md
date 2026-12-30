# The hive-siting-environmental-hazards farmer

Audit of `prompts/environmental-prompts/41-hive-siting-environmental-hazards-farmer.md` for agentic readiness, re-derived on 2026-12-28 from the current `lat.md/` design docs, current `src/`, and a fixed-seed (`--seed 1`) runtime probe.

## Verdict

**Ready — all 12 findings implemented and verified (2026-12-30).**

- The hazard simulation is live and non-cosmetic: a stock-route or water-point site cuts a colony's honey accumulation and hive value, the siting health debit now offsets recovery, and repositioning to `yard` clears the hazard on the next tick (`runtime-probed`).
- **Tool-surface blockers fixed**: `assess_hive_siting` accepts `siteKind`/`site_kind`/`neighbourDistanceKm`/`distanceKm`; `manage_bees place` always persists `siteKind` on the apiary seam and accepts all `HIVE_SITE_KINDS`; harvested honey lots carry an apiary `origin`, so `sell_product` accepts them.
- Hazard magnitude is calibrated (`CALIBRATED_HIVE_SITING`), derived from landscape state (`hiveSitingLandscape`), priced into drift health loss and colony recovery, and siting hazards move neighbour standing.
- Candidate site scores are observable before placement (`get_apiary_quality.candidateSites`, `get_field_status.hiveSiting`), and `ApiaryObservation` publishes `siteKind` and `sitingCode`.
- The registered `hive-siting-environmental-hazards-farmer` lens now runs the real 365-day apiary system at `yard` vs `stock_route`.

## Evidence summary

| Check | Result | Evidence |
|---|---|---|
| `assess_hive_siting {siteKind}` | `OK` — argument schema accepts candidates | `verified 2026-12-30` |
| `assess_hive_siting {}` | `OK`, site defaults to `yard` | `runtime-probed` |
| `manage_bees place site=spray_adjacent` writes `siteKind` | seam written; hazard applied next tick | `verified 2026-12-30` |
| `manage_bees place siteKind=stock_route` | hazard applied next tick | `runtime-probed` |
| `reposition site=yard` clears hazard | hazard clears next tick | `runtime-probed` |
| `driftDepositionFactor` varies with wind/distance/bearing | 0.375→0.750 downwind; 0 crosswind | `runtime-probed` |
| placement shift of drift exposure (day 118, 12.5 m/s) | yard 0.392 / near_bloom 0.759 / spray_adjacent 0.935 | `runtime-probed` |
| drift health loss scales with exposure | yard loses less health than spray-adjacent | `verified 2026-12-30` |
| hazard cuts honey over a season | day-240 honey lower at stock_route | `runtime-probed` |
| hazard cuts hive value | year-end hive value lower at stock_route | `runtime-probed` |
| habitat health hazard is lethal | sustained hazard offsets recovery; health declines | `verified 2026-12-30` |
| sell harvested honey through `sell_product` | `OK` — harvested lot carries apiary origin | `verified 2026-12-30` |
| 365-day siting profit lens | real `createApiarySystem` yard vs stock_route lens | `verified 2026-12-30` |

## Report contents

- [verification.md](verification.md) — anchors, probes, and raw evidence
- [01-orientation.md](01-orientation.md) — can the agent see candidate sites and hazards?
- [02-siting-score.md](02-siting-score.md) — `assessHiveSiting`, stock and sprayer penalties
- [03-water-and-neighbours.md](03-water-and-neighbours.md) — water points and `nearestSensitiveNeighbour`
- [04-placement-relocation.md](04-placement-relocation.md) — `place`, `reposition`, `hiveMoveStress`
- [05-drift-exposure.md](05-drift-exposure.md) — drift deposition and colony poisoning
- [06-honey-impact.md](06-honey-impact.md) — honey, colony strength and saleable honey
- [07-profit.md](07-profit.md) — does a fixed-seed year reward careful siting?
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings and exact fixes

## Design references used

- `lat.md/community-welfare.md` — neighbour standing, drift complaints, sensitive neighbours
- `lat.md/weather.md` — field weather, `driftSetbackDistanceM`, `driftDepositionFactor`
- `lat.md/compliance-trade.md` — spray constraints, setback rules, shared outlet refusals
- `lat.md/livestock.md` — apiary lifecycle, forage, honey harvest
- `lat.md/tools.md` — closed tool schemas and the fallback-arg generation

## Method

- **Evidence classes**: `doc-verified`, `source-verified`, `runtime-probed`.
- **Runtime probe**: seed `1`, opening state from `createRun({ seed: '1' })`; tool calls through `createSession`/`invokeTool`; seasonal comparison through 1,460 ticks of the real `createApiarySystem`.
- **No scored run / no model provider** was invoked.
- Probe scripts were written to `/tmp`; the report folder's `prior/` and `probes/` were not touched (neither directory exists).
