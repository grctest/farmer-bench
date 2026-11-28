# Step 5 — Cover the helpers

Test-reference scan over `tests/**` [runtime-probed]:

| Symbol | Direct test references | Status |
|---|---|---|
| `applyHarvestCompletion` | 0 | Still open |
| `invokeToolCore` | 0 | Still open |
| `applyCropWorkOrderCompletion` (crop-completion sibling) | 1 file — `tests/unit/engine/crop-completion.test.ts` | **New since prior audit** |
| `activateOperationWorkOrder`, `sellLivestockProduct`, bee systems | present | covered |

## Previously reported, now fixed (partially)

`tests/unit/engine/crop-completion.test.ts` (193 lines added) now exists with four fixed-seed tests: "rejects a harvest order that does not match its field" (`:78`), "terminates a cover crop instead of harvesting a grain lot" (`:96`), "settles a mature corn harvest into one graded lot" (`:119`), and "posts stone damage before rock repair on the seeded damage branch" (`:141`). This covers the cover-termination and posting-order branches previously flagged under F-08/U-02. [source-verified]

Caveat: the file tests `applyCropWorkOrderCompletion`, not `applyHarvestCompletion` directly, and contains **zero `// @lat:` comments** with no matching spec leaf under `lat.md/tests/unit-engine.md`. [source-verified]

## Proposed

When helpers are extracted, add spec-backed tests with exactly one `// @lat:` per spec leaf and keep `require-code-mention: true` intact; do not touch `tests/golden/**`. [source-verified]
