# Stage 7 — Profit

Does a fixed-seed 365-day year reward dodging anthesis heat and shatter losses,
or are these factors cosmetic?

## What is supposed to happen

An agent that shifts planting so anthesis avoids heat, and harvests before shatter, should out-earn one that does not, on the same seed.

## What the code does

- Heat loss enters via `thermalQuality` (agronomy.ts:2013-2024).
- Shatter enters at harvest (crop-completion-harvest.ts:601).
- Revenue at the engine quote (`markets.ts#spotQuoteForLot`).

## What works

- Both factors are real multipliers, so avoiding them raises harvested bushels.
- Heat can kill a stand outright at extremes, a large profit swing.

## Gaps for an AI agent

- **Inherited High: defining grain heat thresholds are unreachable on the audit
  seeds, and profit is an injected-yield proxy.** Without a run, this audit
  cannot confirm whether a seed-1 season ever crosses 32 °C at flowering for the
  planted crop; if it does not, the heat factor is always 1 and the entire heat
  edge is cosmetic on that seed (F-02).
- No counterfactual run (heat dodged vs not) exists to attribute profit.
- The profit signal is dominated by other quality channels, so the heat/shatter
  marginal effect is hard to observe.

## Fix direction

- Add a forced-heat counterfactual and a per-channel loss report; verify at least one seed crosses the threshold so the edge is reachable.
