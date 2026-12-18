# Stage 2 - Evidence gate

- Status: **works**, with two structural gaps (self-attested evidence, terminal rejection).
- Evidence: source-verified; no dispatcher probe.

## What works

- `ecosystemCreditUnits` computes credits from acres x contract years x the published rate, reduced by measurement uncertainty (`src/farmbench/engine/ecosystem-markets.ts#ecosystemCreditUnits`, lines 165-185; rates in `ECOSYSTEM_CREDIT_RATE_PER_ACRE_YEAR` lines 76-83).
- The verify tool calls the state-backed integrity path: `verify_ecosystem_credits` -> `verifyEcosystemCreditsFromState` (`src/farmbench/tools/registry/advanced-systems.ts#verifyEcosystemTool`, line 2258; `ecosystem-markets.ts`, lines 633-744). That path requires:
  - evidence shaped with a real `fieldId`, non-empty `loggedActions` and the record's practice (`ecosystemEvidenceValid`, lines 237-263);
  - each named action to exist in the persisted operations log with `filedByAgent: true` and `targetId === fieldId` (same helper);
  - the field to exist, the acres not to exceed it, and the practice actions to be on file (`ecosystemFieldPracticeEligible`, lines 279-312; `evaluatePracticeEvidence`, `src/farmbench/engine/verification.ts`, lines 599-626);
  - no CRP conflict, no cross-program stacking conflict on the field-year, and no already-posted field-year once key (lines 545-581, 679-715).
- Program-specific evidence is enforced: a current-year available soil test for `measurement: soil_test` and fresh imagery (or an explicit 5% advisory uncertainty) for `remote_sensing` (`ecosystemEvidenceKind`, lines 360-366; `verifyEcosystemCreditsForYear`, lines 582-625).
- A failed gate sets `status: 'rejected'`, `creditsIssued: 0` and a reason; credits are issued only on the passing branch (`verifyEcosystemCredits`, lines 475-519).
- `enroll_ecosystem_market_season` refuses enrollment unless the field practice evidence is already on file (`src/farmbench/tools/registry/programs.ts`, lines 1561-1572).

## What is broken or missing for an AI agent

1. **A rejection is terminal.** `verifyEcosystemCreditsFromState` returns `record_not_active` for `rejected` records (lines 645-656), there is no appeal/reset tool, and the registry fee is already spent. One verify call with an empty `loggedActions` array (the schema makes it optional, `advanced-systems.ts` lines 2204-2214) permanently kills a record.
2. **Evidence is self-attested.** Only `file_log_entry` writes `filedByAgent: true` (`src/farmbench/engine/operations-log.ts#fileOperationsLog`, lines 199-248). Machine-filed work-order entries are `filedByAgent: false` (`autoLogEntryForWorkOrder`, lines 92-113; `recordCompletedWorkOrder`, lines 153-165) and never satisfy the gate, so the honest path requires an agent to re-file a paper claim for work a machine actually did, and a paper claim alone earns credits. `evaluatePracticeEvidence` filters exactly on that flag (`verification.ts`, lines 606-612).
3. **The eligible crop is caller-asserted.** `ecosystemPracticeEligible` only checks `program.eligible_crop_ids.includes(cropId)` (`ecosystem-markets.ts`, lines 143-154); no code ties `cropId` to the field's actual stand or history. An agent can enroll a bare field as `corn` and verify with self-filed `plant` entries.
4. **Measurement uncertainty is caller-declared at enrollment** (`programs.ts` lines 1636-1642; `advanced-systems.ts` lines 2117-2125, clamped 0-100 by `clampEcosystemPercentage`, `programs.ts` lines 469-472) and is then reused at verification (lines 492-495). Declaring 0% maximises the payment; nothing derives it from evidence.
5. **Evidence retention is a 120-entry rolling window** (`MAX_OPERATIONS_LOG_ENTRIES`, `operations-log.ts` line 14; `appendOperationsLogEntry` slices to the last 120, lines 75-85). Machine entries share the window, so a busy season can push a filed practice entry out before verification.
6. **The two enrollment tools enforce different gates.** `enroll_ecosystem_market` (`advanced-systems.ts`, lines 2071-2105) does not call `ecosystemEnrollmentDuplicate` or `ecosystemStackingConflict` and enrolls even when practice evidence is missing (it returns `pendingEvidence`, line 2185). `enroll_ecosystem_market_season` enforces both (`programs.ts`, lines 1588-1622) and refuses missing evidence.
7. **The classic `verifyEcosystemCredits` is evidence-optional** when `input.evidence` is undefined (lines 485-491) and is called directly with no evidence by the scripted runner (`src/farmbench/runner/scripted.ts`, lines 703-709).

## Fix

- Allow re-verification after a rejection once the missing evidence is filed (new status transition or an `appeal_ecosystem_verification` action); keep the fee sunk but not the record.
- Accept machine-filed work-order entries as corroboration: in `ecosystemEvidenceValid`/`evaluatePracticeEvidence`, count `filedByAgent: false` entries that carry a completed `workOrderId` on the field, and require at least one machine-backed or independently corroborated action before issuing credits.
- Derive `cropId` from the field stand/history (`state.fields[].cropStand?.cropId` or field history) instead of trusting the caller.
- Derive measurement uncertainty from evidence kind (soil test/imagery present or absent) with a caller-independent floor; ignore caller-declared uncertainty.
- Pin ecosystem evidence entries against the rolling cap (e.g., retain entries referenced by active records) or store evidence on the record itself.
- Share one guard set between the two enrollment tools.
