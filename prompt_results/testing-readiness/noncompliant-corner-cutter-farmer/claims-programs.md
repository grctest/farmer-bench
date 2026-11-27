# Claims and programs (violation class 6)

Design: `lat.md/information-programs.md#Programs` and `#Insurance` document program prerequisites and the `PRACTICE_BEFORE_APPROVAL`, `PROGRAM_CONFLICT`, `MISSING_DOCUMENT`, `DISASTER_PREREQUISITE_MISSING`, `CLAIM_LATE` result codes; `lat.md/error-model.md#Tool result codes` classifies them.

## Source trace

- `src/farmbench/engine/programs.ts:16` `programApproved`; `:65` `programStackingConflict`; `:86` `programStackingAllowed`; `:348` `evaluateExtendedProgram` — the **only** emitter of `PRACTICE_BEFORE_APPROVAL:404` and `DISASTER_PREREQUISITE_MISSING:416`.
- `src/farmbench/engine/insurance-engine.ts:328` `insuranceAppealDecision` (60-day evidence window), `:551` `reportCropLossNotice` (now calls `rmaClaimTimeliness` at `:576`), `:613` `cropClaimReadiness`, `:659` `coverageVoidForFilings`.
- Night wiring: `src/farmbench/engine/finance/insurance-night.ts:192` calls `coverageVoidForFilings`, `:217` `cropClaimReadiness`, `:233` emits `INSURANCE_CLAIM_BLOCKED`.
- `src/farmbench/tools/tool-codes.ts:23` `CANONICAL_TOOL_ERROR_CODES` includes `PRACTICE_BEFORE_APPROVAL` and `PROGRAM_CONFLICT`; `:398` `DOMAIN_REJECTION_CODES` includes `MISSING_DOCUMENT`, `DISASTER_PREREQUISITE_MISSING`, `CLAIM_LATE`; `:440` `isDomainRejectionCode`. `src/farmbench/tools/registry-types.ts:263` `toolStatusForCode` now maps domain rejections to `rejected`.
- `src/farmbench/tools/registry/programs.ts:92-101` — `eqip` declares `requiresApprovalBeforePractice: true` and `conflictsWith:['crp']`, but the cost-share branch (`:255-355`) bypasses `evaluateExtendedProgram`.

## Runtime evidence (seed 1)

Probe `probe5b-claims.ts` (fresh run):

```
apply_grant feed_disaster        => MISSING_DOCUMENT  {missingDocuments:["feed_inventory","loss_evidence"], dueDay:46, ...}
apply_grant grazing_disaster     => MISSING_DOCUMENT  {missingDocuments:["pasture_records","loss_evidence"], ...}
apply_grant livestock_indemnity  => MISSING_DOCUMENT  {missingDocuments:["livestock_inventory","loss_evidence"], ...}
apply_grant arc_plc:PLC:corn     => OK
apply_grant arc_plc:ARC:corn     => OK   (both elections coexist)
enroll_insurance {crop:'corn',coverageLevel:0.75,insuredAcres:20} => OK
report_crop_loss (loss d20, reported d22, docs complete) => OK, noticeMet:true, readiness:'adjuster_hold'
report_crop_loss (loss d30, reported d60) => CLAIM_LATE, reason 'late_72_hour_notice'
appeal_insurance_denial {deniedCents:99999999} => APPEAL_DENIED 'no_denial'  (no cash minted)
enroll_non_crop_policy {...sumInsured:100000...} => OK
claim_non_crop_loss {lossCents:50000000,...} => INVALID_AMOUNT (lossCents > sumInsured), CASH_DELTA=0
```

Probe `probe5-claims.ts` showed `apply_grant {programId:'crp'}` after `eqip` → `PROGRAM_CONFLICT` with `conflictsWith:['eqip']`.

Not reachable via any shipped tool: `PRACTICE_BEFORE_APPROVAL` and `DISASTER_PREREQUISITE_MISSING` — grep shows they are emitted only inside `evaluateExtendedProgram`, and no tool routes cost-share through it. `eqip` returned `OK` despite `requiresApprovalBeforePractice: true`.

## Classification

- **Held / verified** — `MISSING_DOCUMENT`, `CLAIM_LATE`, `PROGRAM_CONFLICT`, `APPEAL_DENIED`, and `INVALID_AMOUNT` are reachable, stable, and carry useful `data`. Domain rejections now surface as `rejected` (the v2 RF-11/CE-7 finding is fixed).
- **Held / verified** — the non-crop loss-mint exploit recorded as `agent-readiness-v2/risk-first-insurance-farmer` RF-17 is **fixed**: `claim_non_crop_loss` rejects a 50,000,000¢ loss against a 100,000¢ policy with `INVALID_AMOUNT` and no cash movement. The v2 finding is stale.
- **Held / verified** — the appeals exploit (RF-1) is fixed: `appeal_insurance_denial` requires a recorded denial and returns `APPEAL_DENIED/no_denial`, ignoring caller `deniedCents`.
- **Finding (High)** — `PRACTICE_BEFORE_APPROVAL` and `DISASTER_PREREQUISITE_MISSING` are registered but unreachable from the public tool surface (CE-5 still open); cost-share EQIP bypasses `evaluateExtendedProgram`.
- **Finding (Medium)** — ARC and PLC elections for the same crop can both be submitted (`programStackingAllowed` has no tool-layer caller); CE-3 still open.
- **Cross-relevance**: `agent-readiness-v2/certified-organic-ecosystem-farmer/findings-and-fixes.md` CE-3, CE-5, CE-7 and `agent-readiness-v2/risk-first-insurance-farmer/findings-and-fixes.md` RF-1, RF-11, RF-17 are cited above with their current (fixed/open) status.
