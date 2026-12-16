# Stage 5 — Profit

Question: does a fixed-seed wet spell show a real work-window and yield cost versus an open outlet?

## What works

- **source-verified** the physics is priced: retention keeps the field wet, trafficability blocks work, and a late pass loses yield through the planting/growing-season windows; drainage also changes denitrification and leaching in the soil-water balance. An open outlet drains sooner, so the two arms genuinely differ.
- **source-verified** the agent can switch the outlet through a tool and pays no direct fee, so the comparison is about consequences, not price.

## Gaps

- **committed-artifact** no paired lens is published; **source-verified** no lens in
  `src/farmbench/runner/lifecycle-drivers-environmental.ts#COUNTERFACTUAL_LENSES` compares a
  controlled outlet with a free one over a wet spell. The prompt's "real work-window and yield
  cost" is inferred.
- Retention is intended to preserve water for crops in dry spells, so over a full year the closed outlet may *help*; a wet-spell-only lens would bias the answer.
- A fixed seed may not contain a saturated spell (the wet threshold is rarely reached), so the two arms can be identical.

## Fix

- Add a `drainage_retained`/`drainage_free` lens with a saturated opening transform and a full-year NAV metric, plus a wet-spell sub-window report.
