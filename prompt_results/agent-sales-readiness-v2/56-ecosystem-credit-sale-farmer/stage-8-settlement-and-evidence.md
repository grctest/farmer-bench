# Stage 8: Settlement and evidence — The ecosystem-credit-sale farmer

**Stage verdict: works-with-gap.** The scripted year posts real credit cash, but the lens counterfactual is a proxy shared with the biogas lens.

## Intent from the design docs
`lat.md/scoring.md#Season orchestration` frames the full-season proof; the prompt asks for fixed-seed value landing in cash/receivables/NAV/standing.

## What the current source actually does
- **runtime-probed:** the seed-1 scripted scenario `energy_biogas_ecosystem_credits` includes `settle_ecosystem_credits` in `toolCodes` and reaches 1,003,150c cash target with a balanced ledger.
- **committed-artifact:** lenses 55 and 56 share `deltaCents:60000`, `seed:"3"`, hash `272f82...`; `src/farmbench/runner/lifecycle-drivers-environmental.ts:1400-1407` patches the same traceability value.
- **runtime-probed:** direct seed-1 probes in stages 2/3/7 show the complete enroll -> verify -> settle -> clawback loop with +630 then -1,260 cash.

## Probe (fixed seed)
- Command: `node --import /tmp/opencode/register.mjs /tmp/opencode/b059-probe56c.ts`
- Seed: `1`
- Observed ledger delta: scripted year cash 1,003,150c (mixed); direct probe +630 then -1,260
- Source symbols inspected: `src/farmbench/runner/scripted.ts#runSalesMechanicScenario`, `src/farmbench/runner/lifecycle-drivers-environmental.ts`, `docs/reference/scripted-year-baseline.json`

## Fix / residual gap
See `findings-and-fixes.md` for the severity-ranked fix tied to this stage. A passing stage needs no code change; an advisory or dead stage names the live consumer that must be added.
