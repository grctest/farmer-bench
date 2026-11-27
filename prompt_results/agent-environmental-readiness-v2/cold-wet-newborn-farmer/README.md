# Audit: The cold-wet-newborn farmer

## Verdict

**Partially ready.** Cold-wet exposure, brooder and creep assessments are real and wired into the Night herd tick with genuine neonatal head losses and condition effects. The public read surfaces disagree on the bedding-dry window (2 days vs the engine's 7), the brooder/creep branches are species- and calving-gated in ways the tool descriptions do not make clear, and the cold-wet warning can be truncated before the agent sees it.

- **Lens:** cold, wet weather and neonatal losses; dry bedding, brooders and creep zones protecting young stock.
- **Method:** source-first. Root `README.md`, non-test `lat.md/` docs, then every cited symbol. **Runtime-probed: none** (`bun` unavailable); claims **source-verified**.
- **Scope:** neonatal protection only; adult heat load, winter rationing beyond newborns, breeding/genetics and marketing excluded.

## Stage documents

| Stage | Doc | Verdict |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Works (bedding mismatch) |
| 2. Cold-wet assessment | [stage-2-cold-wet-assessment.md](stage-2-cold-wet-assessment.md) | Works |
| 3. Bedding and dry zones | [stage-3-bedding-and-dry-zones.md](stage-3-bedding-and-dry-zones.md) | Partial |
| 4. Brooders | [stage-4-brooders.md](stage-4-brooders.md) | Partial |
| 5. Creep zones | [stage-5-creep-zones.md](stage-5-creep-zones.md) | Partial |
| 6. Mortality settlement | [stage-6-mortality-settlement.md](stage-6-mortality-settlement.md) | Works |
| 7. Profit | [stage-7-profit.md](stage-7-profit.md) | Unproven |

## Primary evidence

- Design: `lat.md/livestock#Herds`, `lat.md/nutrient-herd-detail#Body condition and hazards` and `#Reserves and mortality`, `lat.md/environmental-systems`, `lat.md/weather#Daily weather`, `lat.md/tool-domains`, `lat.md/tool-catalog`.
- Engine: `src/farmbench/engine/livestock-ration.ts#assessColdWetNewborn` (:1063), `#assessBrooder` (:582), `#assessCreepZone` (:620); `src/farmbench/engine/livestock-husbandry.ts#herdDiscipline` (:156); `src/farmbench/engine/livestock-tick.ts` (:706-747); `src/farmbench/engine/livestock-depth.ts#bodyConditionScore` (:18).
- Tools: `manage_livestock` microclimate actions (`src/farmbench/tools/livestock/livestock.ts:85-90`), `perform_animal_care` bedding duty (`src/farmbench/tools/registry/animal-care.ts:308`), `get_herd_status` (`foundation.ts:112`).

Full ranked findings and exact fixes: [findings-and-fixes.md](findings-and-fixes.md).
