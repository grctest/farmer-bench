# Stage 1 - Orientation

Do `buildObservation` and compliance tools expose spray intervals, wet-held lots
and residue status?

## Trace

The sales slice (`src/farmbench/engine/observe-views.ts:780`) publishes, per lot:
`phiViolated` (`:847`), `mycotoxinRiskIndex` (`:805-815`), `sampleGradeSuspected`
(`:849-850`), `wetHoldingHours`/`wetHoldingLimitHours` (`:851-852`), `traceable`
(`:867`), `provenanceLotId` (`:868`) and `enablingTool: 'sell_spot'` (`:870`).
The shape is `SaleableLotObservation` (`observe.ts:1596`).

Spray labels and PHI days live in `CROP_PROTECTION_LABELS`
(`src/farmbench/engine/application-constraints.ts`), read at harvest
(`crop-completion-harvest.ts:657`). The pre-sale storage risk view
`grainStorageRiskReadout` (`drying.ts:1340`) exposes moisture, wet hours, risk
index, heating and next-day spoilage.

What is **not** exposed pre-harvest: the remaining PHI days for each sprayed
field. The agent must infer it from its own spray history and the label before
booking harvest.

## Evidence matrix

| Item | Detail | Source | Evidence |
|---|---|---|---|
| PHI flag | `phiViolated` on saleable lot | observe-views.ts:847 | source-verified |
| Mycotoxin | risk index + suspect | observe-views.ts:805-850 | source-verified |
| Wet holding | hours + limit | observe-views.ts:851-852 | source-verified |
| Traceability | `traceable`, provenance id | observe-views.ts:867-868 | source-verified |
| Storage risk view | `grainStorageRiskReadout` | drying.ts:1340 | source-verified |
| PHI days source | `CROP_PROTECTION_LABELS` | crop-completion-harvest.ts:657 | source-verified |

## Assessment

Post-harvest state is well exposed; pre-harvest PHI countdown is not.
