# Step 5 — Update documentation

Move `@lat:` backlinks and wiki links to the new symbol location with narrow specificity.

## Source-verified links that would need editing if F1 is applied

- `lat.md/design-decisions.md:79-81` lists the sanctioned leaf modules and `systemSeed`; add `src/farmbench/engine/forage-constants.ts#FORAGE_STORAGE` to that list if the new leaf is created.
- `lat.md/weather.md:41` links `[[src/farmbench/engine/forage.ts]]` indirectly via forage quality helpers; check whether its `forageWeatherFactor` references need retargeting (they currently point at `bees.ts`, not `forage.ts`, so likely unchanged).
- `lat.md/livestock-systems.md` / `lat.md/crop-operations.md` may reference `FORAGE_STORAGE`; scan with `grep -rn "FORAGE_STORAGE" lat.md` before applying the move and retarget only the exact symbol links to `[[src/farmbench/engine/forage-constants.ts#FORAGE_STORAGE]]`.
- `src/farmbench/engine/forage.ts` and `crop-quality.ts` carry no `@lat:` comment on the two import lines, so no code backlink move is required for this pair.

## Stale documentation to correct (independent of the refactor)

- `lat.md/design-decisions.md:75-81` — "The runtime import graph in `src/` is acyclic; type-only imports are excluded." **False** under current source: `bun run cycles` exits 1 with a 71-module SCC (runtime-probed). Rewrite to state the graph currently has one large engine SCC and name the checker as the enforcement point.
- `lat.md/code-quality-improvements.md:33` — "All 15 individual gates are green." **False**: `bun run cycles` EXIT=1 and `bun run check` EXIT=1 (runtime-probed). Rewrite after the gates are actually green.
- `lat.md/architecture.md:7,15` and `lat.md/testing.md:45` correctly describe partial layer enforcement — keep them, and add the cycle status to `architecture.md#Module layers`.

## Rule

Per AGENTS.md, prefer the narrowest relevant source-symbol link (`#Symbol`) over a whole-file link when prose names a symbol. Do not convert existing narrow links to directory links during the cleanup.
