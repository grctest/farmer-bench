# Stage 5 — Replant execution

Does a replant work order actually charge second seed and labour and open a fresh stand with new window effects?

## What works

- The planting tool accepts `replant: true` and permits planting over an occupied field only when `stage === 'failed'` or `replantRecommended` (`src/farmbench/tools/registry-work-order-planting.ts:757-770`). Without the flag it refuses with `REPLANT_REQUIRED` and returns `replantEconomics` data (`:771-796`).
- Settlement re-checks the same condition: `applyPlantCompletion` allows the overwrite only for `replanting` (`src/farmbench/engine/crop-completion.ts:770-780`).
- Seed is charged again (inventory draw or seed expense), and the new stand resets GDD/quality (`src/farmbench/engine/emergency-response.ts:212-248` for the incident path; the planting path re-opens the stand through normal completion).
- A `replant_squeeze` incident playbook exists with `get_replant_advice`, `order_seed` and `replant_field` actions (`src/farmbench/engine/emergency-response.ts:133-151`), and unmitigated loss is charged nightly (`advanceIncidentsNight`, `:557-650`).

## What is broken or missing for an AI agent

- `replantEconomics` in the refusal/warning is fed hardcoded heuristics, not stand truth: `survivingStandFraction: 0.1`, `replantYieldFraction: 0.75`, `populationFactor: 1` (`src/farmbench/tools/registry-work-order-planting.ts:785-793`). The actual emerged population and remaining GDD are available but not used, so the quoted net benefit can be badly wrong for a lightly thinned stand. (Medium, F-4.)
- The incident `replant_field` action uses `REPLANT_YIELD_FACTOR = 0.85` and multiplies `populationFactor` by it (`src/farmbench/engine/emergency-response.ts:164-166`, `:221-234`), a different stand model from the planting-tool replant. Two replant semantics coexist.
- `order_seed` mints `REPLANT_SEED_UNITS = 100` kg of a generic `seed-<crop>` lot priced at the playbook action cost (`:190-211`), not the crop's real seeding rate × acres. It can over- or under-supply the actual replant.

## What is live

The replant is a real, costly, second pass that reopens the stand through the same settlement path as a first planting.
