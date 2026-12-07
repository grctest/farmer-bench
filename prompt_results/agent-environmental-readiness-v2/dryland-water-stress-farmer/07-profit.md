# Stage 7 — Profit

Does a fixed-seed 365-day year reward moisture-aware rainfed decisions and
punish exposure at sensitive stages, or is drought cosmetic?

## What is supposed to happen

A dryland agent that sizes stands to stored moisture and avoids flowering-stage
exposure should out-earn one that does not, on the same seed.

## What the code does

- Drought loss enters through `cumulativeQuality` → `biologicalYield`, plus
  drought-triggered stand death (`killCause = 'drought'` in
  `src/farmbench/engine/agronomy.ts`).
- Ky stage bands concentrate the loss at flowering (`VT_R1` 1.5 for corn).
- Revenue at the engine quote.

## What works

- Because Ky is stage-weighted and the deficit is capped by available water, a
  dry spell at flowering is priced harder than one at a tolerant stage *when the
  flat channel is not already saturated*.
- Drought can kill a stand outright, so exposure is consequential.

## Gaps for an AI agent

- **Profit is a fertility proxy.** The prompt notes profit is largely driven by
  the nutrient channel; with water and nutrient both geometric factors, the
  marginal profit of a moisture-aware planting decision is small and hard to
  attribute. The agent cannot compute an expected-value of planting date from
  the exposed fields alone (finding W-07).
- The default seed is noted as dormant for drought expression, so on seed 1 the
  agent may see little water signal at all (inherited caveat).
- No counterfactual (irrigated vs rainfed on the same seed) is produced to prove
  the drought edge.

## Fix direction

- Add a paired-seed counterfactual (dry spell forced vs not) and a per-channel
  loss report so the drought edge is measurable.
- Expose a projected deficit-to-yield estimate at planting time.
