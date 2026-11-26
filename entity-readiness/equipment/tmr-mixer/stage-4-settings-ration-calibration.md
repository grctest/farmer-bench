# Stage 4 — Settings, ration formulation and calibration

**Stage verdict: Partially functional.** Grain-share validation and ration completeness are live on the *feed* path, but there is no mixer calibration seam, no hay/silage composition requirement, and no persisted ration setting tied to the wagon (TM-03, TM-06).

## Evidence matrix

| Check | What current source shows | Symbol (`file:line`) | Class |
|---|---|---|---|
| `CALIBRATION_KINDS` covers planter/sprayer/combine/tyres only | No mixer kind; module marked `@intentional-unwired` | `src/farmbench/engine/calibration.ts:2,35-40` | source-verified |
| `CALIBRATION_INTERVAL_DAYS` published intervals | 365/180/365/365 exactly; no TMR entry | `src/farmbench/engine/calibration.ts:55-63` | source-verified |
| `applyCalibrationConsequences` live seam | Consumes sprayer/planter/combine/tyres debits only, driven by `calibrationDays` | `src/farmbench/engine/machinery-system.ts:615-800`, `src/farmbench/engine/calibration.ts:257-269` | source-verified (defect TM-06) |
| `calibrate_equipment` schema gate | Rejects any `kind` outside `CALIBRATION_KINDS` | `src/farmbench/tools/registry/machinery-logistics.ts:41-91` | source-verified |
| Ration formulation from hay/silage/grain/mineral | `TMR_COMPONENTS` lists all four; `evaluateRation` scores them | `src/farmbench/engine/livestock-ration.ts:96-102,179-230` | source-verified |
| Complete TMR accepted as `tmr-ration` alone | `fed.has('tmr-ration')` short-circuits to `complete: true`, multiplier 1 | `src/farmbench/engine/livestock-ration.ts:194-203` | source-verified (defect TM-03) |
| `mix_tmr` validates a setting | Requires ≥2 lots, integers, lot cover, grain share 40–85%; no hay/silage/proportion/order check | `src/farmbench/tools/registry/inputs.ts:500-568` | source-verified |
| Ration-setting error persisted? | `mix_tmr` stores only a `tmr-ration` lot with total kg/value; no composition or setting seam | `src/farmbench/tools/registry/inputs.ts:591-605` | source-verified (defect TM-06) |
| Missing component cuts yield/health | `livestock-husbandry` multiplies `yieldMultiplier`/`gainMultiplier` by `outputMultiplier` | `src/farmbench/engine/livestock-husbandry.ts:201-218` | source-verified |
| Feed-audit verification | `feed_audit` reads `rationComponentsFed/Expected` and posts a flat 1,500 ¢ correction; not tied to mixer | `src/farmbench/tools/registry/scheduler.ts:820-847`, `src/farmbench/engine/verification.ts:96-98,265-280` | source-verified |

## Full trace

- **Public tool / action + exact schema.** `calibrate_equipment` (`src/farmbench/tools/registry/machinery-logistics.ts:41-91`) accepts `kind`, `machineId`, `calibrationDaysAgo`/`calibration_days_ago`; `kind` is validated against the four-value union. `mix_tmr` (`src/farmbench/tools/registry/inputs.ts:477-616`) reads `grainLotId`/`grainKg`, `proteinLotId`/`proteinKg`, `mineralLotId`/`mineralKg` — none of which are in its provider-facing schema (TM-02).
- **Registration / availability predicate.** `calibrateToolEntry` is appended once in `machineryToolEntries` (`src/farmbench/tools/registry/machinery.ts:841`); `mix_tmr` once in `inputsToolEntries`, gated on the livestock domain (`src/farmbench/tools/registry.ts:492`).
- **Handler.** `mix_tmr` collects up to three component lots, requires at least two, checks safe-integer kg and inventory cover, computes `grainShare` from `cattle-grain`/`layer-ration` only, and rejects shares outside 0.40–0.85 (`inputs.ts:486-568`). It then debits lots and mints one `tmr-ration` lot.
- **Engine mutation.** `evaluateRation` is called by the feed handler (`src/farmbench/tools/livestock/registry-livestock.ts:400`) and nightly by `livestock-husbandry.ts:204`. A completed TMR sets `fedTMRUntilDay/Year` on the herd (`registry-livestock.ts:552-602`); incomplete rations cut `yieldMultiplier` (`livestock-husbandry.ts:204-218`).
- **Scheduler / Night caller.** `applyCalibrationConsequences` runs each machinery tick (`src/farmbench/engine/machinery-system.ts:297`); calibration debits alter fuel uplift (`machinery-system.ts:464-490`). No calibration or composition check runs on the mixing path.
- **Persisted state + invariants.** `machine.calibrationDays` is an optional per-kind ordinal map (`src/farmbench/engine/state/land-state.ts:34-79`); `herd.feedLot.components` and `fedTMRUntilDay/Year` are the only persisted ration seams (`src/farmbench/engine/state/herd-state.ts:173-174`). There is no composition field on the `tmr-ration` lot.
- **Observation / alert.** `verify_field checkKind: feed_audit` can flag component gaps (`src/farmbench/tools/registry/scheduler.ts:519,820-847`), and `CALIBRATION_STATUS` notices exist (`src/farmbench/engine/machinery-system.ts:334-351`), but neither exposes a mixer-specific setting error.
- **Ledger / NAV settlement.** Calibration debits change fuel burn (`src/farmbench/engine/calibration.ts:257-269`) and therefore posted fuel cash; `mix_tmr` transfers lot value with no ledger posting (`inputs.ts:576-605`). No ration-setting error is priced.
- **Exact symbols / evidence class.** All **source-verified**; a runtime composition error affecting milk is **not re-probed**.
