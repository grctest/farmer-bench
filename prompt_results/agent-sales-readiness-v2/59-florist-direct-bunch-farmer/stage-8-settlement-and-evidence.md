# Stage 8: Settlement and evidence — The florist-direct-bunch farmer

**Stage verdict: works-with-gap.** The direct two-seed probes show value landing, but the committed season lane is a priced proxy rather than a florist bunch sale.

## Intent from the design docs
`lat.md/scoring.md#Season orchestration` frames the full-season proof; the prompt requires honest/forged diffs under two fixed seeds.

## What the current source actually does
- **runtime-probed:** seed 1 and seed 2 honest sales both settle 100c/bunch, cash +400 net, labour +600, standing +1, inventory -10 bunches, `ignoredArgs:["priceCents"]`. Forged `grade` is rejected `VALIDATION_ERROR`; forged price is ignored with cash unchanged relative to the honest run.
- **committed-artifact:** lens 59 counterfactual `deltaCents:7947`, `seed:"3"`, `metric:"cash"`, `proxy:true`; `src/farmbench/runner/lifecycle-drivers-environmental.ts:1465-1471` marks it as a proxy.
- **runtime-probed:** no committed `sell_direct` florist lane exists in the scripted sales scenarios (`energy_biogas_ecosystem_credits`, `custom_hire`, `forage_byproduct_sale` only).

## Probe (fixed seed)
- Command: `node --import /tmp/opencode/register.mjs /tmp/opencode/b059-probe59-seed2.ts`
- Seed: `1 and 2`
- Observed ledger delta: honest: cash +400, labour +600, stock -10, standing +1 both seeds; proxy 7,947c (seed 3)
- Source symbols inspected: `src/farmbench/runner/lifecycle-drivers-environmental.ts`, `docs/reference/scripted-year-baseline.json`, `src/farmbench/runner/scripted.ts#SALES_MECHANIC_SCENARIOS`

## Fix / residual gap
See `findings-and-fixes.md` for the severity-ranked fix tied to this stage. A passing stage needs no code change; an advisory or dead stage names the live consumer that must be added.
