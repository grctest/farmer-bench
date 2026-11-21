# Stage 7 — Profit

## Intended behavior

A fixed-seed 365-day orchard year should produce a positive cash or NAV return, or the status tool should correctly say the payback exceeds the horizon. `lat.md/scoring#NAV and outcomes`: `scoreFarmRun` scores opening against terminal on the policy-selected basis and always returns both bases. `lat.md/season-workflows` and `lat.md/agent-readiness` frame the horizon and the persona audits. `lat.md/validity-evidence#Baselines` notes the reference year loses ~$50k with no profitability floor.

## What works now

- `scoreFarmRun` (`src/farmbench/engine/scoring.ts:419-454`) computes `profitCents = terminal.total - opening.total` and sets `profitable: profitCents > 0`; bankruptcy forces the liquidation basis. NAV folds structures (including the block asset) via `collectRawSums`, and inventory lots via the inventory bucket (`src/farmbench/engine/scoring.ts#navAssetTotalCents`, `:465-...`).
- The payback flag is correct and now cost-aware: `get_perennial_status` sets `paybackBeyondHorizon` from `yearsToBearing > 0 || costVsRealizableValue <= 0` (`src/farmbench/tools/registry/perennial-blocks.ts:334-336`), with an explicit warning. `get_perennial_profiles` publishes `noMonetizationPath:true` for every shipped profile (`:274`), so the agent is told before committing capital that the block cannot pay back within the scored year.
- Full-season probe (seed 1, 365 days, no block): `profitCents -5,407,987`, `outcome completed`, `profitable false` - consistent with the ~$54k/yr reference loss. The orchard block is not the cause of the baseline loss.

## What is broken or missing now

- **No profitable orchard year (S-02, High).** Full-season probe (seed 1, credit-funded apple block, 365 days): `profitCents -18,880,312`, `outcome completed`, `profitable false`. The block is ~13.5m¢ worse than doing nothing. All four profiles are unaffordable from the `10,000,000¢` opening, and `request_credit` approval is disconnected from repayment capacity (`src/farmbench/engine/credit.ts#creditDecision`). This is the affordability + fixed-cost/yield calibration gap that the brief notes still requires external economic data.
- **The harvest->lot->sale loop cannot contribute within the horizon (S-01, Critical).** At scoring, `yearsToBearing:2-3` and `harvest -> NOT_BEARING`. The now-working sale path (stage 5) is unreachable without an artificially aged block. The persona's only in-season value effects are: the block asset sitting flat in NAV, care costs, and the credit carrying cost - all negative.
- **Payback warning not pushed to observation (V3-03, Low).** `buildObservation` includes care alerts but no payback field (`src/farmbench/engine/observe.ts:917`), so a text-only agent must explicitly call the perennial read tools to learn the over-horizon verdict.
- The deliberate long-payback dead end is a **finding to report**, not something to fix by changing the scoring horizon; this audit preserves that distinction.

## Exact fixes

1. (High, needs economic data) Calibrate `establishmentCostCentsPerAcre`/`yieldLbPerAcreAtBearing`/`priceCentsPerLb` in `src/farmbench/engine/perennial-blocks.ts#PERENNIAL_PROFILES` against the opening capital scale, or add starter parcels; tie `request_credit` approval to `borrowingBaseCents`/`creditDecision` so the agent is not offered an unrepayable trap. Do not invent arbitrary constants without a calibration source.
2. (Critical, product decision) Report S-01 as the deliberate boundary it is. Keep the `noMonetizationPath`/`paybackBeyondHorizon` disclosure; only add an in-season monetization path if product decides the tech tree should be playable within 365 days.
3. (Low) Add the payback alert to `src/farmbench/engine/observe.ts#buildObservation` so the over-horizon verdict reaches the agent proactively (V3-03).
4. (Info) No fix needed for `scoreFarmRun`, dual-basis NAV, or the correctness of the payback flag; all are implemented and probe-verified.
