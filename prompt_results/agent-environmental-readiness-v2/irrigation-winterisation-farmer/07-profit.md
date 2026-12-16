# Stage 7 — Profit

Question: does a fixed-seed year reward timely close-out and punish neglect?

## What works

- **source-verified** the asymmetry is priced: 6,000c to winterise vs. 65,000c repair plus 21 days without irrigation. On a fixed seed with a post-day-280 freeze, neglect is clearly worse.
- **source-verified** the burst also disables irrigation during a potentially important period, so the yield consequence is real through the existing water-stress path.

## Gaps

- **committed-artifact** the prompt notes no paired priced lens; **source-verified** no lens in
  `src/farmbench/runner/lifecycle-drivers-environmental.ts#COUNTERFACTUAL_LENSES` pairs
  "winterised" vs "left open" irrigation systems. The claimed reward is inferred from constants, not measured.
- A freeze may not occur after day 280 on every seed, so the neglect arm might not burst; a lens must force `coldSnap`.
- Because the repair is flat, a small pivot and a large one have the same economics.

## Fix

- Add a `pipe_winterised`/`pipe_left_open` lens with a forced freezing night after day 280, a multi-day horizon and a NAV metric; publish repair cash, irrigation days lost and yield deltas.
