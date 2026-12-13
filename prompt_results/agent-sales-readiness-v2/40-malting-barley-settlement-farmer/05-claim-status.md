# Stage 5 - Claim status

Does `maltingContractClaimStatus` gate the claim with a reason the agent can
read?

## What works

- `maltingContractClaimStatus` (`src/farmbench/engine/specialty-contracts.ts:458-497`)
  returns `missingSpec`, `specsMet` and a `reason`, and delegates the numeric
  check to `maltingBarleyQuality` (`:483-491`). A claim without protein,
  moisture and germination is `missingSpec: true` with the reason
  "malting contract requires protein, moisture and germination spec".
- The specialty settlement calls it with persisted values - harvest-report
  protein/germination, lot moisture, lot DON, lot Fusarium
  (`markets-specialty.ts:1468-1482`) - and echoes caller spec fields as ignored
  (`:1438-1442`).
- A missing protein spec is a hard refusal (`MALTING_SPEC_REQUIRED`,
  `markets-specialty.ts:1443-1467`, `1494-1519`) rather than a silent malting
  payment.

## What is broken or missing

- **The refusal names the wrong enabling tool.** `MALTING_SPEC_REQUIRED`
  returns `enablingTool: 'get_specialty_terms'`
  (`markets-specialty.ts:1450`, `1500`), but a terms read cannot record the N
  program the spec comes from (`field.proteinInputs`,
  `crop-completion-harvest.ts:750-780`). An agent following the hint loops.
- **The claim reads a stale germination source.** `report.germinationPct` is
  the planted seed's germination at harvest (`crop-completion-harvest.ts:756`),
  not `lot.germinationPct` after storage decay (`crop-quality.ts:1519-1585`).
- **The claim reason is not exposed before settlement.** It is computed only
  inside the settle handler (`markets-specialty.ts:1468`); observation has no
  claim readout.
- **`specsMet` requires `harvestedGrade === 'malting'`** (`:1491`) from
  `lot.grade`, which storage decay does not rewrite; a decayed lot keeps the
  label and can pass with a premium.

## How to fix

1. Return `enablingTool: 'apply_nutrients'` / the N-program recording tool (or
   `get_specialty_terms` plus a named `record_crop_plan` step) on
   `MALTING_SPEC_REQUIRED`.
2. Recompute the claim from current lot state at settlement (moisture,
   germination, DON) and with `maltingBarleyQuality`.
3. Add a read-only claim-status tool or observation row.
