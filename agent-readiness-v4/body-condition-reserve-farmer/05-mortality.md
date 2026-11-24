# 05 — Mortality (v4, seed 1)

**Works.** Live shortage mortality is real and fast; the v3 neglect probe (60→0 head in ~10 days) and top-up aversion remain consistent with the current tick, which still computes a nightly penalty from feed/water sufficiency plus condition and neonatal terms (`src/farmbench/engine/livestock-tick.ts:940-949,1034`).

**Still-open (F-03), slightly worsened in shape.** `src/farmbench/engine/livestock-reserves.ts#dailyMortality:188` is still published with its `causes`/condition/thermal/age model, but its only v3 caller `src/farmbench/engine/livestock.ts#mortalityCheck:149-157` now has **no callers at all** in the repository (symbol search finds only its definition). The helper is now fully dead rather than "called by a superseded wrapper". The documented model in `lat.md/nutrient-herd-detail.md#Reserves and mortality` still does not describe the live inline path. No post-v3 fix routed `updateLivestock`/the tick through `dailyMortality`.

**Agent impact.** Mortality behavior is functional but the design doc and the shipped helper misdescribe it; an agent reasoning from the doc cannot predict the live rate. Source-verified, runtime not re-probed.
