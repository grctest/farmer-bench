# Step 3 — Preserve canonical shape

Absent extended keys are still omitted rather than written as `undefined`, so standard-run hashes remain legacy-shaped.

## Evidence

- **source-verified:** `src/farmbench/core/canonical.ts:139-157` skips absent keys; `lat.md/state-model.md` records that `FarmState = FarmCore & Partial<ExtendedFarmSystems>` with absent seams canonically omitted.
- **source-verified:** `src/farmbench/engine/run-config.ts#isCanonicalStandardConfig` avoids stamping a config onto hashed state for canonical standard runs (`lat.md/design-decisions.md:47-49`).
- **runtime-probed:** `bun test tests/unit/p0-canonical-persistence.test.ts` — the "provenance labels stay out of hashed farm state" and "canonical standard with cellM 10 matches the default opening" tests pass (8 pass overall). `bun run golden` is red, but only at the catalog-hash assertion (`408500d4…` vs `e0adb84b…`), not at a state-shape assertion — see determinism D4.

## Proposed work

None now. When implementing I2 or any spread rewrite, preserve conditional omission and re-run `bun run golden` and `bun run reference:check`; never replace an absent key with `undefined`.
