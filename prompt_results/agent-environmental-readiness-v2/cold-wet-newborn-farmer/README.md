# Cold-wet-newborn farmer readiness audit

Audit of whether cold, wet weather and neonatal protection (bedding, brooders, creep zones, mortality settlement) work end-to-end through FarmBench's public tool surface over a 365-day season. Prompt: `prompts/environmental-prompts/24-cold-wet-newborn-farmer.md`.

## Verdict

**Partially ready.** Cold-wet assessment, brooder and creep assessments are implemented and wired into the night husbandry pass, and newborn losses are settled as head loss. Two problems cap the tech tree: brooder mortality is applied to the whole herd head instead of the young cohort, and bedding freshness is computed with contradictory windows/arithmetic across the alert, view and husbandry paths. Creep warmth is herd-level, so tracked cohorts cannot express their own protection.

## Documents

| File | Stage |
|---|---|
| [01-orientation.md](01-orientation.md) | Orientation: rain/cold forecast, young-stock counts, bedding, brooder/creep inventory |
| [02-cold-wet-assessment.md](02-cold-wet-assessment.md) | `assessColdWetNewborn`, risk flags |
| [03-bedding-dry-zones.md](03-bedding-dry-zones.md) | `herdDiscipline`, bedding upkeep, risk mutation |
| [04-brooders.md](04-brooders.md) | `assessBrooder`, protection coverage, loss reduction |
| [05-creep-zones.md](05-creep-zones.md) | `assessCreepZone`, feed access and shelter |
| [06-mortality-settlement.md](06-mortality-settlement.md) | Neonatal losses versus protection in place |
| [07-profit.md](07-profit.md) | Whether protecting young stock pays |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings with file/symbol fixes |
| [verification.md](verification.md) | Verification record and residual uncertainty |

## Enhancement pass

Verdict: Partially ready -> Partially ready (unchanged after re-verification).
Counts: confirmed 5, corrected 1 (M2 citations), invalidated 0, new 2 (NEW-01 Medium brooder loss double-charged; NEW-02 Low never-bedded herd skips winter shortfall).
Runtime was not re-probed.

## Primary evidence

- Docs: `lat.md/livestock.md`, `lat.md/nutrient-herd-detail.md`, `lat.md/environmental-systems.md`, `lat.md/weather.md`, `lat.md/tool-domains.md`, `lat.md/tool-catalog.md`.
- Code: `src/farmbench/engine/livestock-ration.ts`, `src/farmbench/engine/livestock-husbandry.ts`, `src/farmbench/engine/livestock-tick.ts`, `src/farmbench/engine/livestock-depth.ts`, `src/farmbench/engine/livestock-reserves.ts`, `src/farmbench/engine/observe-views.ts`, `src/farmbench/engine/observe-alerts.ts`, `src/farmbench/tools/input-schema-fallbacks.ts`.
