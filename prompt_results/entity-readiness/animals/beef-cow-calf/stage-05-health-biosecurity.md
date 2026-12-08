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

### BC-F01 - One age field serves the dam and the newborn (Medium -> High)

`advanceHerdGestation` returns `daysSinceBirth: 0` on a successful calving (`src/farmbench/engine/livestock-breeding.ts:331-343`), and the tick merges it into the herd. The same field is used by `cullClassForHerd` (dairy/swine/layer/ewe age logic; the beef branch is the default at `livestock-cohorts.ts:1690-1700` and does not use age) and by `weightAtAgeKg` growth (`livestock-tick.ts:549-553`). A cow that calves is therefore re-aged to zero.

**Enhancement pass - severity raised to High.** The breeding-readiness gate also reads this field (`registry-livestock-husbandry.ts:320-371`, `advanced-reproduction.ts:97-125`): with `BREEDING_WINDOWS.cow.minAgeDays = 450` and a one-day-per-Night increment (`livestock-tick.ts:998-1001`), a dam that just calved is refused re-breeding as "under-age" for about 450 days, making the advertised 343-day calving interval unreachable, and her age-derived weight collapses to the newborn curve.

- Fix: keep the dam age on `herd.ageDays` and store the newborn clock on the existing `newbornHead`/colostrum seam, or add a separate `newbornAgeDays` field.
- Positive regression: a 6-year-old cow that calves still reports its dam age for cull class and breeding readiness while the calf's colostrum window uses the newborn clock.
- Negative regression: a first-calf heifer's colostrum window still closes after 2 days, and a genuinely under-450-day heifer is still refused.

### BC-F02 - Colostrum is banked as a reserve but the missed-calf health effect is indirect (Low -> invalidated)

`giveColostrum` records `calvesMissed` and the tick applies mortality inputs through `neonatalMortality` (`livestock-tick-helpers.ts`), so a missed window feeds calf mortality rather than only a log line. No defect was found, but the linkage is via a mortality probability, not a persisted calf-health penalty, so a missed calf is not individually observable after the event.

**Enhancement pass - invalidated.** `colostrumStatus` returns `calvesMissed` (`livestock-nutrition.ts:366`) and `get_livestock_status` includes the colostrum block (`tools/registry/foundation.ts:364,418`); an un-fed-newborn alert names `give_colostrum` (`foundation.ts:477-485`), and `livestock-reserves.ts:254` lists "colostrum missed" as a cause. The missed calf is observable after the event, so the optional fix is already implemented.

- Fix (optional): none.
- Positive regression: missing the window raises the next tick's neonatal mortality input.
- Negative regression: feeding within the window leaves it at baseline.
