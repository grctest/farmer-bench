# Stage 2 — Seeded generation

**Question:** does `seededBriefingRumours` produce deterministic, non-empty rumours under a fixed `--seed 1`?

**Source-verified — yes, by construction.** `src/farmbench/engine/info-network.ts#seededBriefingRumours` (lines 254-268) maps the fixed `BRIEFING_RUMOUR_TAGS` array (seven tags) through `rumourItem`, drawing each value from `uniform(seed, 'advice', observedDay, 'rumour:${yearIndex}:${tag}', 0)` — a named RNG stream keyed by seed, day, year and tag (`core/rng.ts#uniform`). With a fixed seed the seven items are reproducible and non-empty.

**Live caller:** `src/farmbench/tools/registry/observe.ts:317` calls it with `(seed, state.clock.yearIndex, state.clock.day)`. A secondary mention in `storage-logistics.ts:672` is a comment only, not a caller; `public/engine-misc.ts`/`public/engine.ts` are re-export barrels.

**Runtime status:** not probed (`bun` unavailable). Determinism is a source property of the keyed RNG, not an executed observation.

**Verdict:** functional. No finding at this stage.
