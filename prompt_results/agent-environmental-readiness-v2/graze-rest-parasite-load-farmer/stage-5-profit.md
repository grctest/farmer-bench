# Stage 5 — Profit

Question: does a fixed-seed season show a real cost of heavy grazing versus rest plus
drench, with withdrawal respected at sale?

Verdict: **Partially functional.** Heavy-grazing cost is real; the "plus drench" counterfactual
is weak because drench does not reduce the driving load. Withdrawal is enforced.

## Evidence matrix

| Dimension | Evidence | Class |
| --- | --- | --- |
| Cost of load | intake/yield/gain haircut + health penalty + mortality (`livestock-tick.ts:862-945`) | source-verified |
| Loss notice | `HERD_ATTRITION` with `parasites ${parasiteLossCents}` (`livestock-tick.ts:911-925`) | source-verified |
| Daily value share | `REALIZED_LOSS_DAILY_VALUE_SHARE = 0.02` (`livestock-tick.ts:164`) | source-verified |
| Mortality share | `PARASITE_CONSEQUENCE_MORTALITY_SHARE = 0.0001` (`livestock-tick.ts:166`) | source-verified |
| Withdrawal | drench records 48-tick treatment; `checkLivestockSaleAllowed`/`withdrawalTicksRemaining` gate sale (`src/farmbench/engine/livestock-health.ts`) | source-verified |
| Drench burden relief | none on paddock load (`registry-livestock-parasites.ts:151-162`) | source-verified |
| NAV | `computeNav` (`src/farmbench/engine/scoring.ts:777`) | source-verified |

## Per-stage trace

- Heavy grazing: 7 graze days add 0.35 load; at load 1.0 the herd loses 25% of intake-based
  production, 0.3 health points/day, and 0.0001 mortality/night. The intake and health legs
  are the material ones; mortality is nearly negligible.
- Rest: rotation-rest decays load, so a rested paddock prices cheaper next bout.
- Drench: costs 1,500c (or the mustered session cost) and a withdrawal window; it does not
  lower the paddock load that sets the cost, so the profit edge of "rest plus drench" over
  "rest alone" is limited to the +2 health bump and resistance management.
- Withdrawal: sale is blocked until the 48-tick course clears, so the agent cannot drench
  and immediately sell.
- Fixed-seed arithmetic: at seed 42 the weather path is fixed, but whether a particular
  paddock is grazed is agent-driven, so no single outcome is proved. Source arithmetic can
  show the cost sign (load can only raise the haircut) but cannot prove a dispatcher path
  succeeds.
- Evidence class: source-verified; profit magnitude **not re-probed**.

## Summary

The cost of heavy grazing is a real, monotone force. The drench leg is the weak half of the
documented counterfactual (F76-1). Not runtime-probed.
