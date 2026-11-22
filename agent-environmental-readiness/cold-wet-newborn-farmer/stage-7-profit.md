# Stage 7 — Profit (does protection pay over 365 days?)

**Question:** does a fixed-seed 365-day year reward protecting young stock and punish neglect, or is neonatal protection cosmetic?

## What works

- Protection changes real economic quantities: retained `head`, nightly `mortalityRate`, `healthPct`, `yieldMultiplier` (milk/eggs) and `gainMultiplier` → `avgWeightKg`/BCS (`src/farmbench/engine/livestock-tick.ts:366-368,803-819,857-899,905-917`), all of which feed graded-product lots, sales and NAV. Microclimate, shelter and bedding cost real cash through the ledger (`registry-livestock-husbandry.ts:1148-1177`; `registry-livestock-followups.ts:811-848`; `animal-care.ts:238-252`). Livestock products settle cash through `sell_product`/processing paths ([[lat.md/tool-catalog#Field and animals]], [[lat.md/livestock-systems#Movement, processing, and reportables]]).
- Dual-basis NAV scoring and the 1460-tick clock are intact (`src/farmbench/engine/scoring.ts#scoreFarmRun`, [[lat.md/scoring#NAV and outcomes]], [[lat.md/simulation#Phase clock]]).

## What is broken or missing for an agent

- **No fixed seed is profitable.** `docs/reference/scripted-year-baseline.json` records `profitCents` −5,634,594 / −5,100,325 / −4,928,778 for seeds 1/2/3, all `profitable:false`, one harvested lot. Fixed household/rent costs and provisional yields dominate any neonatal loss the persona can prevent. `README.md:3-7` and [[lat.md/validity-evidence#Baselines]] state the shipped script is not reliably profitable and no profitability floor is enforced (`scripts/check-reference-year.ts`).
- **No cold-wet scenario, driver, or counterfactual exists.** `LifecycleDriverId` (`src/farmbench/runner/lifecycle-drivers.ts:33-48`) has no neonatal/weather-protection driver; `LIFECYCLE_DRIVERS` (`:59+`) and `DRIVER_BANDS` (`:197+`) contain no cold-wet band. There is no protection-vs-neglect A/B, so no published evidence that the strategy moves NAV in the right direction ([[lat.md/runner-scripts#Scripted farm driver]], [[lat.md/validity#Calibration and performance]]).
- **The mechanic is opt-in, so a "neglect" agent can outscore a "protection" agent by doing nothing** on the cold-wet/creep axes (F-01, F-04): no `shelterKind` → no cold-wet losses; no `creepZoneWarmed` write → no chill loss, no $20 fee. A naive agent that pays for microclimate/shelter/bedding can end up *worse off* than an idle one on a cold year, which is the opposite of the intended reward structure.
- **Losses are small relative to capital.** Even at full `exposure ≈ 1`, `newbornLossShare` caps at 0.30 (`livestock-ration.ts:978-980`) and brooder at 2%/0.8% per night (`livestock-ration.ts:535,543`), applied to a whole-herd head count but still bounded by herd size; against ~$265,860 opening NAV, a few head cannot close a $49k–$56k gap.
- **No profitability or beatability evidence for this persona.** The environmental-prompt family is "deliberately not yet run" ([[lat.md/agent-readiness#Environmental-effect prompts]]); this audit is a source-verified probe, not a scored result.

## Fix

After F-01–F-04 make the losses unavoidable and correctly scaled, add a seeded `cold_wet_newborn_response` lifecycle driver/scenario with a published score band and a protected-vs-neglect counterfactual asserting higher retained head/NAV in the protected arm on seed 1. Rebalance fixed draw/rent/yields or enforce a published profitability floor in `scripts/check-reference-year.ts` and the V-gates; add NAV reconciliation lines for neonatal losses so a protection strategy's cash effect is auditable. Do not claim the persona is profitable until a fixed seed clears the floor.

**Verdict for this stage:** protection is mechanically consequential but economically cosmetic and perversely incentivised; no fixed-seed year is profitable and no evidence shows the strategy beats neglect. See [findings-and-fixes.md](findings-and-fixes.md) F-01, F-03, F-04, F-08.
