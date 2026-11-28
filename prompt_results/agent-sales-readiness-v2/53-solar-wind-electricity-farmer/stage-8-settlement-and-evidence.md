# Stage 8: Settlement and evidence — The solar-wind-electricity farmer

**Stage verdict: works-with-gap.** The live tool path lands real cash, but the committed 365-day season evidence never exercises energy conversion or settlement.

## Intent from the design docs
`lat.md/scoring.md#Season orchestration` and `lat.md/enterprise-economics.md#Diversified enterprises` frame a full-season value-flow proof; the prompt asks for a fixed-seed year showing value landing in cash/receivables/NAV/standing.

## What the current source actually does
- **runtime-probed:** seed-1 scripted 365-day scenario `energy_biogas_ecosystem_credits` completes with `targetAccount:"cash"`, `targetValueFlowCents:1003150`, `terminalNavCents:35386550`, `profitCents:204150`, `ledgerBalanced:true`, but its `toolCodes` are only `settle_ecosystem_credits`, `build_digester`, `settle_biogas_revenue` — no energy tool is called.
- **committed-artifact:** lens 53 counterfactual `deltaCents:1320000`, `seed:"3"`, `metric:"nav"`; the careful hash matches lens 54, indicating a shared injected-power proxy rather than an energy-sale lane.
- **source-verified:** `src/farmbench/runner/lifecycle-drivers-environmental.ts:1381` injects the power availability factor for lens 53; `src/farmbench/engine/scoring.ts` is its only consumer.
- **runtime-probed:** the direct seed-1 dispatcher probe in stages 3/5/7 does show the value landing (+136,112 then -90,000 cash), so the mechanic is live even though the golden-season lane is a proxy.

## Probe (fixed seed)
- Command: `node --import /tmp/opencode/register.mjs /tmp/opencode/b059-year.ts`
- Seed: `1`
- Observed ledger delta: scripted year cash target 1,003,150c (biogas/ecosystem only); direct energy probe +136,112c then -90,000c
- Source symbols inspected: `src/farmbench/runner/scripted.ts#runSalesMechanicScenario`, `src/farmbench/runner/lifecycle-drivers-environmental.ts`, `src/farmbench/engine/scoring.ts`, `docs/reference/scripted-year-baseline.json`

## Fix / residual gap
See `findings-and-fixes.md` for the severity-ranked fix tied to this stage. A passing stage needs no code change; an advisory or dead stage names the live consumer that must be added.
