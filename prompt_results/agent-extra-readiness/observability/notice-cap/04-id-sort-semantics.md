# Stage 4 — Id-sort semantics

**Status: WORKS (LOW caveat).** The visible slice is deterministically id-sorted.
*Evidence: source-verified + runtime-probed.*

`observe-views.ts:3042` calls `.sort(byId)`; `observe-alerts.ts#byId:2366-2370` compares
ids with `compareCodeUnits` (locale-independent UTF-16 code-unit order). Seed-1 burst
probe confirmed `sorted:true` across the 100 visible ids. *source-verified + runtime-probed.*

Caveat (LOW): `uniqueId:134-142` suffixes duplicates as `-2`, `-3`, ..., `-10`; under code-unit
comparison `-10` sorts before `-2`, so a burst with ≥9 collisions is deterministic but
visually out of sequence. `lat.md/core-primitives.md#Identifiers` publishes the unpadded
`-2` form. (committed-artifact)
**Fix:** pad suffixes (`-002`) behind a schema version, accepting the published-id change.
