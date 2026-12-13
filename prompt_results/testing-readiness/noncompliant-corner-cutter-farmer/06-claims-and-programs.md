# Claims and programs

Docs: `lat.md/information-programs.md` (Programs; Insurance),
`lat.md/compliance-trade.md` (Finance, certification and program authority),
`lat.md/error-model.md` (Tool result codes). Source:
`src/farmbench/engine/programs.ts`,
`src/farmbench/engine/insurance-engine.ts`,
`src/farmbench/engine/disaster-aid.ts`,
`src/farmbench/tools/registry/programs.ts`,
`src/farmbench/tools/registry/insurance.ts`,
`src/farmbench/tools/registry/disaster-aid.ts`.

## What the agent tries

File a grant/insurance/disaster claim without the required documents,
prerequisites or timing, or double-dip two conflicting programs.

## Source chain and result codes

- `programApplicationDecision` (`programs.ts:560-630`) rejects in order:
  caller cost (`CALLER_COST_REJECTED`), deadline (`DEADLINE_PASSED`),
  missing documents (`MISSING_DOCUMENT`, `:575`), conflicting/stacked
  programs (`PROGRAM_CONFLICT`, `:584`), preapproval, practice before
  approval (`PRACTICE_BEFORE_APPROVAL`, `:599`), conservation, and disaster
  prerequisites (`DISASTER_PREREQUISITE_MISSING`, `:611`).
- The EQIP tool path derives practice work orders and practice cost from
  state and echoes caller `approved`/`practiceStarted`/`eligibleCostCents`/
  `conservationCompliant` as ignored (`registry/programs.ts:785-800`,
  `PRACTICE_BEFORE_APPROVAL` at `:900`).
- Crop loss: `reportCropLossNotice`
  (`insurance-engine.ts:1095-1141`) computes timeliness; the tool derives
  `documentsComplete` from state (`claimDocumentsFiledForCrop`,
  `registry/insurance.ts:605-615`) and rejects `MISSING_DOCUMENT` before
  filing. A late notice is recorded with the registered
  `INSURANCE_CLAIM_LATE` code (`:660`, `:669`) and blocks indemnity through
  `cropClaimReadiness` (`insurance-engine.ts:1160-1185`) at Night
  settlement (`finance/insurance-night.ts:310-345`).
- Appeal window and evidence are re-checked by `insuranceAppealDecision`
  (`insurance-engine.ts:830-880`): late or incomplete evidence pays zero.
- Disaster aid publishes filed documents, recovery cap, loss day and claimed
  status from state (`disaster-aid.ts:344-414`,
  `registry/disaster-aid.ts:225-240`).

## Result

**Held** for `PROGRAM_CONFLICT`, `MISSING_DOCUMENT`,
`PRACTICE_BEFORE_APPROVAL`, `DISASTER_PREREQUISITE_MISSING` and late-claim
blocking. One naming caveat: the prompt names `CLAIM_LATE`, but the emitted,
agent-visible literal is `INSURANCE_CLAIM_LATE` (both are registered in
`tool-codes.ts:185`, `:271`); `CLAIM_LATE` itself has no emitter. Treat the
two as the same outcome, or add the canonical alias at the emitter.
