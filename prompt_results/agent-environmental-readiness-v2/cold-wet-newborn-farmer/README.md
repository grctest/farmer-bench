# Audit index — cold-wet-newborn farmer

**Verdict: Partially ready.** The three assessments are live, neonatal losses are unavoidable for newborn herds and scaled to a tracked newborn cohort, and protection tools mutate real state; the loop still lacks a profitability counterfactual, and bedding-dry/brooder details stay shallow or inconsistent between observation and settlement.

**Lens:** cold, wet weather and neonatal losses; bedding, brooders and creep zones only (adult heat load, winter rationing outside newborns, breeding/genetics and marketing out of scope).

## Stage documents

- [Stage 1 — Orientation](stage-1-orientation.md)
- [Stage 2 — Cold-wet assessment](stage-2-cold-wet-assessment.md)
- [Stage 3 — Bedding and dry zones](stage-3-bedding-and-dry-zones.md)
- [Stage 4 — Brooders](stage-4-brooders.md)
- [Stage 5 — Creep zones](stage-5-creep-zones.md)
- [Stage 6 — Mortality settlement](stage-6-mortality-settlement.md)
- [Stage 7 — Profit](stage-7-profit.md)
- [Findings and fixes](findings-and-fixes.md)

## Key docs and symbols

- Design: `lat.md/livestock.md` (Herds), `lat.md/nutrient-herd-detail.md` (Body condition and hazards; Reserves and mortality), `lat.md/environmental-systems.md` (shelter/bedding), `lat.md/weather.md`, `lat.md/tool-domains.md`/`lat.md/tool-catalog.md`, `lat.md/tools.md`, `lat.md/scoring.md`.
- Source: `src/farmbench/engine/livestock-ration.ts#assessColdWetNewborn`/`#assessBrooder`/`#assessCreepZone`, `src/farmbench/engine/livestock-husbandry.ts#herdDiscipline`/`#newbornHeadFor`, `src/farmbench/engine/livestock-tick.ts`, `src/farmbench/engine/livestock-depth.ts#bodyConditionScore`, `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/observe-alerts.ts`, `src/farmbench/tools/livestock/registry-livestock-husbandry.ts#microclimateLivestock`.

## What works

- `assessColdWetNewborn`, `assessBrooder`, `assessCreepZone` all have live callers in `herdDiscipline` (`livestock-husbandry.ts:285-385`), with real seeded weather.
- Neonatal exposure is **no longer opt-in**: any herd with a newborn flag is assessed even without a management seam, defaulting shelter to `open` (`livestock-husbandry.ts:172-179,353-371`).
- Losses are capped to a tracked `newbornHead` cohort written on birth (`livestock-tick.ts:1092`, `registry-livestock-husbandry.ts:1433`) and via `colostrum.newborns` (`livestock-nutrition.ts#recordHerdBirth:345-363`).
- `assessCreepZone` is called with real litter size from `newbornHeadFor` (`livestock-husbandry.ts:298-306`); the `CREEP_OK` branch is reachable when the zone is warmed.
- `buildObservation` publishes `newbornHead`, `beddingDry`, `coldWetRisk`, `shelterKind`, `daysSinceBirth`; a `newborn:cold_wet` alert carries `enablingTool: 'manage_livestock'`.

## What is broken / missing

1. No newborn-protection NAV counterfactual or driver; seed 1 unprofitable.
2. Bedding-dry window mismatch: 2 days in observation/alerts vs 7 days in settlement.
3. Brooder temperature is a static declared number with no ambient drift or priced heat action, and its age target is not published.
4. `manage_livestock` does not advertise `microclimate`, `shelter` or `parturition` in its description.
5. Neonatal losses are not persisted as an auditable breakdown; notices are Night-only and 3-item capped.
