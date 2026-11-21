# Stage 7 — Profit (does establishment pay over a fixed-seed 365-day year?)

## Intended behavior

The benchmark's own README states that the shipped scripted driver is not reliably profitable across fixed seeds and that crop quality/yield factors are partial and uncalibrated (`README.md:3-7`). `lat.md/agent-readiness#Post-v2 remediation pass` records that fixed-cost/yield calibration remains open. For this persona the question is narrower: even if every acre emerges perfectly, does establishment move the year's profit, or is it cosmetic?

## What works now (probe-confirmed)

- The causal chain exists end to end: establishment arguments → `yieldPotentialPerAcre` at settlement (`src/farmbench/engine/crop-completion.ts:506-580`) → lower `growingCropValueCents` for thin stands (`src/farmbench/engine/crop-valuation.ts#growingCropValueCents`, probe 3,830c vs 1,340c) → lower harvest bushels from `yieldPotentialPerAcre × cumulativeQuality` (`crop-completion.ts:722-725`) → lower sale value. A thin stand is genuinely punished in physical output, and seed cost is charged up front (`registry-work-order-planting.ts:775-812`).
- The mechanics are deterministic and seed-addressed, so a fixed seed gives comparable establishment outcomes across replays.

## What is broken or missing now

1. **No profitable season at fixed seed 1 (still-open, Critical — SB-09).** `docs/reference/scripted-year-baseline.json` reports seed 1: opening NAV 26,586,000c, terminal 20,951,406c, **profit −5,634,594c (−$56,345.94)**, `profitable: false`. Seeds 2 and 3 also lose ~$49–51k. Perfect establishment cannot clear the fixed-cost/household wall; this is the same external-data gap recorded for every persona in `lat.md/agent-readiness`, not a wiring bug. Fix requires external economic calibration (fixed costs, yield/price levels) or an explicit profitability floor — not an arbitrary constant.
2. **Other uncalibrated factors swamp the establishment signal.** Water/nitrogen/heat/pest quality, moisture dockage, and harvest loss still dominate final settlement (`src/farmbench/engine/crop-completion.ts:722-754`), so a single-season A/B cannot isolate the establishment ROI. The persona can prove its stand is worth more (stage 6) but not that it turns the year profitable.
3. **No establishment-specific feedback loop at season end.** No tool reports "establishment saved/lost X" versus a baseline; the agent must infer from `get_nav_breakdown` and harvest lots. Fix: add a season-summary line attributing yield variance to establishment factors, or at minimum document the limitation in `get_crop_guide`.

## Exact fixes

- External/product decision (not locally implementable with sound numbers): recalibrate fixed costs and yield/price calibration so a competent crop plan can clear the wall; see `lat.md/agent-readiness#Post-v2 remediation pass` and `docs/reference/scripted-year-baseline.json`.
- Low-cost observability fix: in `src/farmbench/tools/registry/observability.ts#getCropGuide`, add a `profitability` note stating that establishment is priced into yield but current fixed costs keep every reference seed unprofitable, so agents do not interpret a losing NAV as an establishment failure.
- Verification fix: add a regression probe comparing harvest lots for neutral versus thin stands on the same seed to lock in the "thin stands produce fewer bushels" contract.

## Verdict

Stand establishment is **live and consequential** at the field level: the right inputs really change settled yield, stand value, and harvest output. It is **not yet a profitable strategy** at the season level, and it is **not agent-verifiable** because the key inputs and outcomes are not exposed. Closing SB-01 through SB-07 makes the edge playable and observable; SB-09 needs external economic data.
