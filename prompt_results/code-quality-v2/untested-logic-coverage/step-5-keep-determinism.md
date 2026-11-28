# Step 5 — Keep determinism

All proposed tests use the fixed seed `'1'` and deterministic fixtures (see `tests/unit/engine/crop-completion.test.ts#fixture`, which calls `loadCatalogBundle()` then `createRun({ seed: '1', catalog })`). [source-verified]

Rules [committed-artifact — `lat.md/design-decisions.md`]:
- Never use wall-clock time or unseeded randomness.
- Draw addressing must be by seed, stream, day, phase and index (`core/rng.ts#uniform`).
- `applyHarvestCompletion`'s `stones.damage` draw at `:2448` must be reproduced at the same fold position, not recomputed elsewhere.
- Repeatability should be proven by running each proposed test twice (`bun test` twice at a fixed seed); this was not possible here because `bun` is absent.
- Do not change market rules or `tests/golden/**` fixtures as a side effect. [source-verified]
