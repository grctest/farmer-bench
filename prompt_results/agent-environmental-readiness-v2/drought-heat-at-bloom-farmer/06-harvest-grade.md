# 06 — Harvest and grade

## Scope

`manage_bees harvest`, `honeyGrade`, `harvestCapacity`; does drought-depressed
nectar change extractable honey and cash?

## What works

- **Harvest is a real state-changing extraction.** `manage_bees action=harvest`
  → `harvestApiaryHoney` (`src/farmbench/tools/livestock/registry-apiary-harvest.ts:61`)
  runs only in the `evening` phase, rejects a same-day reuse, enforces
  withdrawal and residue holds, values the lot from the catalog
  (`honey_extracted`, lb basis), charges extraction labour
  (`apiaryExtractionLabour`), mints an `HNY-…` inventory lot with grade and
  chain-audit row, and reduces the colony's `honeyKg` proportionally.
- **Probe result (seed 1, day 1 evening, 20 kg in a raw state):**
  `harvest → OK`; lot `HNY-0-1-evening-2`, `44 lb` (floored from 20 kg),
  `honeyGrade: A`, `valueCents: 22000`, `extractionLabourHours: 2`,
  `extractionLabourCents: 4336`, `capacityBound: false`. The tool returns
  `honeyGradeMultiplier: 1`.
  - `manage_bees action=grade` reported grade A from
    `honeyGradeFromHiveState`; `action=extraction` publishes the read-only
    quote with `mintsLot: false`; `action=forage_report` runs.
  - Evidence: runtime-probed.
- **Capacity and grade gates are live.** `harvestCapacity`
  (`src/farmbench/engine/apiary-quality.ts:1032`) caps the lot at
  `min(honeyKg, extractionCapacityKg, storageCapacityKg)` with defaults 200 kg
  extraction / 500 kg storage (`apiary-quality.ts:20-23`); `honeyGrade`
  (`apiary-quality.ts:179`) grades on moisture, purity, residue,
  crystallisation and smoke taint (A 1.0, B 0.9, C 0.72, processing 0.4).
- **Drought-depressed nectar reaches cash.** The honey mass is accumulated in
  `updateColony` from `nectarFlow × population × health × forageWeather`
  (`bees.ts:421-456`). The drought probe showed 0 kg gained during the event,
  so the harvested lb and payable cash both fall; the drought-depressed
  `honeyKg` is the only input to the harvest quantity.
- **Grading is state-derived.** Caller `moisturePct`/`floralPurityPct`/`smokeTaintPct`
  are ignored and echoed; `honeyGradeFromHiveState` and storage conditions
  drive the grade.

## What is broken or missing for an AI agent

1. **The readout does not expose the drought-depressed yield before harvest.**
   `get_apiary_quality.forageIndex` reads 1 during an active drought (see
   [03-nectar-desiccation.md](03-nectar-desiccation.md)), so an agent planning
   harvest timing has no portent of the reduced honey. The colony's actual
   `honeyKg` is visible, but the projected flow is not.
2. **`manage_bees action=forage_report` ignores drought** as well
   (`registry-livestock-bees-actions.ts:1587`), leaving the agent with a
   too-optimistic report.
3. **Only the evening phase is harvestable.** This is documented and consistent
   with the one-per-day limit, but it means an agent that needs to harvest on a
   wet gap must plan the phase clock; the error is a plain `VALIDATION_ERROR`
   with `requiredPhase: 'evening'` (no enabling-tool hint).
4. **The lot quantity floors to whole pounds.** `Math.floor(harvestableKg * 2.2046)`
   leaves a sub-pound remainder in the supers (observed `unharvestedKg: 0.04`
   after a 20 kg harvest); it is honest, but should be documented.
5. **No proactive alert when honey is at risk of oversupply/storage binding.**
   `resolveHoneyOversupply` exists and `harvestCapacity` reports binding, but
   there is no `apiary:capacity` alert in `apiaryAlerts`; an agent only sees
   the binding when it calls harvest/extraction.

## How to fix it

- Publish a per-colony `projectedHoneyFlowKgPerDay` in `get_apiary_quality`
  using the same `forageIndex` (with the drought fix), so harvest timing is
  informed.
- Add an `apiary:capacity` alert when `honeyKg` approaches
  `DEFAULT_EXTRACTION_CAPACITY_KG` or `DEFAULT_STORAGE_CAPACITY_KG`.
- Add `enablingTool: 'end_phase'` to the `requiredPhase` validation error from
  `harvestApiaryHoney`.
- Document the integer-pound floor in the harvest description.

## References

- `lat.md/livestock.md` — Apiary harvest, winter ration and honey storage
- `lat.md/enterprise-economics.md` — honey economics and apiary quality
- `lat.md/events-markets.md` — sale settlement and `sell_spot`
- Source: `registry-apiary-harvest.ts`, `apiary-harvest-capacity.ts`,
  `apiary-quality.ts`, `bees.ts`
