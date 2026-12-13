# Stage 2 - Evidence

`claimDocumentsFiledForCrop` reads filed documents from state; a hand-built
caller flag cannot satisfy readiness.

## Evidence matrix

| Attribute | Value | Evidence |
|---|---|---|
| Evidence read | filed acreage report AND a `proof_of_loss` document for the crop | source-verified `src/farmbench/engine/insurance-engine.ts:1076-1092` |
| Document store | `programsState.applications` markers via `PROGRAM_DOC_FILED_PREFIX` | source-verified `insurance-engine.ts:1082-1090`, `src/farmbench/engine/compliance.ts` filing helpers |
| Loss report tool | `report_crop_loss` refuses `MISSING_DOCUMENT` from the derived read | source-verified `src/farmbench/tools/registry/insurance.ts:605-630` |
| Caller document flag | `documentsComplete` is an ignored, echoed arg | source-verified `insurance.ts:501-510`, `:605-620` |
| Notice window | 72-hour RMA notice plus adjuster hold | source-verified `insurance-engine.ts:1095-1141` |
| Persisted claim fields | claim year/day/reported day, notice met, hold until, documents complete | source-verified `insurance-engine.ts:1120-1140` |
| Adjustment hold | 7 days, observed by status | source-verified `observe.ts:1195-1210`, `insurance-night.ts:318-325` |
| Invariant | filed state checked on load | source-verified `src/farmbench/engine/state/invariants.ts` (insurance section) |

## Trace

`report_crop_loss` -> policy and lot checks (`insurance.ts:425-500`) ->
`claimDocumentsFiledForCrop(state, yearIndex, crop)` (`:605-609`) ->
`MISSING_DOCUMENT` when absent (`:610-620`) -> `reportCropLossNotice` with the
*derived* boolean (`:624-630`) -> policy fields persisted. The acreage report
and proof-of-loss are themselves filed by state-checked tools (the filing path
validates against the field/harvest record), so a caller cannot assert them.

## Gates

- Exposed: **pass**.
- Reachable: **pass** - an active policy and a claimed loss.
- Executed: **pass** - state-bound document keys.
- Effective: **pass** - readiness requires the derived documents at filing and
  again at settlement (`insurance-night.ts:310-316`).
- Observable: **pass** - refusal data names the missing evidence; the notice
  records claim timeliness.
- Durable: **pass** - markers persist in `programsState.applications`.
