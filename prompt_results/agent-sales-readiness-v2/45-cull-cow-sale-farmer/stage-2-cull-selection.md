# Stage 2 — Cull selection

The agent can identify a cullable animal and read back every attribute the price depends on; selection is state-derived and cannot be upgraded by a caller.

**Works `[SV]`.** `cullClassForHerd` (`src/farmbench/tools/livestock/registry-livestock.ts`, used at `:2047` and `:851` in `observe-views.ts`) derives `cullClass` and `monthsLate` from herd state; `cullQuoteForHerd` (`:2028-2066`) returns `cullClass`, `monthsLate`, `reason` and `priceCentsPerHead`. The observation cull slice republishes the same fields (`observe-views.ts:871-881`). Price inputs are `speciesId`, `avgWeightKg` and `conditionScore` (`engine/livestock-breeding.ts:140-158`), all state-owned.

**Caller constraint `[SV]`.** `sellLivestock` accepts `cullClass`/`monthsLate` only when they make the animal *worse*: `CULL_CLASS_DISCOUNT` (`:2069-2075`) is compared at `:2194-2210`; a premium class assertion or an earlier date lands in `rejectedCullArgs`. Animal scoping uses `parseAnimalScope` through `rawIds` at `:2248-2267`, and unknown ids are rejected with `ANIMAL_NOT_FOUND` when an individual table exists.

**Residual gap `[RP]`.** The seed-1 herd has no individual table, so a scoped id is not validated against real animals (see prompt 47 F-02). For cull selection this means "select one cull animal" is only meaningful after detail registration or a bought cohort with individuals.

**Fix.** Validate scoped ids against herd-level death/movement records when `herd.individuals` is empty, so a bogus id cannot be silently ignored.
