# Stage 5 — Profit

Question: does a blight year settle a worse price once, with a fixed-seed counterfactual showing the protected field earns more?

## What works

- **source-verified** blight pressure lowers quality, which lowers yield/grade, and the timing adjustment lowers value factor or forces sample grade; all reach the lot and settle at the outlets through the canonical discount table once.
- **source-verified** the protectant costs cash and machine hours, so the comparison is real: a timely spray can be worth its cost when pressure is high.

## Gaps

- **committed-artifact** no paired lens is published; **source-verified** no lens in
  `src/farmbench/runner/lifecycle-drivers-environmental.ts#COUNTERFACTUAL_LENSES` compares a
  sprayed potato field with an unsprayed one. The prompt's "[Medium-High]" caveat holds.
- Because sprays do not reduce pressure, the only spray benefit is the timing factor; a well-timed spray on a high-pressure year earns less than the pressure suggests.
- A fixed seed's weather decides pressure; one seed proves little.

## Fix

- Add a `potato_sprayed`/`potato_unsprayed` lens with a forced wet-canopy window, a multi-week horizon and a NAV metric; publish pressure, quality, grade and value deltas.
