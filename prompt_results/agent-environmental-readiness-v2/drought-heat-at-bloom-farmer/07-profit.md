# Stage 7 - Profit: does hedging drought and heat pay?

Verdict: **NOT DEMONSTRATED**. No fixed-seed 365-day run was executed
("runtime not re-probed"); this is source-derived economics.

## What the source implies

- Drought is punished: desiccation lowers forage and honey gain
  (`apiary-quality.ts` 106-110, 435; `bees.ts` 1295-1318) and sustained drought
  dearth costs health and population (`bees.ts` 1287-1341). A drought-aware
  agent that keeps water up and avoids placing hives in dearth fields protects
  colony value.
- Heat is only half-punished for the bees: the crop can be heat-killed
  (`crop-kill-gates.ts` 262-265) which collapses a pollination contract to the
  booking fee, but sub-lethal heat does not reduce pollination service or
  honey (F34-01). Hedging heat therefore pays through contract delivery risk,
  not through honey flow.
- Regime shifts are engine-driven and cannot be selected by the agent, so a
  "hedge" is limited to placement, feeding, water and contract timing.

## Why it is not demonstrated

- No deterministic 365-day bloom-apiary driver was run; the published
  reference year is a scripted crop-and-layer run, not this persona.
- The apiary severity ladder differs from the state severity (F34-02), so an
  agent reading one and settling under the other cannot reliably price a
  hedge.
- The live regime path omits ET0 uplift (F34-03), so a drought regime is less
  drying than the published regime multiplier suggests.

Verdict: the mechanics are live and directionally correct, but a reward for
hedging is **not proven**. Runtime behavior: not re-probed.
