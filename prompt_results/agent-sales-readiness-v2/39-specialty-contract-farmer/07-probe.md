# Stage 7 — Probe

Question: sell with missing documents and forged marks under `--seed 1`; confirm rejection names the
enabling tool.

## What works

- **source-verified** A contracted settlement with a missing document returns `MISSING_DOCUMENT` with
  `missing: [...]` and `enablingTool: 'file_specialty_document'` (`markets-specialty.ts:1000-1015`).
- **source-verified** A caller price mark is echoed in `ignoredArgs`; caller `passedSpec`,
  `ipPremiumCentsPerBu`, `cleanoutHoursLogged`, `offTypePct`, `isolationDistanceM`, `grade`,
  `variety` and `varietyApproved` are all echoed as ignored (`:1364-1377`), and the settled price is
  the engine's `settledPricing.priceCentsPerUnit` (`:1270-1322`).
- **source-verified** A failed gate returns `IDENTITY_GATES_FAILED` with `enablingTool: 'sample_lot'`
  (`:1217-1231`).

## What is broken

- **source-verified** `IDENTITY_GATES_FAILED` names only `sample_lot`, even when the failed gate is
  isolation (fix: `record_isolation`), cleanout (fix: `manage_sprayer clean` + bin prep) or refuge/SKU
  (fix: `order_input`). The rejection names an enabling tool, but often the wrong one.
- **source-verified** The probe's "forged marks" half is well covered: no forged mark reached settlement in the code trace.

Fix: include per-gate enabling tools in the refusal payload.
