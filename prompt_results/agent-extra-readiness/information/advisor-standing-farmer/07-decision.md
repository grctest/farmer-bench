# Stage 7 — Decision

**Question:** does reweighted advice change a real `plant_field` or `spray_field` work order?

## What works

- A separate advice path does reach settlement: paid price advice flows through `adviceSaleDecision`/`sell_spot` (`lat.md/marketing-channels.md#Advice-led spot decisions`). Source-shaped advice is weighted by published source accuracy/bias/conflict through `adviceQualityMultiplier` (`info-network.ts`). **[source-verified]**

## What is broken / missing

- Standing-derived weighting has no such consumer: it changes only the `advisorAdvice` text, and no `plant_field`/`spray_field` work order reads `standingWeight`. **[source-verified]**
- No standing-variation probe was run (bun unavailable), so no band-dependent decision delta is demonstrated. **[source-verified]**

## How to fix

- After F1/F3, add a consumer that applies `appliedWeighting` to a concrete plant/spray recommendation and records the basis on the work order so `get_field_status` shows a band-dependent decision at `--seed 1`.
