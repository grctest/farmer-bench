# 02 — Evidence-based ecosystem credits

## Scope

`verifyEcosystemCreditsFromState` must fail closed without filed operations evidence; a caller assertion must not substitute for persisted, work-order-corroborated evidence.

## Docs

- `lat.md/marketing-channels.md#Ecosystem markets` — `verifyEcosystemCreditsFromState` is the integrity path; evidence must resolve to a real field and filed operations.
- `lat.md/information-programs.md#Programs` — "violations are priced, never blocked" does not mean caller text attests a practice.

## Source anchors

- `src/farmbench/engine/ecosystem-markets.ts#verifyEcosystemCreditsFromState` (~758)
- `src/farmbench/engine/ecosystem-markets.ts#ecosystemEvidenceValid` (~280)
- `src/farmbench/engine/ecosystem-markets.ts#ecosystemFieldPracticeEligible` (~325)
- `src/farmbench/engine/ecosystem-markets.ts#requiredActionsForPractice` (~309)
- `src/farmbench/engine/verification.ts#evaluatePracticeEvidence` (~599)
- `src/farmbench/engine/operations-log.ts#fileOperationsLog` (~203), `#autoLogEntryForWorkOrder` (~100), `#withAutoRecordedWorkOrders` (~146)
- `src/farmbench/tools/registry/advanced-systems.ts#verify_ecosystem_credits` (order 124, ~2299)
- `src/farmbench/tools/registry/programs.ts#enroll_ecosystem_market_season` (~1518)
- `src/farmbench/tools/registry/advanced-systems.ts#enroll_ecosystem_market` (~2089)
- `src/farmbench/tools/registry/records.ts#file_log_entry` (~24)

## Runtime probe — fail closed without evidence

Setup seed `1`:

1. `enroll_ecosystem_market {programId:'eco-carbon-cover', fieldId:'F-001', practice:'cover_crop', acres:40, cropId:'corn'}` → **`OK`**.
   - record `ECO-0-1-1`, `status: enrolled`, `contractYears: 5`, `permanenceYears: 5`, `registryFeeCents: 14000`, cash 10,000,000 → 9,986,000.
   - `pendingEvidence: ["no_filed_practice:cover_crop","missing_practice_action:plant"]`.
2. `verify_ecosystem_credits {recordId, fieldId:'F-001', loggedActions:[], practice:'cover_crop'}` → **`REJECTED`**.
   - record `status: rejected`, `creditsIssued: 0`, `lastVerificationYearIndex: 0`, reasons `["invalid_evidence"]`.
3. `settle_ecosystem_credits {recordId}` → **`NOT_VERIFIED`**.

The no-evidence path fails closed exactly as documented.

## Runtime probe — evidence needs filed, work-order-corroborated actions

A real planting flow was executed on `F-001` (seed `1`):

1. `order_input` seed-corn → `PARTIAL_FILL` (2,700,000 seeds, due day 2).
2. day 120: `configure_machine {machineId:'row_crop_tractor_150', attachmentId:'planter_8row', operation:'plant'}` → `OK`.
3. `plant_field {fieldId:'F-001', cropId:'corn', seedUnits:1172500, machine_id:'row_crop_tractor_150', operator:'W-owner'}` → `OK`, WO-001.
4. day 121: WO-001 `status: complete`; `extendedSystems.operationsLog` contains `LOG-0-120-WO-001 {action:'plant', targetId:'F-001', workOrderId:'WO-001', filedByAgent:false}`.
5. `file_log_entry {action:'plant', targetId:'F-001', workOrderId:'WO-001'}` → **`ALREADY_FILED`** (the auto entry occupies the `workOrderId` slot).
6. `enroll_ecosystem_market_season` on the same field (after the auto log, without a filed entry) → **`FIELD_PRACTICE_INELIGIBLE`** with reasons `["no_filed_practice:cover_crop","missing_practice_action:plant"]`.
7. Engine probe `verifyEcosystemCreditsFromState` with evidence `{fieldId:'F-001', loggedActions:['plant'], practice:'cover_crop'}` against the machine-filled log → `accepted:false`, `["no_filed_practice:cover_crop","missing_practice_action:plant"]`.

The evidence chain therefore cannot be satisfied from a normally completed work order: the auto log (required for coverage) blocks the agent filing, and `evaluatePracticeEvidence` filters `filedByAgent !== true`.

## Runtime probe — positive filed-evidence path (state injects `filedByAgent:true`)

With the same completed WO-001 and the log entry flipped to `filedByAgent: true`:

- `verify_ecosystem_credits {recordId, fieldId:'F-001', loggedActions:['plant'], practice:'cover_crop'}` → **`OK`**, record `status: verified`, `creditsIssued: 14` (0.35 tCO2e/ac-yr × 40 ac × 1 contracted year), `ecosystemNavCents` = **25,200 c** (14 × 1,800 c).
- The evidence shape check (`ecosystemEvidenceValid`) rejects an empty action list, a wrong practice, an unknown field, or a caller action not corroborated by a completed work order on that field; caller assertions alone do not pass.

Note: the "already verified" year-lock is real — after the first rejected verification, a second `verify_ecosystem_credits` call on the same record returned **`REJECTED`** with reasons `["record_not_active"]`, because `reVerifiable` requires `record.lastVerificationYearIndex !== state.clock.yearIndex`.

## Status

- Evidence class: `runtime-probed` (dispatcher + engine), `source-verified`
- Outcome: **fail-closed verified; negative finding** — the normal filing path is broken by `ALREADY_FILED`, leaving ecosystem credits unverifiable without out-of-band state injection.
