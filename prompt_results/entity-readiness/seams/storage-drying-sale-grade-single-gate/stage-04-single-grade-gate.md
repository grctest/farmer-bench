# Stage 4 — Single grade gate

`effectiveGradeForLot` is the one grade every outlet consumes; a `sample` lot
cannot settle at a better price through a caller label.

## Evidence matrix

| Attribute | Value | Evidence |
|---|---|---|
| Gate | `effectiveGradeForLot(lot)` from persisted lot state only | source-verified `src/farmbench/engine/drying.ts:970-1064` |
| Refusal/hold inputs | `refusalReason`, `cropQualityRefusal`, bruise, chilling, mycotoxin/co-storage risk | source-verified `drying.ts:998-1063` |
| Sample threshold | `SAMPLE_GRADE_MYCOTOXIN_THRESHOLD` | source-verified `drying.ts:1063` |
| Spot market | `grade = effectiveGradeForLot(lot)` | source-verified `src/farmbench/engine/markets.ts:785` |
| Spot refusal | `effectiveGradeForLot(lot) === 'sample'` blocks | source-verified `markets.ts:946` |
| Direct channel | shares the same mycotoxin/grade gate | source-verified `src/farmbench/tools/registry/market-channels.ts:124-149` |
| Elevator | `effectiveGradeForLot` then `binGradeAfterMixing` then inspection reveal | source-verified `src/farmbench/tools/registry/logistics.ts:1693-1705` |
| Specialty contract | reads raw `lot.grade` (no `effectiveGradeForLot`, no hold gate) | source-verified `src/farmbench/tools/registry/markets-specialty.ts:1261-1265`, `:1272-1305` |
| Warehouse receipt | per-lot key, single gate-bound receipt | source-verified `src/farmbench/engine/lender.ts:156-189` |

## Trace

Most outlets compute the sale grade from the shared gate: the spot market
(`markets.ts:785`, `:946`), the direct channel
(`market-channels.ts:146-149`) and the elevator (`logistics.ts:1693`). The
specialty contract outlet instead takes `lot.grade` (defaulting to
`grade_1`) and feeds it straight to `settledLotPriceCents`
(`markets-specialty.ts:1261-1305`). It also never calls
`lotGradeHoldQuarantineBlock`, which the Night and spot paths use.

## Gates

- Exposed: **pass** (gate is exported and used by three outlets).
- Effective: **fail for one outlet** see F1 (specialty settlement bypasses the gate).
- Caller label: **pass** at the outlets that use the gate (caller grade args are
  ignored/echoed per `src/farmbench/runner/tool-validation.ts:59-94`).
