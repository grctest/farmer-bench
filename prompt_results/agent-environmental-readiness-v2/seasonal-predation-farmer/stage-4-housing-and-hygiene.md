# Stage 4 — Housing and hygiene

**Design intent.** `lat.md/community-welfare.md#Housing and pasture` and `#Animal care`: housing type sets exposure bands; care ledgers feed welfare and health.

**Exposed / reachable / functional.** `manage_predation` registers herds (`registerPredation`, `predation.ts:197`), installs priced controls with a permit gate for lethal trapping (`installPredatorControl`, `:326`), runs `checkBarnHygiene` (`:407-437`: pays `BARN_HYGIENE_COST_CENTS` plus bedding/clean care costs, sets `beddingConditionPct: 95`, seeded `pestCount` and `lastHygieneDay`) and chooses disposal (`:561+` mapping). The fallback schema exposes `action`, `herdId`, `controlId`, `permit`, `method`, so all three are expressible. Hygiene decays nightly (`predation.ts:459`), so the care loop stays live, and alerts with `requires: 'manage_predation action=hygiene'` surface (`predation.ts:592-627`).

**Broken / missing.** Housing choice (`confined|range`) is the one guarding lever that cannot be expressed (see stage 3). The hygiene economics are only partly calibrated (`BARN_HYGIENE_COST_CENTS = 1200` plus care costs) and the disease multiplier benefit of clean bedding/pests is small (`1 + (90-bedding)/300 + pests*0.01`, `predation.ts:570-573`), so the payoff to hygiene is modest relative to its cost. No tool exposes current `housing` or `shelterKind` in the same view as predation status.

**Fix.** Add the housing argument to the schema and add a `get_predation_status` read combining housing, controls, hygiene counters and disposal choice with `enablingTool` hints.
