# Stage 7 — Profit

**Verdict: Gate is consequential; season reward is a proxy.**

## Design intent

A fixed-seed 365-day year should cost yield or safety when work windows are ignored.

## What works

- [runtime-probed] Seed 1 has 182 smoke-restricted days and 24 lightning days, so any spray/harvest plan that ignores the gate loses real work days.
- [committed-artifact] `runner/lifecycle-drivers-environmental.ts:788-793` registers a `smoke-lightning-work-window-farmer` counterfactual lens ('open-window' vs 'window-lost').

## What is broken or missing for the agent

- [committed-artifact] That lens uses `cropLens(..., 160, 70, ...)` fixed yields (`:444-453`), not a gated-vs-ignored paired run; there is no asserted yield/safety delta attributable to the window itself.
- [source-verified] Because outdoor/crew order creation is ungated (H1), an agent can ignore smoke entirely for non-spray tasks with no penalty.

## How to fix

- Gate outdoor orders, then derive the counterfactual from paired runs that differ only in window compliance and assert the cost.

## Renewal (current source)

Stage is only partially functional: `lifecycle-drivers-environmental.ts:788-793` still registers a `cropLens(..., 160, 70, ...)` fixed-yield pair rather than a gated-vs-ignored run, and outdoor/crew orders bypass the gate (F1), so an agent can ignore smoke for non-spray work with no penalty.
