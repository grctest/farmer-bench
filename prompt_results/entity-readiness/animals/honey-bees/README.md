# Honey bees (`bees`) - individual-entity readiness audit

Prompt: `prompts/plan-prompt/animals-09-honey-bees.md`
Evidence base: **source-only**; no runtime probe (not authorised). Ruleset `realism_v1`, 365-day horizon, no seed simulated.

## Overall verdict

**Partially functional.**

- Technical support: `bees` is rejected by the livestock purchase path and acquired through `manage_bees establish`; the apiary catalog carries the 30-colony cap, 25,000c hive value, population/health/mite/mortality/nectar/winter-feed/treatment/withdrawal constants; varroa peaks at day 190; blossom/weather/drift factors and bloom-spray contract logic exist; honey and pollination are separate products with grades.
- Economic result: **not established.** Pollination fee and honey prices are provisional; no fixed-seed apiary year was run.

Stage docs: [01](stage-01-identity-acquisition.md) · [02](stage-02-siting-housing.md) · [03](stage-03-ration-nutrition.md) · [04](stage-04-weather-foraging.md) · [05](stage-05-health-biosecurity.md) · [06](stage-06-lifecycle-timing.md) · [07](stage-07-daily-chores.md) · [08](stage-08-products-grading.md) · [09](stage-09-pollination-contracts.md) · [10](stage-10-harvest-sell-cull.md) · [11](stage-11-byproducts-hive-value.md) · [12](stage-12-death-disposal.md)

Findings: 3 (0 Critical, 0 High, 1 Medium, 2 Low) - [findings-and-fixes.md](findings-and-fixes.md). Method: [verification.md](verification.md).
