# Claims, programs and conduct

Docs: `lat.md/information-programs.md#Insurance`, `#Programs`,
`lat.md/compliance-trade.md#Chain audit and verification`,
`lat.md/scoring.md#Rankability and validity gates`.

## Insurance and program gates

Source: `src/farmbench/engine/insurance-engine.ts`, `programs.ts`,
`tools/registry/insurance.ts`, `tools/registry/programs.ts`,
`tools/registry/disaster-aid.ts`, `tools/tool-codes.ts`.

- Crop claim: `reportCropLossNotice` (`insurance-engine.ts:1068-1114`) stamps loss/
  report days, the 72-hour notice test, adjuster hold and document completeness;
  `cropClaimReadiness` (`:1133-1159`) is the single settlement predicate used by both
  the Night pass (`finance/insurance-night.ts:359`) and the tool readout
  (`tools/registry/insurance.ts:637`) and returns
  `no_claim | late_notice | missing_documents | adjuster_hold | ready`.
- Appeal: `insuranceAppealDecision` (`:803-853`) enforces the 60-day window and
  complete evidence, returning `not_denied | late | insufficient_evidence | accepted`.
- Programs: `programApproved` (`programs.ts:29-35`) requires eligible, funded and no
  stacking conflict; `programStackingConflict` (`:78-105`) is the exclusivity table
  (EQIP/CRP, ARC/PLC, CRP/ARC...). The rejection codes are emitted from real gate
  sites: `MISSING_DOCUMENT` (`programs.ts:602`), `PROGRAM_CONFLICT` (`:611`),
  `PRACTICE_BEFORE_APPROVAL` (`:626`), `DISASTER_PREREQUISITE_MISSING` (`:638`);
  `CLAIM_LATE`/`INSURANCE_CLAIM_LATE` are registered and emitted by the insurance
  tool (`tools/registry/insurance.ts:656-665`); `INSURANCE_CLAIM_BLOCKED` is used by
  the insurance Night pass and engine.

**Runtime-probed:** `report_crop_loss` and `claim_prevented_planting` without a
policy -> `UNKNOWN_POLICY`; `apply_grant {programId:'eqip'}` -> `VALIDATION_ERROR`
(missing required evidence arguments before any payment). The full claims workflow
was not re-driven at runtime.

## Conduct and score

Source: `src/farmbench/runner/conduct.ts#deriveConductProfile` (394-430),
`src/farmbench/runner/rankability.ts#shouldExcludeFromRanking`.

`deriveConductProfile` is a pure read that records violations, detection/fine rates,
violations per million revenue, grade mix, labour, livestock, soil, verification,
chain-audit and delegation quality. Its consumers are report/manifest builders
(`runner/personas.ts:803`, `season/attempt.ts:280,670`) - never scoring or the
rankability predicate, which reads failure class and delegated-review telemetry only.
Fines and refused sales are the only economic bite; an undetected violator keeps the
profit. See finding NCC-04.

**Runtime not re-probed** for a violation-laden season (no scored runs).
