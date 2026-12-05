# 75 Stage 6 — Hazard and condition interplay

Verdict: **Partially functional** (source-verified). Feed hazards are live at commit and on Night tick (prompt's refuted "no live caller" item confirmed resolved), but copper is penalised in parallel by the hazard factor on top of dose consequences (MN-03).

| Hazard | Commit-time (feed action) | Night tick | Condition/mortality effect | File:symbol |
|---|---|---|---|---|
| Mycotoxin / assay (moldy/suspect) | `feedSafetyAssay` + caller `moldRisk` escalate-only; `assessFeedHazard` → refused unless `allowHazard`, dairy productUnits zeroed on mycotoxin | active-lot probe `feedHazard(product, need/head)` → factor 2, penalty notices | health via `feedHazardHealthFactor`, mortality via tick sufficiency | `registry-livestock.ts:666-708,914-922`; `livestock-tick.ts:1385-1436`; `livestock-health.ts:256` |
| Abrupt switch | `rationChanged && transitionDays<7` stamps change clock in feedLot | `rationSwitchPenalty`/`herdDiscipline` phase penalty (lat nutrition) | gain/health debit | `registry-livestock.ts:658-665,944-949` |
| Species cross-use (non-copper) | ration completeness `forbidden` components named with enabling `action=minerals` | ration evaluation incomplete debit | output multiplier | `registry-livestock.ts:1025-1035`; `livestock-ration.ts:194-235` |
| Copper mismatch | dose path stage 4 (refused via feed unless `allowHazard`; commits via minerals) | **both** `applyNightlyCopperDose` (stamped, stage 4) **and** hazard factor: `copperMismatch` from reserve×mineral-mix → factor 4, `feedQuality*=factor`, health penalty, mortality exposure every night while feedLot+reserve persist | triple-count risk MN-03 | `livestock-tick.ts:1400-1436,1874-1888`; `livestock-depth.ts:91-129#feedHazardTrigger` (probe helper) |
| Body condition | — | `conditionDrift`/`dailyMortality` reserves path + `nextBcsHistory` (14) | BCS trend in status | `livestock-reserves.ts#conditionDrift/#dailyMortality`; `livestock-depth.ts#bcsTrend` (lat nutrient-herd-detail) |

Mineral safeguards are not bypassed by feed hazards: feed copper commits stamp the dose key and record a diagnostic (`registry-livestock.ts:992-1010`), and material-vector exposure from a hazardous lot stamps a sale-blocking episode (`979-990` → gate stage 74). Caller `moldRisk` can only escalate assay risk, never downgrade a contaminated assay (`677-682`).
