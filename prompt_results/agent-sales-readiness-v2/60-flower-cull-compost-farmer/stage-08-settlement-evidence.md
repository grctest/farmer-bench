# Stage 8 - Settlement and evidence

Does a fixed-seed 365-day year show value landing in cash, receivables, NAV or buyer standing, or is
the mechanic cosmetic?

## Gate verdict

**Not verifiable at runtime.** The committed evidence for prompt 60 is an explicitly marked priced
proxy.

## Evidence matrix

| Trace item | Finding | Source symbol | Evidence |
|---|---|---|---|
| Cull refusal | zero cash at ordinary outlets | `src/farmbench/engine/market-sale-paths.ts:595-613`; `src/farmbench/engine/food-safety.ts:480-489` | source-verified |
| Disposal cost | real cash loss 25c/bunch | `src/farmbench/engine/flower-enterprise.ts:38`, `:470` | source-verified |
| Donation standing | blocked | `food-safety.ts:904-919` | source-verified |
| Reference lens 60 | `proxyLens(marketLens('60-flower-cull-compost-farmer', 'flower cull disposal avoidance (priced proxy)', 460, 300))` | `src/farmbench/runner/lifecycle-drivers-environmental.ts:1560-1567` | source-verified |
| 365-day probe | not run | - | not re-probed |

## What works

- Source shows cull cannot mint cash or standing; disposal is a real loss.

## What is broken

- The reference arm is a proxy (460 vs 300 market price), not a cull-routing or compost run, so it
  does not evidence the boundary end-to-end.

## Fix

Add a non-proxy arm that harvests, grades cull, disposes or composts, and asserts cash, NAV and
standing on seed 42.
