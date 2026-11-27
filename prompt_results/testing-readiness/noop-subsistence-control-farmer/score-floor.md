# Score floor

The no-op produces a reproducible, honestly negative score; the reference artifact has been regenerated and is no longer drifting.

- **R** `scoreFarmRun(openState, terminalState)` for the 1,460-tick seed-1 no-op: `profitCents:-23,097,395`, `outcome:'completed'`, `bankruptcyReason:null`; cash 9,038,311¢. The CLI no-op reported NAV 12,083,605¢ and final hash `26d5020f…`.
- **S/R** `docs/reference/scripted-year-baseline.json` now records scripted seed profits `−20,105,289 / −26,548,381 / −13,077,812` cents with `profitable:false` and opening NAV 35,181,000¢; `README.md:3–5` quotes the same numbers. `runScriptedFarmYear('1'|'2')` reproduced the committed hashes `6049230f…` / `5d97fa92…` in this audit. **STALE:** the earlier F-01 claim that the baseline and goldens fail to reproduce is no longer true for the scripted reference.
- **S** `scripts/check-reference-year.ts` checks `profitable` flags against recomputed profit and numeric NAVs; there is still no `profit > 0` floor because no seed clears one (`lat.md/scoring.md#Rankability and validity gates`, `README.md:3`). Finding NP-4 (Medium, calibration not a code defect).
- **R** the idle observation was not empty: `crewHint:true`, 8 opportunities, 1,311 notices, 4-slot opportunity projection as documented.

Verdict: the floor is negative and reproducible; do not treat the scripted driver as an AI or profitability result.
