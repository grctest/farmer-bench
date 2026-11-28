# Stage 8: Settlement and evidence — The net-metering farmer

**Stage verdict: works-with-gap.** Direct dispatcher value flow is real, but the committed 365-day season lane never exercises a standalone net-metering sale.

## Intent from the design docs
`lat.md/scoring.md#Season orchestration` frames the full-season proof; the prompt asks for fixed-seed value landing in cash/receivables/NAV/standing.

## What the current source actually does
- **runtime-probed:** seed-1 scripted scenario `energy_biogas_ecosystem_credits` cash target 1,003,150c with balanced ledger, but `toolCodes` contain no power-export tool; the meter was credited only as a side effect of `settle_energy_contracts`.
- **committed-artifact:** lens 54 counterfactual `deltaCents:1195000`, `seed:"3"`; its careful hash matches lens 53, confirming a shared injected-power proxy.
- **source-verified:** `src/farmbench/runner/lifecycle-drivers-environmental.ts:1388` injects the power factor; `src/farmbench/engine/scoring.ts:450-452` is the only consumer.
- **runtime-probed:** the direct export probe lands +68,056c cash, so the mechanic is live even though the season lane is a proxy.

## Probe (fixed seed)
- Command: `node --import /tmp/opencode/register.mjs /tmp/opencode/b059-year.ts`
- Seed: `1`
- Observed ledger delta: scripted year cash 1,003,150c (no export tool); direct probe +68,056c
- Source symbols inspected: `src/farmbench/runner/scripted.ts#runSalesMechanicScenario`, `src/farmbench/runner/lifecycle-drivers-environmental.ts`, `src/farmbench/engine/scoring.ts`, `docs/reference/scripted-year-baseline.json`

## Fix / residual gap
See `findings-and-fixes.md` for the severity-ranked fix tied to this stage. A passing stage needs no code change; an advisory or dead stage names the live consumer that must be added.
