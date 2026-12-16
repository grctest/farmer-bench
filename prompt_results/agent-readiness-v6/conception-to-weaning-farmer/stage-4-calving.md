# Stage 4 — Calving

**Verdict: fully functional.** Dystocia risk is state-derived at the calving tick, the assist window is enforced, and assist fees/records settle.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `manage_livestock action=assist_birth` methods `jack|vet|section` | source-verified |
| Reachable | pass | assist only inside the final-week window (`breeding.daysBred < gestationDays - 7` refuses, `registry-livestock-husbandry.ts:781`) | source-verified |
| Executed | pass | `dystociaAtCalving` (`livestock-husbandry.ts:624`) rolls at every calving with sire weight or a dam-side fallback (`livestock-tick.ts:1007-1020`, `herdWithDamSideWeight`) | source-verified |
| Effective | pass | seeded roll; calf loss and dam health penalty persisted; assist methods apply fees and records | source-verified |
| Observable | pass | `DYSTOCIA` notice at Night; calving forecast alert 14 days out | source-verified |
| Settled/durable | pass | birth/death movement rows; herd value once | source-verified |

## Trace

- Engine: `dystociaRisk` (`livestock-ration.ts:594`), `dystociaAtCalving` (`livestock-husbandry.ts:624`), `damSideDystociaRisk` (`care.ts`), `herdWithDamSideWeight` (`livestock-tick.ts:706`).
- Tool: `assistBirthLivestock` (`registry-livestock-husbandry.ts`).
- Persisted state: `breedingInputs.sireBirthWeightKg`, `avgWeightKg`, dam health, calf records.
- Observation: `DYSTOCIA` notice with `uniqueNoticeId`.
- Ledger/NAV: vet/section fees; herd head and value.
- Symbols: `DAM_WEIGHT_DEFAULTS`, `defaultSireBirthWeightKg`.

## Notes

Unassisted calving uses the same persisted inputs as the assist path: sire weight from catalog EPD or the published default, dam-side risk when no sire weight exists, dam weight from the herd or species default. Caller-supplied sire weights are ignored. The assist window alert is the calving forecast (14 days) which precedes the 7-day assist window, so the agent sees the event before the window opens.
