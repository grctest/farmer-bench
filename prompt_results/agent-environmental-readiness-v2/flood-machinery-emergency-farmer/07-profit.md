# Stage 7 — Profit

Question: does a fixed-seed year reward mitigation and punish neglect?

## What works

- **source-verified** both sides are priced: responding costs 2,500–3,500c per action, while an overdue incident posts 22,000c (times the uncontained share) and flood exposure writes down machines and structures. On a fixed seed the difference between responding and ignoring is real.
- **source-verified** damage reaches NAV, so the year-end mark carries the consequence.

## Gaps

- **committed-artifact** the prompt notes a 1-day condition proxy lens; **source-verified** no
  lens in `src/farmbench/runner/lifecycle-drivers-environmental.ts#COUNTERFACTUAL_LENSES`
  pairs "respond" vs "ignore" for a flood incident. Whether paying for all three actions beats
  eating the loss is not demonstrated.
- Flood is probabilistic (1-in-12.5), so a fixed seed may never flood; a lens must arm the
  event.
- Because exposure is one night and the loss one-shot, mitigation's benefit is capped, which
  weakens the reward claim.

## Fix

- Add a `flood_respond`/`flood_ignore` lens with an armed flood event, a multi-night horizon
  and a NAV metric; publish action costs, exposure write-downs and posted losses.
