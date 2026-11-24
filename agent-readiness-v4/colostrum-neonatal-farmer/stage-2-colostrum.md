# Stage 2 — Colostrum (v4, seed 1)

**Works.** `give_colostrum` is exposed (`manage_livestock` actions `colostrum`/`give_colostrum`/`feed_colostrum` → `colostrumFollowup`, `src/farmbench/tools/livestock/registry-livestock-followups.ts:726-779,1058-1060`), window-gated (`livestock-nutrition.ts:382-390`, `COLOSTRUM_WINDOW_DAYS=1` at `:26`), and mutates reserve/fed/missed state. `ColostrumStatus` now includes `newborns` (`:301,322`) and `giveColostrum` clamps `missedCalves` to `newborns - fedCalves` (`:395-396,415-416`), closing v3 CN-08.

**Fix landed (headline).** CN-01 is closed: `colostrumMortalityInputs` (`livestock-nutrition.ts:327-339`) returns `neonatalCover = calvesFed/newborns` and `newbornShare`; the Night tick (`livestock-tick.ts:945-949`) computes `neonatalMortality = newbornShare * (1 - neonatalCover) * 0.02` and adds it to the mortality sum (`:1034`); `dailyMortality` (`livestock-reserves.ts:41-43,202,243-246`) accepts the two inputs and emits a `colostrum missed` cause. Fed vs missed now changes survival on the live path.

**Still-open.** CN-07: `colostrumFollowup` (`registry-livestock-followups.ts:726-779`) posts no ledger entry and consumes no priced inventory, so administration is still free. CN-06: no window alert reaches observation.

**Agent impact.** The survival edge is now real; the cost tradeoff and the window warning are not. Source-verified, runtime not re-probed.
