# Stage 8: Settlement and evidence — The custom-hire farmer

**Stage verdict: works-with-gap.** The 365-day lane posts wage-only cash and never exercises a custom-work offer or work-order evidence.

## Intent from the design docs
`lat.md/scoring.md#Season orchestration` frames the full-season proof; the prompt asks for fixed-seed value landing in cash/receivables/NAV/standing.

## What the current source actually does
- **runtime-probed:** seed-1 scripted scenario `custom_hire` -> `targetAccount:"cash"`, `targetValueFlowCents:6000`, `terminalNavCents:35187000`, `profitCents:6000`, `ledgerBalanced:true`; its only `toolCodes` entry is `record_ancillary_income`, matching a wage-only call.
- **committed-artifact:** lens 57 counterfactual `deltaCents:5000`, `seed:"3"`, `metric:"cash"` — a wage-only patch, not an offered custom job.
- **source-verified:** `src/farmbench/runner/lifecycle-drivers-environmental.ts:1408-1423` supplies the wage-only lane; the newer `quote_custom_job`/`accept_custom_job` seam at `src/farmbench/tools/registry/market-channels.ts:1082,1098` is not exercised.

## Probe (fixed seed)
- Command: `node --import /tmp/opencode/register.mjs /tmp/opencode/b059-year.ts`
- Seed: `1`
- Observed ledger delta: scripted year cash 6,000 wage-only; lens proxy 5,000 (seed 3)
- Source symbols inspected: `src/farmbench/runner/scripted.ts#runSalesMechanicScenario`, `src/farmbench/runner/lifecycle-drivers-environmental.ts`, `docs/reference/scripted-year-baseline.json`

## Fix / residual gap
See `findings-and-fixes.md` for the severity-ranked fix tied to this stage. A passing stage needs no code change; an advisory or dead stage names the live consumer that must be added.
