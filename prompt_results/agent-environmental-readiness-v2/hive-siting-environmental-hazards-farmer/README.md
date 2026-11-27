# Hive-siting-environmental-hazards farmer — agentic-readiness audit

**Verdict: Ready on mechanics; profitability unproven.** Stock-route, water-point and sprayer-route siting hazards are scored, exposed through a read-only `assess_hive_siting` tool, and applied to colony health, honey value and drift exposure. Repositioning is real (labour cost + move stress). However, a hazardous `siteKind` persists in the apiary seam after a move unless the caller explicitly overwrites it, so relocating to a safe placement can leave the hazard active; and only sprayer-route hazard scales with neighbour proximity.

**Lens/persona.** Score candidate sites, place/relocate hives to minimize drift and lethal hazards. Honey-only apiary, seed 1, public tools, no live provider.

## What works (source-verified)

- `apiary-quality.ts#assessHiveSiting:675` returns stock 0.25 hazard/1.5 health/day, water 0.2/1.5, sprayer 0.15×proximity/0.375 with `driftExposureFactor = proximity` (`:683-724`); `HIVE_SITE_CONSTRAINTS:615` includes all three. Runtime probe: stock 0.25, water 0.2, sprayer@1 km hazard 0.12/drift 0.8.
- Read-only tool `assess_hive_siting` is registered (`tools/registry/quotes.ts:1081-1112`) for prospective scores; `nearestSensitiveNeighbour` (`community.ts:612`) is included.
- `bees.ts:979-987` derives siting from the seam; `:1053-1055` seeds `sitingHazard`; `:1103-1123` scales nectar/forage by `(1-sitingHazard)`; `:1150-1180` debits health, applies herd hazard and emits `HIVE_*_HAZARD` notices; `:1338-1344` discounts hive value by `(1-sitingHazard)`.
- Drift: `weather.ts#driftDepositionFactor:1340` (probe: aligned bearing 0.76, opposed 0) multiplies the catalog drift roll at `bees.ts:1000-1014`.
- Placement/moves: `manageBeesPlace:58` and `manageBeesReposition:...` apply `hiveMoveStress:459` and `repositionCost:595`, charge cash, and require stand-plan briefings for paid pollination (`registry-apiary-upkeep.ts:119+`).

## What is broken or missing

1. **High** — No published fixed-seed season proving hazard-aware siting pays (`scripted-year-baseline.json:16-20`; no siting lens in `lifecycle-drivers-environmental.ts:13-19`).
2. **Medium** — Hazardous `siteKind` survives relocation: `upsertApiarySeam` merges patch over prior (`registry-apiary-upkeep.ts:111`), and `bees.ts:980-987` reads `seam.siteKind`, not `entry.placement`. Moving a hive to `yard` without passing `siteKind:'yard'` leaves stock/water/sprayer hazard active. Fix: overwrite or clear `siteKind` on place/reposition when not explicitly supplied.
3. **Medium** — Stock and water hazards are flat constants; only `spray_adjacent` uses `neighbourDistanceKm` (`apiary-quality.ts:679-682,705-714`). Fix: apply the same proximity weighting to stock/water.
4. **Low** — `get_apiary_quality` omits `sitingHazardFactor`/`driftExposureFactor` (in `ApiaryObservation:948`). Fix: add them.

## Stage documents

[1 Orientation](stage-1-orientation.md) · [2 Siting score](stage-2-siting-score.md) · [3 Water and neighbours](stage-3-water-and-neighbours.md) · [4 Placement and relocation](stage-4-placement-and-relocation.md) · [5 Drift exposure](stage-5-drift-exposure.md) · [6 Honey impact](stage-6-honey-impact.md) · [7 Profit](stage-7-profit.md) · [Findings and fixes](findings-and-fixes.md)

## Key docs / symbols

`lat.md/community-welfare.md#Community standing`, `lat.md/weather.md#Field weather`, `lat.md/compliance-trade.md#Application label checks`; `apiary-quality.ts#assessHiveSiting`, `tools/registry/quotes.ts#assess_hive_siting`, `bees.ts#createApiarySystem`, `weather.ts#driftDepositionFactor`, `community.ts#nearestSensitiveNeighbour`.

## Method / constraints

Source-first; pure-function probes via Node v26 type-stripping; no season run (Bun unavailable), no live provider, no files modified outside output folder.
