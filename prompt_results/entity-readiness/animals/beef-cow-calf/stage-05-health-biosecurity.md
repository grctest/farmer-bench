# Stage 5 - Health and biosecurity: best and worst

**Verdict: Partially functional** (source-verified; not runtime-probed).

| Gate | Evidence | Class |
|---|---|---|
| Treatment/withdrawal | `src/farmbench/engine/livestock-health.ts#recordTreatment`, `#withdrawalTicksRemaining`; `livestockSaleGate` blocks calf/cull sale | source-verified |
| Disease | `src/farmbench/engine/livestock-disease.ts#advanceHerdDisease` in the Night pass | source-verified |
| Welfare | `src/farmbench/engine/livestock-welfare.ts#herdWelfare` | source-verified |
| Dystocia | `dystociaAtCalving` consumed at `src/farmbench/engine/livestock-tick.ts` (dam health penalty, calf lost, notice) | source-verified |
| Colostrum | `src/farmbench/engine/livestock-nutrition.ts#giveColostrum` + `COLOSTRUM_WINDOW_DAYS = 2`; handler `registry-livestock-followups.ts`; reserve banked by `recordHerdBirth` at calving (`livestock-tick.ts`) | source-verified |
| Vet | `src/farmbench/engine/livestock/call-vet.ts#callVetLivestock` | source-verified |

## Findings

### BC-F01 - One age field serves the dam and the newborn (Medium)

`advanceHerdGestation` returns `daysSinceBirth: 0` on a successful calving (`src/farmbench/engine/livestock-breeding.ts`), and the tick merges it into the herd. The same field is used by `cullClassForHerd` (`age >= 400` for layers; cow open/age logic) and by `weightAtAgeKg` growth starts. A cow that calves is therefore re-aged to zero, which can flip the herd to `prime` and distort growth reads.

- Fix: keep the dam age on `herd.ageDays` and store the newborn clock on the existing `newbornHead`/colostrum seam, or add a separate `newbornAgeDays` field.
- Positive regression: a 6-year-old cow that calves still reports its dam age for cull class while the calf's colostrum window uses the newborn clock.
- Negative regression: a first-calf heifer's colostrum window still closes after 2 days.

### BC-F02 - Colostrum is banked as a reserve but the missed-calf health effect is indirect (Low)

`giveColostrum` records `calvesMissed` and the tick applies mortality inputs through `neonatalMortality` (`livestock-tick-helpers.ts`), so a missed window feeds calf mortality rather than only a log line. No defect was found, but the linkage is via a mortality probability, not a persisted calf-health penalty, so a missed calf is not individually observable after the event.

- Fix (optional): persist a `calvesMissed` consequence on the herd detail readout.
- Positive regression: missing the window raises the next tick's neonatal mortality input.
- Negative regression: feeding within the window leaves it at baseline.
