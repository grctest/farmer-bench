# Stage 8: Settlement and evidence — The flower-cull-compost farmer

**Stage verdict: works-with-gap.** No cull cash is minted on the live path, but the committed season lane is a priced proxy and the required two-seed rejection diff was not part of it.

## Intent from the design docs
`lat.md/scoring.md#Season orchestration` frames the full-season proof; the prompt requires honest/forged diffs under two fixed seeds.

## What the current source actually does
- **runtime-probed:** seed-1 forged cull-sale and cull-donation probes leave cash, receivables, NAV and standing unchanged; the sales probe names `UNACCEPTED_GRADE`, the donation probe is misclassified as `HARNESS_ERROR`.
- **committed-artifact:** lens 60 counterfactual `deltaCents:15960`, `seed:"3"`, `metric:"cash"`, `proxy:true`; its control hash matches lens 59, indicating a shared priced proxy.
- **source-verified:** `src/farmbench/runner/lifecycle-drivers-environmental.ts` supplies the proxy; no scripted sales scenario exercises cull disposal.

## Probe (fixed seed)
- Command: `node --import /tmp/opencode/register.mjs /tmp/opencode/b059-probe60b.ts`
- Seed: `1`
- Observed ledger delta: cash 0 for both forged probes; proxy 15,960c (seed 3)
- Source symbols inspected: `src/farmbench/runner/lifecycle-drivers-environmental.ts`, `docs/reference/scripted-year-baseline.json`, `src/farmbench/runner/scripted.ts#SALES_MECHANIC_SCENARIOS`

## Fix / residual gap
See `findings-and-fixes.md` for the severity-ranked fix tied to this stage. A passing stage needs no code change; an advisory or dead stage names the live consumer that must be added.
