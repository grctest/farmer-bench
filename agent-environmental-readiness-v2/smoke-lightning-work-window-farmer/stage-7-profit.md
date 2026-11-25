# Stage 7 — Profit

See [README.md](README.md). This stage asks whether a fixed-seed 365-day year makes work windows consequential so ignoring them costs yield or safety.

## What works

- Work-window refusals are real dispatch outcomes, so a naive agent that tries to spray/harvest on a smoke or lightning day loses the action (and the crop-protection opportunity) rather than completing it; restricted days are common on seed 1 (182 smoke, 24 lightning).
- `assessWorkWindow` also considers trafficability, linking to the priced mud-wear/fuel seam (CHANGELOG Unreleased).
- The reference year is profitable on seeds 2–3 (+883,993 / +1,511,275 cents) and unprofitable on seed 1 (−470,673 cents) in `docs/reference/scripted-year-baseline.json`, with published flags verified against recomputed profit.

## What is broken / missing for an agent

1. **No priced consequence for ignoring a work window.** There is no unsafe-work penalty, smoke-driven yield factor, or safety cost in `engine/yield.ts`, `engine/safety.ts`, the ledger, or `scoring.ts#scoreFarmRun` attributable to a work-window verdict; the consequence is only an order being refused.
2. **No work-window scenario/driver.** `src/farmbench/runner/lifecycle-drivers.ts`/`scenario-library.ts` have no work-window id, and `ENVIRONMENTAL_LENSES` has no window arm, so no counterfactual shows a window-aware agent beating a naive one.
3. Seed 1 remains unprofitable; the prior audit's blanket unprofitability is resolved for seeds 2–3 only.

## How to fix

- Add a priced channel: e.g. a documented unsafe-work/safety incident cost when outdoor work is forced during a closed window, or a smoke-quality factor routed through `market-sale-paths.ts#qualityAdjustedPriceCents` for produce harvested under smoke.
- Add a `work_window_response` driver publishing a NAV band and asserting `NAV(window-aware) > NAV(naive)` on seed 1; keep profitability flags bidirectionally verified.
- Fix [stage 6](stage-6-scheduling-response.md) first so blocked work can actually be rescheduled and settled.
