# Stage 08 — Harvest timing: right, too early, too late (`cut_flowers`)

## Stage question
Is the cut window derived from persisted GDD/stage, are stem-length/bunch-quality gates consumed at settlement and published, is a weather/cure forecast visible before booking, and does a cut trigger regrowth rather than terminate the stand?

## Gate verdicts

| Gate | Verdict | Evidence class | Basis |
|------|---------|----------------|-------|
| Exposed | Pass | source-verified | `harvest_field` |
| Reachable | Pass | source-verified | gated on `flowering` + window + cuts owed |
| Executed | Pass | source-verified | completion re-checks the gate |
| Effective | Pass | source-verified | grade from persisted state, not caller |
| Observable & recoverable | Partial | source-verified | no stem-length/bloom readout before booking |
| Settled & durable | Pass | source-verified | cut ledger persists |
| Repeatable & economical | Pass | source-verified | regrow path |

## Evidence matrix

| Claim | Exact location | Class | Verdict |
|-------|----------------|-------|---------|
| Booking gate requires flowering + window + cuts owed | `src/farmbench/tools/registry-work-order-harvest.ts:283-304`; `src/farmbench/engine/phenology.ts:335-345` | source-verified | true |
| Completion re-checks the gate (stale booking safe) | `src/farmbench/engine/crop-completion.ts:1390-1400` | source-verified | true |
| Grade derived from persisted stand | `src/farmbench/engine/crop-quality.ts:875-884` → `flower-quality.ts:55-79` | source-verified | true |
| Too-early cut is a hard block, not a weak grade | `registry-work-order-harvest.ts:300-303` (`CROP_NOT_MATURE`) | source-verified | design observation |
| Too-late cut is a hard block at window close | `flowerStandHarvestReady` window test (`flower-contract.ts:113-142`) | source-verified | design observation |
| Frost gate warns/overrides | `registry-work-order-harvest.ts:520-580` (`FROST_RISK`) | source-verified | true |
| Stem length/bloom count published in field status | not found in `observability.ts` field-status blocks | source-verified | gap (Medium, CF-OBS-01) |
| Non-final cut regrows | `crop-completion.ts:1572-1589` | source-verified | true |

## End-to-end trace
`harvest_field` → readiness gate → frost gate → proposed order → activate → completion `applyFlowerHarvestCompletion` → `harvestQualityOverlay` (grade) → `flowerHarvestGrade` (`flower-quality.ts:55`) → `harvestToInventory` → regrow or clear.

## Source-verified specifics
- Because readiness is a hard gate, "too early" and "too late" cannot silently produce a bad lot: they are refused with specific codes. This is fail-safe but means the prompt's graded "immature/overlate penalty" is implemented as a block rather than a quality penalty.
- `delayedDays` feeds `flowerHarvestGrade` (`crop-quality.ts:881`), so late cutting *within* a window still shaves grade.

## Gaps
- CF-OBS-01: stem length / bloom count / projected grade are not exposed by `get_field_status` before the agent books, so it cannot compare cut quality prospectively (Medium).
- No explicit immature/overlate graded penalty; behaviour is a block (recorded, not necessarily a defect).
