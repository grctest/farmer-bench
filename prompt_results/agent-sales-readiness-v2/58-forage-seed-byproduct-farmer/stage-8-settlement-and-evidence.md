# Stage 8: Settlement and evidence — The forage-seed-byproduct farmer

**Stage verdict: works-with-gap.** The committed 365-day lane sells hay but never orders an RFV test, so RFV sensitivity is unproven in season evidence.

## Intent from the design docs
`lat.md/scoring.md#Season orchestration` frames the full-season proof; the prompt asks for fixed-seed value landing in cash/receivables/NAV/standing.

## What the current source actually does
- **runtime-probed:** seed-1 scripted scenario `forage_byproduct_sale` -> `targetAccount:"cash"`, `targetValueFlowCents:1800`, `terminalNavCents:35182800`, `profitCents:-8200`, `ledgerBalanced:true`; its only `toolCodes` entry is `sell_forage` (no `manage_forage action:"test"`).
- **committed-artifact:** lens 58 counterfactual `deltaCents:55910`, `seed:"3"`, `metric:"cash"`; `src/farmbench/runner/lifecycle-drivers-environmental.ts:1425-1434` injects a lot value/grade rather than an RFV test.
- **runtime-probed:** the direct dispatcher probe did demonstrate RFV 80 -> 14c/kg and RFV 130 -> 22c/kg, so the mechanic is live even though the season lane omits it.

## Probe (fixed seed)
- Command: `node --import /tmp/opencode/register.mjs /tmp/opencode/b059-year.ts`
- Seed: `1`
- Observed ledger delta: scripted year cash 1,800 (no RFV test); direct probe cash +3,600 with RFV effect
- Source symbols inspected: `src/farmbench/runner/scripted.ts#runSalesMechanicScenario`, `src/farmbench/runner/lifecycle-drivers-environmental.ts`, `src/farmbench/engine/forage.ts#testForageLot`, `docs/reference/scripted-year-baseline.json`

## Fix / residual gap
See `findings-and-fixes.md` for the severity-ranked fix tied to this stage. A passing stage needs no code change; an advisory or dead stage names the live consumer that must be added.
