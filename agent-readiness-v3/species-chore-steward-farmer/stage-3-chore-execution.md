# Stage 3 — Chore execution

## Intended behavior

Each species chore is a **paid, species-gated action that mutates real herd state**. `[[livestock-systems#Species-specific husbandry]]` says `[[src/farmbench/engine/species-husbandry.ts#performSpeciesChore]]` "charges the labour account and updates litter condition, egg product units or check stamps"; `[[finance#Ledger]]` requires every money movement to be a balanced posting, and `[[community-welfare#Animal care]]` describes recorded care tasks and their health effects. `[[tool-domains#Schema fallbacks]]` is the mechanism that lets an agent actually express `herdId` and `choreId`.

## What works now

- All six chores are exposed through the single `perform_species_chore` tool (`src/farmbench/tools/registry/species-husbandry.ts:35-57`) and route to `[[src/farmbench/engine/species-husbandry.ts#performSpeciesChore]]`. Seed-1 probes executed `check_brooder` (900c), `manage_litter` (1,400c), `collect_eggs` (700c), `hoof_check` (1,600c), `parasite_check` (1,800c) and `walk_guardian_dogs` (800c) with `OK`.
- Money is real: each call posts a balanced `labor` debit / `cash` credit and derives `finance.cashCents` from `accountBalanceCents` (`src/farmbench/engine/species-husbandry.ts:162-191`). The seed-1 probe moved cash 10,000,000 → 9,997,000 after three poultry chores, exactly the published 900+1,400+700 costs.
- Species gates and per-day preconditions work: `hoof_check` on a layer returns `WRONG_SPECIES`; a second `collect_eggs` on the same day returns `PRECONDITION_FAILED` (`src/farmbench/engine/species-husbandry.ts:127-133`).
- Labour charges are expressible by the agent: `choreId` and `herdId` are present in the resolved tool schema (post-v2 fallback coverage), and `UNKNOWN_TASK` is returned for an invalid chore id (`src/farmbench/tools/registry/species-husbandry.ts:44-55`).
- Chore health effects apply as advertised: `healthPct = min(100, health + profile.healthDelta)` (`src/farmbench/engine/species-husbandry.ts:160`).

## What is broken or missing now

- **`collect_eggs` is materially uneconomical (SC-01).** The chore credits `Math.round(herd.head * 0.08)` egg units for 700 cents (`src/farmbench/engine/species-husbandry.ts:30-36,134-138`). A 60-hen flock yields 5 eggs (~0.42 dozen, ~130 cents at the 320c/dozen catalog price) — roughly a 5x loss. Seed-1 probe over four fed days: 2,800 cents spent on four collections produced ~20 incremental eggs worth ~530 cents. The variable is misleadingly named `eggsCollectedDozens` although the units deposited into `productUnits` are individual eggs.
- **The chore duplicates a free path.** Night layer accrual adds `head * daily_product_units_per_head * productionSufficiency` (0.85/head/day ≈ 51 eggs/day for 60 hens) to the same `productUnits` pool (`src/farmbench/engine/livestock-tick.ts:792-837`, `src/farmbench/engine/livestock.ts:262-265`). The free `manage_livestock action=collect` then moves those units into a saleable inventory lot; the paid chore is not required to sell eggs.
- **No hours or fatigue cost.** The ledger charges cash only; `CARE_TASK_SPECS` publishes `hours` for husbandry tasks (`src/farmbench/engine/care.ts:43-98`), but `SPECIES_CHORES` has no hours field. Chores are "free" in the owner-labour model, so there is no opportunity-cost signal.
- **Chores do not stamp the care ledger** (see stage 4 / SC-04), so the health bonus competes with an unrelated starvation penalty.

## Fixes

1. Rescale the egg credit so the paid chore pays: e.g. `const dozens = Math.max(0, Math.round(herd.head * 0.08)); productUnits += dozens * 12;` and rename `eggsCollectedDozens` accordingly, or reduce `collect_eggs.costCents` to match the ~130-cent marginal value. Re-run the seed-1 four-day comparison after the change.
2. If the chore is meant to be the only collection path, gate `manage_livestock action=collect` for eggs on a same-day `collect_eggs` stamp; otherwise document it as a small bonus and price it accordingly.
3. Add an `hours` field to each `SPECIES_CHORES` profile and charge it through the same owner-exposure/capacity choke used by `husbandry_task`, so the persona sees a consistent labour cost.
