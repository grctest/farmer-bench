# Stage 6 — Hazards (ration / FCR)

**Stage verdict:** Partially functional.

**Scope:** `manage_livestock action=feed` with `moldRisk`, `minerals` and `set_mineral_deficiencies`; contaminated feed, mineral correction, copper toxicity, treatment records and withdrawal; authoritative gates on every live-animal and product sale outlet.

## Evidence chain

| Link | Current symbol / entry | Evidence | Notes |
|---|---|---|---|
| Registry + phase | `src/farmbench/tools/livestock/livestock.ts#livestockToolEntries`, `src/farmbench/tools/livestock/registry-livestock-followups.ts` (`set_mineral_deficiencies` at 1055) | source-verified | M/A/E actions. |
| Provider schema / aliases | `src/farmbench/tools/input-schema-fallbacks.ts` (`moldRisk`, `deficiencies`) | source-verified | Keys exposed. |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool` | source-verified | Routes feed and followups. |
| Handler | `src/farmbench/tools/livestock/registry-livestock.ts#feedLivestock` (397–405), `src/farmbench/tools/livestock/registry-livestock-followups.ts` (544–561) | source-verified | `assessFeedHazard` + mineral/copper calls. |
| Engine mutation | `src/farmbench/engine/livestock-ration.ts#assessFeedHazard` (261), `src/farmbench/engine/livestock-nutrition.ts#supplementMinerals`, `#assessCopperPoisoning`, `#applyCopperPoisoning`, `#mineralBalancingDose` (240) | source-verified | Hazard penalty/dump; copper path has callers. |
| Scheduler / Night caller | `src/farmbench/engine/livestock-tick.ts` (852), `src/farmbench/engine/livestock-health.ts#feedHazardHealthFactor` (146) | source-verified | `feedHazardHealthFactor` applied on hazardous lots. |
| Persisted state / invariants | `src/farmbench/engine/livestock-nutrition.ts#COPPER_TOXICITY_WITHDRAWAL_DAYS`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | source-verified | Withdrawal ticks bounded. |
| Observation | `src/farmbench/engine/observe-alerts.ts` (1236–1264) | source-verified | Deficiency and copper risk alerts name `supplement_minerals`/`assess_copper_risk`. |
| Ledger / NAV / scoring | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`, `src/farmbench/engine/scoring.ts` | source-verified | Sale gate gates cash on withdrawal/quarantine. |

## Positive path

`assessFeedHazard` returns a health penalty, value factor and code; the feed handler applies the health hit and dumps dairy product units on a mycotoxin hit (registry-livestock.ts:397–405,476–485), while `feedHazardHealthFactor` is applied on hazardous lots in the tick (livestock-tick.ts:852). Mineral/copper followups call `supplementMinerals`/`assessCopperPoisoning`/`applyCopperPoisoning` with live callers; `livestockSaleGate` gates withdrawal on sale outlets.

## Negative / guard path

`src/farmbench/engine/livestock-depth.ts#feedHazard` recognizes only four legacy ingredient strings (`nitrate-rich forage`, `moldy grain`, `whole cottonseed`, `urea`); catalog feed SKUs such as `cattle-grain` return `hazardous:false, note:'Unknown ingredient'`, so the ingredient-name hazard path is catalog-blind. `mineralBalancingDose` (livestock-nutrition.ts:240) is exported with no production caller — advisory only.

## Findings

- RF-03 (Medium): catalog-blind `feedHazard` ingredient table — [findings-and-fixes.md](findings-and-fixes.md).
- RF-06 (Low): `mineralBalancingDose` advisory-only — [findings-and-fixes.md](findings-and-fixes.md).
