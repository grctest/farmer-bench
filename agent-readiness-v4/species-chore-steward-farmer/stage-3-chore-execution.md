# Stage 3 — Chore execution (v4)

**Intended behavior (lat.md).** All six chores execute through public tools, charge labour and mutate state (`lat.md/livestock-systems.md#Species-specific husbandry`, `lat.md/community-welfare.md`).

**Works now.** `performSpeciesChore` (`src/farmbench/engine/species-husbandry.ts:88-161`) handles brooder, litter, egg collection, hoof, parasite and guardian walk with species gates, a per-chore cost, last-stamp updates, product-unit credit and `healthDelta`, posting a ledger row. Seed-1 probe: `perform_species_chore {choreId:'collect_eggs'}` → OK, `costCents: 700`. No missing tool or crash was found.

**Broken / missing (SC-01).** The egg chore is ~5× uneconomical: 700 c buys `round(head * 0.08)` = 5 egg units (~130 c) for a 60-hen flock, while nightly layer accrual already supplies (~51 eggs/day) for free. The field name `eggsCollectedDozens` mislabels individual eggs.

**Exact fixes.** Credit `dozens * 12` units or rename/reprice the effect; rename `eggsCollectedDozens` to `eggsCreditedUnits` in state and invariants; prove marginal revenue exceeds cost in a seed-1 comparison.
