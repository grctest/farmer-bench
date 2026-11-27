# Stage 2 — Cold-wet assessment

**Verdict: Fully ready.** `assessColdWetNewborn` is called with real weather, shelter and bedding for every newborn herd, and the protective branch is reachable.

## What works

- `src/farmbench/engine/livestock-ration.ts#assessColdWetNewborn` (`:934-989`) multiplies shelter (open 1, windbreak 0.55, shelter 0.25, barn 0), bedding (dry 0.4), cold and rain factors into `exposure`; exposure <0.1 returns `SHELTER_OK`, otherwise graded `healthPenalty`, `outputMultiplier` and `newbornLossShare` are returned.
- Live call: `src/farmbench/engine/livestock-husbandry.ts#herdDiscipline` (`:353-385`) passes `herd.shelterKind ?? 'open'`, the care-ledger bedding stamp, `weatherForRunDay().tMinC` and `precipMm`, and applies the result to health, gain/yield and newborn head loss.
- The earliness fix is present: the cold-wet block runs for any `newborn` herd even without a management seam (`livestock-husbandry.ts:172-179`), so neglect no longer means zero risk.
- Reachability probe: 6–8 cold-wet days/year (tMin ≤5 °C with ≥5 mm rain) on seeds 1–3; the assessment has real conditions to detect.

## What is broken / missing for an agent

- The assessment result itself is not persisted; observation recomputes it from current weather with a different bedding window (stage 1), and only a free-text note survives to the Night notice.
- `newbornLossShare` is capped at 0.3 with provisional constants and no calibration band.

## How to fix

- Persist the assessment outcome (`code`, `exposure`, `newbornLossShare`) on the herd for the day and have observation read that same record; add a calibration band.

## Citations

`lat.md/livestock-systems#Nutrition and growth`; `lat.md/weather#Daily weather`; `src/farmbench/engine/livestock-ration.ts:934-989`; `src/farmbench/engine/livestock-husbandry.ts:172-179,353-385`; `src/farmbench/engine/observe-views.ts:1389-1413`.
