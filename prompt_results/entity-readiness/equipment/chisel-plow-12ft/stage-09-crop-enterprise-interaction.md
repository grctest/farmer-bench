# Stage 9: Interaction with the crop enterprise it serves

Verdict: **Functional**. The till pass writes real soil, residue, compaction,
weed and seedbed state and clears a failed stand.

Trace: `till` order completes → `applyFieldOperationCompletion`
(`src/farmbench/engine/crop-operations.ts:1585`) → till branch
(`1823-2025`) → persisted `FieldState` (`residueKgHa`, `compaction`,
`deepCompaction`, `rootingDepthCm`, `weedSeedbank`, `seedbedQuality`,
`phosphorusStratification`, `lime`, `lastTillage*`) → later planting reads the
seedbed/compaction.

## Evidence matrix

| Claim | Source evidence | Observed | Class |
|---|---|---|---|
| Till-to-field loop is not record-only | `crop-operations.ts:1878-2025` | Residue, compaction, organic matter, weed seedbank, P stratification, seedbed stamp all written | source-verified |
| Failed stand is removed, replant allowed | `crop-operations.ts:1966-1990` | `cropStand` destructured away for `stage === 'failed'`; field updated; a new plant order then succeeds | source-verified |
| No-till field refuses till | `tillage-policy.ts:81-110`; `registry-work-orders.ts:531-541`; invariant `invariants-extra.ts:2056` | `TILLAGE_SYSTEM_CONFLICT` | source-verified |
| Residue credit/loss reaches field history | `crop-operations.ts:1965, 2008` write `residueKgHa` on the field; `fieldHistory` records crop-years (`src/farmbench/engine/field-history.ts`) | Residue changes field state but is not written into `fieldHistory` | source-verified (partial) |
| Condition 60 slower than 90 | `machineWorkRateFactor` `machinery.ts:427-434`; `scheduler/index.ts:1103-1106` | ≈0.867 at 60 vs 1.0 at 90 | source-verified |
| Depth changes the result | `tillPassQuality` `crop-operations.ts:1573-1577` | Deeper/more passes → more incorporation and relief | source-verified |
| Lime incorporation is real | `crop-operations.ts:1941-1960` | `applied_pending_incorporation` → `incorporated`, pH rises | source-verified |

## Notes

- The prompt's "residue credit or loss reaches field history" is only partly
  true: residue is field state; `fieldHistory` is a crop-year series. No finding
  beyond a documentation nuance (Low).
