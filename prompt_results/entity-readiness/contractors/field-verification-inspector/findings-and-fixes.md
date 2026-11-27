# Findings and fixes — field verification inspector

Ranking: **0 Critical / 4 High / 6 Medium / 3 Low**. Every finding is `source-verified` from current source; none relies on a runtime probe. Prior audits contained no finding IDs for this entity, so IDs are new (`FVI-*`).

## High

### FVI-01 — The 5,000¢ clean-audit credit never posts to cash or the ledger

**Evidence.** `src/farmbench/engine/verification.ts#recordVerificationOutcome` (543-575) writes only `extendedSystems.verification.traceabilityCreditCents`. `src/farmbench/engine/scoring.ts#environmentalQualityBreakdown` (406-425) adds it to book NAV at par (`navCore` 498/526, `scoreFarmRun` 813/851). The only `postLedgerEntry` calls in this service are ISSUE costs at `src/farmbench/tools/registry/scheduler.ts:823-839,874-898` and `src/farmbench/tools/registry/scheduler-verification.ts:38-46`. Cash changes only after those ISSUE postings (`scheduler.ts:843-846,894-897`). Stage 10 of the prompt requires the credit to post once through `postLedgerEntry` with cash and NAV reflecting it at the same tick.

**Impact.** The advertised economic outcome is not settled; NAV rises $50 with no cash inflow, and the book bucket can be earned with minimal effort.

**Exact fix.** In `verification.ts#recordVerificationOutcome`, detect the 0→5000 transition (`previous credit = cleanAuditCreditCents(state) === 0 && new credit === CLEAN_AUDIT_CREDIT_CENTS`) and call `src/farmbench/engine/ledger.ts#postLedgerEntry` with a balanced, idempotent entry (e.g. debit `receivables`/`other_income` asset and credit `cash`), then set `finance.cashCents` from `accountBalanceCents(ledger,'cash')` (`ledger.ts:194`). Guard with a stable key on the verification state (e.g. `creditSettlementYearIndex`) so a second clean check cannot re-post, and keep `traceabilityCreditCents` as the single NAV book source.

**Positive regression.** Drive an all-clean check (owner inspector, fresh machine, filed log entry) and assert one ledger entry exists, `finance.cashCents` increases by exactly 5,000, and `computeNav` increases by 5,000 with no double count.

**Negative regression.** Re-run a clean check in a later round / next day; assert no second ledger entry, cash increases only once, and an ISSUE check posts zero credit.

### FVI-02 — `feed_audit` and `bin_probe` grade caller-supplied readings, not persisted truth

**Evidence.** `verification.ts#evaluateVerificationCheck` reads `rationComponentsFed/Expected` (`259-287`) and `grainMoisturePct` (`317-324`) from `input.auditReadings`; the handler sources them from agent arguments (`scheduler.ts:618-632`, passed at `646-656`). Persisted truth exists but is unused: `src/farmbench/engine/state/storage-state.ts#InventoryLotState.moisturePct` (40) and `src/farmbench/engine/state/types.ts#rationSpecs` (469). The prompt (stages 7/9) requires bin probes to respect real grain moisture and feed audits to read actual records.

**Impact.** An agent can pass a wet bin or short ration by supplying favorable numbers, and a spoofed bin probe also docks real inventory value (`scheduler.ts:848-870`) — a caller-controlled outcome with a real economic effect.

**Exact fix.** Extend `verification.ts#verificationEvidenceForState` to derive readings from state (lot `moisturePct` for the matched harvest crop; ration spec component count for the herd/task being audited) and have `scheduler.ts#verify_field.invoke` pass those derived values, ignoring caller readings (echo them in `ignoredArgs` if desired). Keep an explicit `NO_MOISTURE_READING`/`NO_RATION_RECORD` reason when no persisted reading exists instead of silently passing.

**Positive regression.** With a persisted 18% lot moisture, a `bin_probe` returns ISSUE_FOUND `high_moisture_storage`; with 12% and in-range combine settings it returns PASS.

**Negative regression.** Supply `grainMoisturePct: 5` for an 18% stored lot and `rationComponentsFed: 8` against a 5-component spec — assert the call is rejected or the readings are ignored, and no favorable PASS is produced.

### FVI-03 — Skill, condition and calibration gates use the caller-chosen inspector's resources

**Evidence.** `scheduler.ts:572-607` resolves `machineId`/`operatorId` from call arguments; `machineCondition: machine.condition` (635) and `workerSkill: worker?.skill ?? 1.5` (637) are passed to the evaluator, with calibration derived from the chosen machine (`638-645`). `verification.ts#verificationEvidenceForState` (110-133) already derives `workerSkill` from the matched order's `operatorId`, but the handler overrides it with its explicit value (`157-163`). `WorkOrderState` carries `machineId` and `operatorId` (`work-orders.ts:277-278`). Owner `W-owner` yields skill 1.5, always above `DIG_MIN_SKILL=0.5` (`verification.ts:86`).

**Impact.** A poor job done with a worn machine by a low-skill worker can be passed by inspecting with a fresh machine and a high-skill (or owner) operator. The check grades the inspector, not the work.

**Exact fix.** In `scheduler.ts#verify_field.invoke`, derive inspection inputs from `prior.machineId` and `prior.operatorId` (machine condition, calibrationDays, worker skill) via a single state-derived helper; keep caller-provided `machineId`/`operatorId` only for booking the inspector's time, or drop them. Remove the explicit `workerSkill`/`machineCondition` overrides so `verification.ts#verificationEvidenceForState` becomes the authoritative path.

**Positive regression.** A plant order bound to a low-skill operator and a condition-40 planter yields ISSUE_FOUND `low_skill_setup` and `worn_machine:40`, regardless of who inspects.

**Negative regression.** Inspecting that same order with a fresh machine and `operatorId: W-owner` still fails; a clean order inspected by a low-skill operator does not spuriously fail on the inspector's skill.

### FVI-04 — A check can PASS on an incomplete work order

**Evidence.** `scheduler.ts:529` selects the prior order with `state.workOrders.find(id)` and never checks `status`. `work-orders.ts#createWorkOrder` stores `effectData` at creation (452) with `status: 'proposed'` (441). `verification.ts#evaluateVerificationCheck` reads `effectData.kind` (e.g. 181-184, 340-344) without a status precondition.

**Impact.** Filing before the work occurs yields a PASS and, if the other gates are clean, the NAV credit — the opposite of stage 4's expected failure.

**Exact fix.** In `scheduler.ts#verify_field.invoke`, after resolving `prior` (529), reject when `prior.status !== 'complete'` with a new specific code `WORK_ORDER_NOT_COMPLETE` including `status` in `data`; add the code to `src/farmbench/tools/tool-codes.ts#CANONICAL_TOOL_ERROR_CODES` so it maps to `rejected`. Optionally require `prior.createdTick <= state.clock.ticks` and a bounded recency window.

**Positive regression.** A `complete` plant order with in-range effect data passes `dig_check`; a `proposed` order with identical data is rejected with `WORK_ORDER_NOT_COMPLETE` and unchanged state.

**Negative regression.** A `queued`/`active`/`cancelled` order cannot be verified; no verification record or credit is written on the rejection, and the dispatcher maps the code to `rejected`.

## Medium

### FVI-05 — No agent-facing verification status / readiness surface

**Evidence.** `verification.ts#verificationFieldsFor` (578-619) and `scoring.ts#stewardshipSignals` (775-791) are consumed only by final scoring (`scoring.ts:851`). `src/farmbench/engine/observe.ts#buildObservation` (1669) projects operations-log alerts via `src/farmbench/engine/observe-views.ts:2132` but no verification fields; `src/farmbench/tools/registry/records.ts` exposes `file_log_entry` and `get_records_status` only.

**Impact.** The agent cannot see accumulated PASS/ISSUE outcomes, rework totals, missing-record counts, chain-duty completeness, or whether/how the 5,000¢ gate is currently satisfied — a major observability and recovery gap.

**Exact fix.** Add a read-only tool (e.g. `get_verification_status`, domain `documents`/`scheduler`, phase `*`) whose handler returns `verificationFieldsFor(state)`, `cleanAuditCreditCents(state)` and the unmet prerequisites; register it once in `src/farmbench/tools/registry/records.ts#recordsToolEntries`. Add a verification alert to `src/farmbench/engine/observe.ts#buildObservation` naming that tool when an ISSUE exists or gates are unmet.

**Positive regression.** After one clean check, the status tool reports `checks:1, issues:0, auditReady:true, cleanAuditCreditCents:5000`; observation names the status tool when gates are unmet.

**Negative regression.** After an ISSUE, status reports the failing reasons and `cleanAuditCreditCents:0`; no hidden state is leaked and the tool is callable in reflection/night as read-only.

### FVI-06 — Chain-duty completeness gate is vacuous when no chain audit exists

**Evidence.** `verification.ts:616` requires `audit.complete === audit.total`; `src/farmbench/engine/chain-audit.ts#chainAuditReport` (70-78) returns `{complete:0,total:0}` when `state.chainAudit.records` is empty, so `0 === 0` passes. `chainAuditTraceable` (90-94) already requires `total > 0`.

**Impact.** One of the "every gate is clean" preconditions is satisfied by omission, making the credit cheaper than advertised.

**Exact fix.** In `verification.ts#verificationFieldsFor`, use `src/farmbench/engine/chain-audit.ts#chainAuditReport(state).traceable` instead of `audit.complete === audit.total`, or explicitly document that chain audits are optional and remove the gate; decide and test one contract, not both.

**Positive regression.** With all lifecycle duties recorded `complete`, `traceable` is true and `auditReady` can be satisfied.

**Negative regression.** With zero chain records, or one `missing` duty, `auditReady` is false and `cleanAuditCreditCents` returns 0.

### FVI-07 — Repeated checks re-pay and re-post priced ISSUE responses

**Evidence.** Dispatcher idempotency key includes `roundsUsed` when no `callId` (`src/farmbench/runner/dispatcher.ts#idempotencyKey` 775-793, used at 804-806), so an identical `verify_field` call in a later round is a fresh execution. The handler re-creates the verify order (`scheduler.ts:674-695`), re-pays wages (`718-741`) and re-posts the ISSUE cost (`753-900`; `scheduler-verification.ts:38-46`). The credit is binary (`verification.ts:622-624`) so it does not stack.

**Impact.** Double-charging without additional benefit; a repeated feed/calibration/missing-record ISSUE can cost 1,500¢/5,000¢/up to 5,000¢ each time.

**Exact fix.** Make the handler idempotent on `(prior.id, checkKind, yearIndex, day)`: if a verification outcome for that key already exists in `state.extendedSystems.verification.outcomes`, return the prior result (with the existing `orderId` and `finding`) without posting costs or wages; otherwise append once. Add a per-check stable `key` to `VerificationRecord` (`verification.ts:514-522`) and a lookup in `recordVerificationOutcome`.

**Positive regression.** Two identical ISSUE checks in the same round return one result (already covered by dispatcher cache); two checks in different rounds produce one charge and one record.

**Negative regression.** Checking a *different* prior order or a *different* check kind still executes and charges normally; guard paths remain non-destructive.

### FVI-08 — ISSUE findings are sticky; rework never clears them

**Evidence.** `verification.ts#recordVerificationOutcome` appends outcomes capped at 24 (`556-559`) and `verificationFieldsFor.auditReady` requires **every** stored outcome to be PASS (`612-617`). There is no update/clear path for a prior failed outcome after rework.

**Impact.** One ISSUE blocks the 5,000¢ credit for up to 24 further checks (effectively the season), so the advertised "fix the issue and keep all gates clean" recovery path does not exist in the credit gate.

**Exact fix.** Key outcomes by `(workOrderId, checkKind)` and make the latest outcome for a key supersede earlier ones (`verification.ts#recordVerificationOutcome`): rework produces a new passing outcome that replaces the failed record, while a bounded history of superseded records is kept for audit. Recompute `missingRecords`/`issues` from the current set only.

**Positive regression.** An ISSUE followed by a successful recheck on the same work flips `auditReady` true and `cleanAuditCreditCents` to 5,000 (with other gates clean).

**Negative regression.** Before rework, `auditReady` remains false; a failing recheck does not clear the prior ISSUE; history still retains both records for audit.

### FVI-09 — Exported `verify_field` schema does not enumerate the eight check kinds

**Evidence.** The tool has no hand-written `inputSchema` (`scheduler.ts:511-519`), so `registry.ts:386-397` uses `fallbackInputSchema`; `input-schema-fallbacks.ts#toolArgSchema` returns `{}` for `checkKind` (904-920). The closed list exists at `foundation-seams.ts#VERIFY_CHECK_KINDS` (60-69) and is validated only at runtime (`scheduler.ts:562-570`). No `required` alternative exposes `workOrderId`/`machineId`/`operatorId` either.

**Impact.** A schema-driven agent cannot discover the eight alternatives or the required argument set from the tool schema; only the prose description helps.

**Exact fix.** Add a hand-written `inputSchema` to the `verify_field` entry in `scheduler.ts` with `checkKind: { type:'string', enum:[...VERIFY_CHECK_KINDS] }`, typed `workOrderId`/`machineId`/`operatorId`/`zoneId` properties and `anyOf`/`required` alternatives (mirroring `registry.ts#withRequiredArgs`). Do the same for `verify_ecosystem_credits` evidence shape in `advanced-systems.ts#verifyEcosystemTool`.

**Positive regression.** `exportToolSchemas()` shows the eight-value enum and required alternatives; a provider call with a valid kind validates on the first attempt.

**Negative regression.** A bogus kind is rejected by schema validation before the handler (`VALIDATION_ERROR`), and omitting an identifying argument is rejected with a structured issue.

### FVI-10 — Verification seam has no invariant validation

**Evidence.** `src/farmbench/engine/state/invariants.ts#assertStateInvariants` (89) validates work-order/effect coupling (`478-491`) but no verification record/credit field; no `invariants*.ts` references `extendedSystems.verification` (only `invariants-advanced-systems.ts:939-940` references ecosystem `lastVerificationYearIndex`).

**Impact.** Corrupt or caller-influenced verification state (out-of-range rework hours, credit not equal to the gate result, oversized outcome arrays) would not fail fast on tick or persisted read.

**Exact fix.** Add `assertVerificationState(state)` in `src/farmbench/engine/state/invariants-extra.ts` and call it from the hub (`invariants.ts:89`-body): outcomes ≤ `MAX_VERIFICATION_OUTCOMES`, integer `reworkHours >= 0`, check kinds in `VERIFY_CHECK_KINDS`, `traceabilityCreditCents` either absent or exactly `cleanAuditCreditCents(state)`.

**Positive regression.** A valid clean-audit state passes `assertStateInvariants` and `runTick`.

**Negative regression.** Manually setting `traceabilityCreditCents` to 1 or adding an invalid check kind throws a typed invariant failure on the next tick/persisted read.

## Low

### FVI-11 — Missing-record evidence is not field-scoped

**Evidence.** `src/farmbench/engine/operations-log.ts#loggedActionsFor` (159-164) returns every entry's `action` regardless of `targetId` or `filedByAgent`; `verification.ts:175-178` checks `loggedActions.includes(requiredRecord)`.

**Impact.** A plant log entry on field A clears the `missing_record:plant` finding for a check on field B, weakening the operations-log gate that feeds `auditReady`.

**Exact fix.** In `scheduler.ts#verify_field.invoke`, pass a field-scoped action list (filter `state.extendedSystems.operationsLog` to `entry.targetId === prior.fieldId`) to `evaluateVerificationCheck` instead of `loggedActionsFor(state)`; keep `loggedActionsFor` for advisory reads.

**Positive regression.** A filed plant entry on the inspected field clears the missing-record finding; no entry keeps it.

**Negative regression.** A plant entry on a different field leaves `missing_record:plant` and triggers the priced re-file path (`scheduler-verification.ts#priceMissingRecord`).

### FVI-12 — Passing inspections are standing-neutral beyond the credit

**Evidence.** `scheduler.ts:796-819` lowers neighbour standing by 5 on a failed `spray_card`; `scoring.ts:366-377` prices standing at 400¢/point around neutral 50. `verification.ts#verificationFieldsFor` (578-619) reads no community state, and no pass-side standing move exists in `scheduler.ts:520-948`.

**Impact.** There is no reputation reward for clean inspections — only the NAV credit — while a failure carries a standing penalty. Flagged explicitly as required by stage 11.

**Exact fix.** Either add a bounded pass-side band move with a live caller (e.g. `community.ts#applyStandingEvent` invoked on all-PASS verification with a per-year cap) or document in `lat.md/compliance-trade.md` that verification is standing-neutral on pass except for the credit. Avoid a pass-side move without a live caller (advisory-only code is itself a finding).

**Positive regression.** If implemented, repeated clean checks raise standing only up to the cap and NAV reflects the bounded change.

**Negative regression.** If documented as neutral, clean checks leave neighbour standing unchanged; failed spray-card checks still reduce it by 5.

### FVI-13 — Standalone audits require a machine and the `check_kind` alias is absent

**Evidence.** `scheduler.ts:572-581` rejects when no `machineId` resolves, even for `feed_audit`/`calibration_check`, which name no field operation (`verification.ts:27-28`, `331-338`, `259-287`). The exported fallback table lists `checkKind` but not `check_kind` (input-schema-fallbacks JSON, `verify_field` entry), while the handler accepts both (`scheduler.ts:550-555`).

**Impact.** Minor agent friction: a standalone audit cannot be filed without inventing a machine, and a snake_case caller cannot express the check kind through the closed schema.

**Exact fix.** Skip machine resolution for check kinds whose `calibrationKindForCheck` is `null` and that name no field operation (standalone audits), while still binding an operator for pay; add `check_kind` to the `verify_field` fallback key table / hand-written schema aliases (`input-schema-fallbacks.ts#fallbackArgKeysFor` and `registry-types.ts#TOOL_ARG_ALIASES`).

**Positive regression.** `feed_audit` succeeds with `operatorId` and readings but no machine; `check_kind: 'dig_check'` validates and normalizes to `checkKind`.

**Negative regression.** Behind-the-machine kinds still require a real machine; an unknown machine for those kinds returns `UNKNOWN_ID` with unchanged state.
