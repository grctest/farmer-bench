# Interaction with the crop and implement — flower cutting crew

**Verdict: Partially functional — crop completion persists bunches but no per-cut hour binding (F-01).** Evidence: source-verified (runtime not re-probed).

## Evidence matrix

| Gate / claim | Current source | Status | Evidence |
|---|---|---|---|
| Crop completion | `applyCropWorkOrderCompletion` (`crop-completion.ts:1420`), `applyFlowerHarvestCompletion` (`:1190`) | persists grade/bunches | source-verified |
| Implement | `flower_cutter` catalog implement is a crop scope | not a worker specialty (F-02) | source-verified |
| Machine gate | `checkMachineConfigure` (`machinery.ts`) | refuses wrong implement | source-verified |
| Qualification | `operatorQualifiedForOperation` (`scheduler/index.ts:333`) | no cut mapping (F-02) | source-verified |
| Persistence | cut counters/grade/bunches survive tick | live | source-verified |

## Trace

The cut changes persisted crop state, but no qualified-crew binding and no per-cut fatigue/skill carry into the next cut because hours are never booked (F-01/F-02).

## How to fix

Bind the qualified cutter and per-cut hours in `flower_cut` completion so skill/fatigue persist into the next bloom window.
