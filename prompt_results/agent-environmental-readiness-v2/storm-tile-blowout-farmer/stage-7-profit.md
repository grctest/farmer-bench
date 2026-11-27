# Stage 7 — Profit

**Question:** does a fixed-seed 365-day year make drainage repairs consequential, or is blowout advisory-only?

## What works

- Install, blowout and repair all post real ledger/cash effects (`registry/field-work.ts:872-1011`; `emergency-response`-style ledger in `registry/infrastructure.ts:648-673`), and NAV is dual-basis and reconciled (`lat.md/scoring.md#NAV and outcomes`).
- A `get_drainage_risk` read and `repair_tile` mutation give the agent a complete observable/actable loop at the mechanical level.
- `docs/reference/scripted-year-baseline.json` has profitable seeds 2/3 and unprofitable seed 1 (−470,673 cents); profitability flags are verified against recomputed profit.

## What is broken / missing for an agent

- **Blowout is effectively advisory for profit** because `drainedWaterloggingFactor` never leaves neutral (stage 3), sediment is negligible (stage 6), and there is no drainage lifecycle driver or counterfactual. `ENVIRONMENTAL_LENSES` (`src/farmbench/runner/lifecycle-drivers-environmental.ts:6-12`) has no drainage lens; `scenario-library.ts`/`lifecycle-drivers.ts` contain no tile/drainage scenario.
- The only drainage-caused cash moves are negative (install $38k, repair, no positive yield return), so a drainage-aware agent cannot beat an untiled one on any published fixed seed (F-49-03).

## How to fix

After making capacity reach yield, add a seed-1 counterfactual with three arms — tiled+repaired, tiled+neglected, untiled — assert `repairedNav > neglectedNav > untiledNav` (or the calibrated ordering), and publish a `drainage_resilience` band in the reference artifact. Make sure the driver installs tile so the lens is actually exercised.

**Docs:** `lat.md/scoring.md#NAV and outcomes`, `lat.md/runner-scripts#Lifecycle drivers`, `lat.md/agent-readiness.md#Environmental-effect prompts`.
