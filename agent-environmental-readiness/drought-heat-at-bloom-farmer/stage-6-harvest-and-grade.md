# Stage 6 — Harvest and grade

Does drought-depressed nectar change extractable honey and cash? **Quantity can move with weather, but drought does not depress it and grade cannot reflect drought/heat at all.** The harvest path itself is fully wired: extraction capacity, labour, grade, lot creation and ledger postings are real.

## What works

- `manage_bees action=harvest` reaches `harvestApiaryHoney` (`src/farmbench/tools/livestock/registry-apiary-harvest.ts#harvestApiaryHoney:24-315`), which is evening-gated (`:30-36`), excludes colonies committed to a pollination contract (`:37-44`), checks treatment withdrawal (`:45-67`), and requires the `honey_extracted` catalog product (`:68-81`). It mutates colony `honeyKg` (`:182-205`), appends a graded `HNY-...` inventory lot (`:257-267`), posts a balanced ledger entry for inventory value and extraction labour (`:238-252`), and updates `finance.cashCents` from the ledger (`:269-272`). [[lat.md/tool-plumbing#Bees and apiary]]
- `harvestCapacity` (`engine/apiary-quality.ts:477-509`) applies real extraction/storage ceilings; unbooked colonies split the farm defaults (`DEFAULT_EXTRACTION_CAPACITY_KG = 200`, `DEFAULT_STORAGE_CAPACITY_KG = 500`, `apiary-quality.ts:15-18`), and the tool returns `CAPACITY_EXCEEDED` with `unharvestedKg` when the pile exceeds capacity (`registry-apiary-harvest.ts:115-123,282-303`). [[lat.md/enterprise-economics#Apiary quality]]
- `extractionLabour` (`apiary-quality.ts:92-114`) prices worker-hours at `HONEY_EXTRACTION_KG_PER_WORKER_DAY = 200` (`:12`) and posts the cost; `honeyGrade` (`:45-89`) emits `A/B/C/processing` with price multipliers `1/0.9/0.72/0.4` (`:74-79`), and the tool takes the worst colony grade via `gradeMultiplier` (`registry-apiary-harvest.ts:160-181`). [[lat.md/crops#Yield and harvest]]
- Honey quantity truly reacts to the weather channel that *is* live: `updateColony` multiplies `nectarFlow` by `forageWeather` (`bees.ts:191-196`), so hot/windy/wet foraging days cut stored honey and therefore extractable kilograms. [[lat.md/livestock#Apiary]]

## What is broken or missing for an AI agent

- **F-06 — grade is caller-supplied, not weather-derived.** The tool reads `moisturePct` (default 17.5), `floralPurityPct` (default 92) and `crystallized` directly from tool arguments (`registry-apiary-harvest.ts:157-160`) and feeds them to `honeyGrade` (`:166-173,185-190`). No humidity, drought, heat or bloom condition can change honey moisture or grade. A drought-desiccated or heat-blasted season yields the same default grade A lot unless the caller volunteers different numbers. [[lat.md/enterprise-economics#Apiary quality]]
- **F-08/F-02 — the humidity/heat storage helper is orphaned.** `dryStorageSuitability` (`apiary-quality.ts:120-159`) is the one helper that consumes `tempC`, `humidityPct` and `days` and can downgrade a lot; it has no production caller. `applyClimateRegime` never changes humidity (`weather.ts:609-652,923-946`), and `forageIndex` ignores it (`apiary-quality.ts:181-215`), so even wiring the helper in would need a climate fix first.
- **F-02 — drought cannot reduce extractable honey.** Bees never see the drought event (`bees.ts:614-619`), and `forageIndex` gives zero precip the *best* rain score (`apiary-quality.ts:209-210`). A dry regime (if reachable) would leave honey gain unchanged or higher; the persona's "drought-depressed nectar → less extractable honey" expectation is not modelled.
- **F-05 — contracted colonies are withheld without compensation at harvest.** Colonies rented out are excluded from `totalHoneyKg` (`registry-apiary-harvest.ts:37-44`), so a heat- or drought-affected contract both removes honey and pays a flat fee (see [stage-5-pollination-contracts.md](stage-5-pollination-contracts.md)).
- **F-06 — the drought/heat grading band is not sourced.** `honeyGrade`'s moisture thresholds (18.6/20/22%) are calibrated constants (`apiary-quality.ts:62-79`) but there is no link from weather-driven nectar moisture to them; the bloom/forage calendar (`calibrated-livestock.ts:251-280`) feeds only the observation `inBloom` flag.

## How to fix

1. Derive `moisturePct` and `floralPurityPct` from state rather than defaulted args: carry a colony-level `nectarMoisturePct`/`forageQuality` through `updateColony` (`bees.ts:183-207`) from `forageIndex` and the drought/heat severity, and pass it into `honeyGrade` in `registry-apiary-harvest.ts:166-173`. Keep caller override only as an explicit, bounded preview. [[lat.md/tool-domains#Schema fallbacks]]
2. Call `dryStorageSuitability` (`apiary-quality.ts:120-159`) from the harvest tool with resolved weather/humidity and apply its `gradeAfterDays`/`lossPct` to the lot value, so a hot, humid, drought-stressed season writes a lower grade and lower `valueCents`.
3. After F-02 is fixed (droughtSeverity into `createApiarySystem`), assert in a seeded test that a drought-season harvest produces strictly fewer pounds and lower cash than the same seed with normal rain, with capacity and labour held constant.
4. Document the contract/honey trade-off in the `manage_bees` description (`tools/livestock/apiary.ts:38-40`) so the agent knows rented colonies reduce extractable honey.

## Evidence

Source-verified: `tools/livestock/registry-apiary-harvest.ts:24-315`; `engine/apiary-quality.ts:12,15-18,45-114,120-159,181-215,477-509`; `engine/bees.ts:183-207,463-480,614-619`; `engine/calibrated-livestock.ts:251-280`; `engine/weather.ts:609-652,923-946`. [[lat.md/enterprise-economics#Apiary quality]] [[lat.md/tool-plumbing#Bees and apiary]]
