# Findings and fixes — weeding and stone removal

## Resolved since prior audit

No prior `prompt_results/consequences/equipment/13-weeding-and-stone-removal/` existed, so there are no prior findings to mark resolved or still-open.

## F13-1 (Medium) — `stone_pick` ignores wet/frozen ground and books no compaction

- **Source:** `src/farmbench/engine/crop-operations.ts:1922-1945` `stone_pick` branch reads only `field.stoneLoad` and a trample check; contrast `mulch` at `:1947-1980`, which reads `soil.saturation` and `soil.temperatureC` and adds compaction.
- **Caller chain:** `applyFieldOperationCompletion` → `order.operation === 'stone_pick'` → field write.
- **Persisted before/after:** `stoneLoad` decrements by one; `compaction` is untouched even on saturated or frozen soil.
- **Ledger/NAV effect:** none from compaction; the pass is effectively free of soil damage beyond a 3% yield-potential trample on young stands.
- **Evidence class:** source-verified.
- **Fix:** add the same saturation/temperature read used by `mulch`, add a bounded `compaction` delta and a condition/wear consequence for the implement, and emit a notice.
- **Regressions:** positive — a dry pass still removes one stone class. Negative — a frozen/saturated pass adds compaction and cannot be as good as a dry one.

## F13-2 (Medium) — Species-level weed seed return is helper-only

- **Source:** `src/farmbench/engine/application-constraints.ts:1759` `weedSeedReturnShare`, `:1774` `weedSeedBankEntryAfterControl`; grep shows no caller outside the file. The live path uses the scalar `mechanicalSeedbankAfter` (`crop-operations.ts:1678,1694`).
- **Caller chain:** none for the species model; `weed` completion → `mechanicalSeedbankAfter`.
- **Persisted before/after:** one scalar `field.weedSeedbank` changes; `BLOCKING_WEED_SPECIES` weighting (`:1741`) never reaches state.
- **Ledger/NAV effect:** none directly; multi-season pressure is under-modelled for blocking species (thistle, waterhemp, dock).
- **Evidence class:** source-verified.
- **Fix:** either wire the species model into the weed completion (persist per-species seed lines and derive the scalar) or remove the dead helpers and document the scalar-only model. Do not leave two authorities for seed return.
- **Regressions:** positive — a clean pass lowers the scalar. Negative — a blocking-species escape banks more than a cosmetic escape.

## F13-3 (Low) — Crop injury from timing/skill is not surfaced as a notice

- **Source:** `src/farmbench/engine/application-constraints.ts:1053` `weedPassTimingOutcome` returns `injuryPct`; `crop-operations.ts:1699-1706` adds it to `sprayDamage` but only a resistance notice (`:1662`) is emitted.
- **Caller chain:** weed completion → timing outcome → `sprayDamage` write.
- **Persisted before/after:** `sprayDamage` rises up to 0.15 per pass (capped 0.5).
- **Ledger/NAV effect:** indirect yield loss, no disclosed cause.
- **Evidence class:** source-verified.
- **Fix:** emit a `WEED_PASS_INJURY` notice with `lateCanopy`/`lowSkill` and the resulting `sprayDamage`.
- **Regressions:** positive — an ideal pass emits no injury notice. Negative — a late low-skill pass discloses its injury.

## F13-4 (Low) — Field stone load has no in-season source after opening

- **Source:** `initialStoneLoadForTexture` is called only at `scenario.ts:713`; no engine path raises `stoneLoad` (grep shows only decrements at `zone-commit.ts:162` and `crop-operations.ts:1926`).
- **Caller chain:** opening scenario only.
- **Persisted before/after:** stone load is monotonically non-increasing after day 1.
- **Ledger/NAV effect:** worst-case stone damage is bounded by the opening draw.
- **Evidence class:** source-verified.
- **Fix:** if frost heave/tillage is intended to bring stones up, add a bounded seasonal source and document it; otherwise document that stone load is an opening endowment.
- **Regressions:** positive — picking still reduces load. Negative — a repeated frost year does not exceed the 0..3 bound.

## Positive controls observed

- `weedToolForOrder` (`application-constraints.ts:997`) resolves the implement from the owned fleet and stamped attachment, never a caller string, so a weeder cannot be relabelled a hoe.
- `resistanceStampAfterPass` is live (`crop-operations.ts:208`) and cross-field spread is wired (`:234` → `crossFieldResistanceUplift`, `application-constraints.ts:1880`).
- Stone strike at harvest posts `repairs`/`cash` and routes the condition loss through `withRecomputedResale` (`crop-completion-harvest.ts:305-317`).
- `stoneLoad` is bounded by invariant (`invariants-foundation.ts:60-64`).
- `mechanicalSeedbankAfter` clamps to 0..1 and a failed pass explicitly raises seedbank (`application-constraints.ts:1079-1091`).
