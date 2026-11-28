# Step 1 — Locate gaps

Symbol-reference scan over `tests/**` on 2026-11-28 [runtime-probed]:

| Symbol | Direct test files | Gap |
|---|---|---|
| `cli/commands/run.ts#persistScoredRun` | 0 | Yes — writes snapshot/score/manifest/archive; warn-only failure at `:316-321` |
| `engine/crop-completion.ts#applyHarvestCompletion` | 0 | Symbol-level gap (behavioral branch coverage now exists via sibling) |
| `runner/dispatcher.ts#invokeToolCore` | 0 | Yes — six-guard sequence incl. external-labor gate |
| `season/orchestration.ts#orchestrateSeason` | 6 | Validation-specific gap: no direct rejection test for non-safe-integer / `< 1` `maxParallel` / `daysPerAttempt` (`:178-186`) |
| `core/errors.ts#errorMessage` | 2 | Covered |
| `tools/tool-codes.ts#canonicalToolCode` | 1 | Covered |
| `core/rng.ts#uniform` | many | Covered |
| `tick.ts#runTick`, `#assertSameSystemSet` | 1+ | Covered |

## Previously reported, now fixed (partial)

`tests/unit/engine/crop-completion.test.ts` (new, 193 lines) has four fixed-seed tests: field/order mismatch rejection (`:78`), cover-crop termination (`:96`), mature corn harvest settlement (`:119`), and stone-damage-before-repair posting order (`:141`). This closes the "no branch coverage for crop completion" portion of U-02/F-08. [source-verified]

Caveat: it targets `applyCropWorkOrderCompletion`, carries **zero `// @lat:` comments**, and no matching spec leaf exists under `lat.md/tests/unit-engine.md`. [source-verified]

No coverage percentage is claimed because `bun run test:coverage` could not run. [source-verified]
