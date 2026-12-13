# Stage 11 - Failure modes and recovery

Verdict: **Partially functional** (source-verified). Finding RC-04.

## Claim under test

Duplicate build, overfill, interrupted cure, frost/heat event, failed store, cwt/bu unit mismatch and double sale of the cellar or contents each need a specific non-destructive code and a recovery path. Invariants must conserve root weight, prevent a failed cellar storing at healthy rates, and prevent double sale; a rejected operation leaves cash, condition and inventory unchanged.

## Matrix

| Failure | Rejection / consequence | Recovery | Evidence |
|---|---|---|---|
| Duplicate build | `DUPLICATE_ID` | use the existing store | operations.ts 585-587 |
| Overfill | `CAPACITY_EXCEEDED` with shortfall and bushel-equivalent | free capacity, sell, or build | storage.ts 3000-3025 |
| Unit mismatch | `INVALID_ROOT_UNIT` (lot vs structure), `NON_ROOT_CROP` | build a matching-unit store or convert the lot | storage.ts 2870-2910 |
| Interrupted cure / warm hold | higher `rootCellarConditionMultiplier`, rot share, grade loss | re-cure, ventilate, lower temperature (RC-05 limits this) | crop-quality.ts 1146-1215, 1428-1470 |
| Frost/heat event | frost exposure loss + notices; clamp multipliers | protect, re-clamp, sell, repair | agronomy.ts 2150-2170 |
| Failed store | condition-based 2x cap; but the failed-asset step is not applied (RC-04) | repair structure/asset | crop-quality.ts 1428-1435; infrastructure-assets.ts 1205-1233 |
| Double sale | lot removed/decremented; structure removed; second sale gets unknown id | none needed | structures.ts 165-167; sale paths |
| Unsafe bin entry | specific reasons (O2/crust/harness/observer) | observer, harness, ventilation | drying.ts 1865-1884 |

## Invariants

- `src/farmbench/engine/state/invariants.ts#assertStateInvariants` (121) validates lot quantities, storage references and safe-integer money fields; storage-state invariants validate the persisted storage record.
- Root weight conservation is by the single lot record (no parallel ledger), checked by quantity invariants.
- "Failed cellar cannot store at healthy rates" is only partially true: the condition factor applies, the failed-asset step does not (RC-04).

## Notes

- Rejection branches return the unchanged state; a failed auto-create does not leave a half-built structure (the refusal carries `workingState`, which is unchanged when creation fails).
