# Stage 8: Settlement and evidence — The biogas-revenue farmer

**Stage verdict: works-with-gap.** The 365-day lane posts biogas cash, but its lens counterfactual is a proxy shared with the ecosystem-credit lens.

## Intent from the design docs
`lat.md/scoring.md#Season orchestration` frames the full-season proof; the prompt asks for fixed-seed value landing in cash/receivables/NAV/standing.

## What the current source actually does
- **runtime-probed:** seed-1 scripted scenario `energy_biogas_ecosystem_credits` -> `targetAccount:"cash"`, `targetValueFlowCents:1003150`, `terminalNavCents:35386550`, `profitCents:204150`, `ledgerBalanced:true`; `toolCodes` include `build_digester` and `settle_biogas_revenue`, so value flow is real.
- **committed-artifact:** lenses 55 and 56 have identical `deltaCents:60000`, `seed:"3"`, `carefulHash:"272f82..."` — a shared traceability proxy rather than a digester-specific bid.
- **source-verified:** `src/farmbench/runner/lifecycle-drivers-environmental.ts:1392-1407` patches the same traceability value for both lenses.

## Probe (fixed seed)
- Command: `node --import /tmp/opencode/register.mjs /tmp/opencode/b059-year.ts`
- Seed: `1`
- Observed ledger delta: scripted year cash 1,003,150c; lens proxy delta 60,000c (seed 3)
- Source symbols inspected: `src/farmbench/runner/scripted.ts#runSalesMechanicScenario`, `src/farmbench/runner/lifecycle-drivers-environmental.ts`, `docs/reference/scripted-year-baseline.json`

## Fix / residual gap
See `findings-and-fixes.md` for the severity-ranked fix tied to this stage. A passing stage needs no code change; an advisory or dead stage names the live consumer that must be added.
