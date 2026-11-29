# Stage 3 — Grading into florist a/b/c/cull — flower grading line

**Stage verdict:** PASS (source-verified)

Grade is derived from persisted stem quality and stamped on the graded lot; no caller label can override it.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Grade from state | `engine/flower-quality.ts#flowerHarvestGrade:53-65` | source-verified | PASS — deterministic a/b/c/cull. |
| Preserved at grading | `engine/postharvest.ts:495-497` | source-verified | PASS — lot.grade/storageQuality used. |
| Strict order | `engine/grade-discounts.ts:61-64` | source-verified | PASS — 0/0.08/0.22 discount ladder. |
| Caller override | `tools/registry/crop-animal-expansion.ts:104-111` | source-verified | PASS — no grade arg. |

## Complete trace

1. Public tool: `process_harvest_lot`.
2. Handler forwards only lot and line ids; grade args are not part of the schema.
3. Engine: grade read from `lot.grade ?? storageQuality.flowerQuality?.grade ?? 'florist_c'`.
4. Night: `advanceFlowerQuality` may downgrade stored grade via persisted holding conditions.
5. Observation: graded lot grade is readable from inventory and status.
6. Ledger: value premium capitalized from published band (see FG-02/PH-01 seam).

## Findings touching this stage

See `findings-and-fixes.md` for the ranked list. Stage-relevant IDs: none. Every material claim above is labelled `source-verified` (direct current-source read) or, where noted, `historical`. No runtime dispatcher probe was authorized, so no stage is marked `runtime-probed`.
