# Findings and fixes — movement-certificate farmer

All findings below are **source-verified** from current `src/farmbench` unless labelled otherwise. No tests were run. No source/config/catalog/doc files were modified.

## Severity summary

| ID | Severity | One-line | Primary symbol |
|---|---|---|---|
| MV-F1 | High | Movement permit omits quarantine/control-zone/material-vector gates the sale gate enforces | `src/farmbench/engine/livestock-movements.ts#issueMovementCertificate` (:277-278) |
| MV-F2 | High | Movement paperwork writes no chain-audit evidence; no public verification action samples movements | `src/farmbench/engine/chain-audit.ts#recordChainAudit` (:132-137) + `src/farmbench/engine/lifecycle-chains.ts` (`records` duty :307-313) |
| MV-F3 | Medium | Provider-visible `manage_livestock` schema omits handler-required movement args/aliases | `src/farmbench/tools/registry.ts#mutationToolArgKeys` (:391-413) |
| MV-F4 | Medium | `standstill_status`/enabling hints report only disease quarantine | `src/farmbench/engine/livestock-reportable.ts#standstillStatus` (:281-305) |
| MV-F5 | Low | `MOVEMENT_RECORD_CAP` local 256 literal can drift from `HERD_MOVEMENT_CAP` | `src/farmbench/engine/livestock-cohorts.ts#MOVEMENT_RECORD_CAP` (:71) |
| MV-F6 | Low | `cull_livestock` refusal omits `enablingTool`/`blockingTreatmentId` parity | `src/farmbench/tools/registry/animal-care.ts:1291-1313` |

---

## MV-F1 (High) — movement permit enforces a narrower standstill set than the sale gate

**Finding.** `issueMovementCertificate` computes `standstill = herd.disease?.quarantined === true || arrival.blocked` (`livestock-movements.ts:277`). The authoritative sale gate additionally blocks on `quarantineUntilDay > ordinal` (bought-in quarantine, `livestock-sale-gate.ts:541-553`), active or pending material-vector episodes (`:554-592`), standstill radius and control zone (`:593-646`), and clinical sickness (`:505-514`). A herd in bought-in quarantine, carrying a fresh `MATVEC` marker, or inside a reported HPAI control zone can therefore be issued a valid-looking movement certificate and gain a `transfer` row on the same day the sale gate refuses the sale. This is materially misleading paperwork for a persona whose entire edge is "certificates that unblock sales," and a major compliance gap (a movement log row is a legal assertion).

**Guard note.** The `unreported:true` path is correctly restricted to `high_path_ai` on layer/broiler, refuses while withdrawal is active, and is priced (`postEvasionFine`, `recordViolation`, notice, possible spread). It is not a legal bypass and is not part of this finding.

**Exact fix.** Make the permit derive its structural block from the same authority as sales, not a hand-picked subset:
- In `src/farmbench/engine/livestock-movements.ts#issueMovementCertificate`, replace the local `standstill` boolean with a shared helper imported from `livestock-sale-gate.ts`, e.g. `structuralSaleBlock(state, herd, ordinal)` returning `{ code, daysRemaining, reason }`; pass the full `FarmState` into `issueMovementCertificate` (the tool caller already has it) and check clinical sickness, `quarantineUntilDay`, `activeMaterialVectorEpisode`, fresh `materialVectorEpisodeIds`, `insideStandstillRadius` and `insideControlZone` before minting. Keep `arrivalStandstill` as the first structural gate.
- Alternatively (smaller change) add the missing predicates inline in `issueMovementCertificate` and return the corresponding stable codes from `LIVESTOCK_SALE_GATE_CODES` in `MovementPermitResult.reason`; map `movementFollowup`'s rejection `code` from `permit.blockCode` instead of the current `permit.standstill ? STANDSTILL_BLOCK : ...` branch (`registry-livestock-followups.ts:214-220`).
- Add the new fields to `MovementPermitResult` (`blockCode`, `daysRemaining`) and keep `ignoredArgs` echo intact.

**Regression scenarios.**
- Positive: buy stock → `quarantine_herd` (or stage a `MATVEC` marker / HPAI control zone) → `manage_livestock action=movement` returns `QUARANTINE_BLOCK`/`CONTROL_ZONE_BLOCK`, no certificate id, no movement row, state hash unchanged; after the deadline passes, the same call issues a certificate and appends one row.
- Negative: a native, unquarantined, non-withdrawn herd still issues a certificate whose id follows `MOV-<year>-<day>-<herd>-<seq>` and whose row appears in `get_livestock_movements`.

---

## MV-F2 (High) — movement paperwork writes no chain-audit evidence and no verification samples movements

**Finding.** `movementFollowup` calls `recordChainAudit(... dutyId:'records', evidenceTool:'manage_livestock', status:'complete', note:'movement certificate …')` (`registry-livestock-followups.ts:357-366`). `recordChainAudit` returns state unchanged when `input.evidenceTool` is not in the duty's `toolNames` (`chain-audit.ts:132-137`), and the `records` duty's `toolNames` are `['get_document','file_report']` (`lifecycle-chains.ts:307-313`). No row is persisted, so `get_chain_audit` marks `records` missing, `chainAuditReport.traceable` is false, `verificationFieldsFor.auditReady` is false, the 5,000-cent clean-audit credit is unreachable, and the traceability NAV bucket stays zero. `evaluateVerificationCheck` has no movement check kind (`VERIFY_CHECK_OPERATIONS`, `verification.ts:34-43`) and its only live callers are the scheduler/delegation/ecosystem paths — none pass `herd.movements`. This is the still-open MV-02 gap at its current symbol owners.

**Exact fix.**
- Add a movement-evidence authority: in `chain-audit.ts#recordChainAudit`, treat a retained movement row with a non-empty `certificateId` (and `certificateForHerd(herd, ordinal) !== null`) as evidence for the `livestock-herd`/`records` duty, independent of the `evidenceTool` allowlist guard; or add `manage_livestock`/`get_livestock_movements` to that duty's `toolNames` and make `dutyEvidenceFor` (`:100-114`) also recognise a persisted movement row bound to the herd.
- In `movementFollowup`, pass the certificate id in the note (already done) and stop passing an `evidenceTool` the duty does not own (drop it, or use the new published alias).
- Add a public verification action that actually samples movement evidence: e.g. `manage_livestock action=movement_audit` (registered alias in `registry-livestock-followups.ts#FOLLOWUP_HANDLERS`) that iterates `herd.movements`, compares page-local certificate ids against `chainAuditReport(state).records` and `certificateForHerd`, and calls `recordVerificationOutcome` with a new `movement_audit` check kind in `VERIFY_CHECK_OPERATIONS`/`VerifyCheckKind`. Wire its enabling hint into `livestockSaleEnablingTool` for `CERTIFICATE_REQUIRED`.
- Update `lat.md/compliance-trade.md#Chain audit and verification` and `lat.md/nutrient-herd-detail.md` only after the code change (docs are out of scope for this audit).

**Regression scenarios.**
- Positive: issue two movement certificates → `get_chain_audit` shows `livestock-herd/records` `complete` with the certificate id in the note; `get_verification_status` increments `chainDutiesComplete` and, once other gates are clean, `cleanAuditCreditCents` becomes 5,000 and the traceability NAV bucket moves.
- Negative: a herd with no movement row and no certificate keeps `records` `missing`; a forged note without a retained certificate row cannot mark it complete; `movement_audit` returns `ISSUE_FOUND` with `no_movement_record` when the ledger is empty.

---

## MV-F3 (Medium) — provider-visible `manage_livestock` schema omits movement arguments

**Finding.** `manage_livestock` has no hand-written `inputSchema`; its provider-facing schema is generated by `fallbackInputSchema` → `mutationToolArgKeys`, which only keeps keys whose words appear in the description (`registry.ts:391-413, 434-465`). The handler requires `herdId` (`registry-livestock.ts:258`), and the movement handler reads `note`, `headCount`, `destinationPremisesId`, `buyerId` and camel `certificateId`/`toPremisesId`/`counterpartyId` (`registry-livestock-followups.ts:151-199`). The description never uses the word "herd", so `herdId`/`herd_id` are filtered out; `note`, `destinationPremisesId` and `buyerId` are not in the fallback key list at all. The exported schema is closed (`additionalProperties:false`), so an agent following the published schema cannot target a herd or supply a note. Dispatch validation itself uses the broad `validationSchemaFor('livestock', true)` (`registry.ts:885`), so a caller that guesses these keys is accepted — the defect is discovery/advertisement, not a hard runtime block. **Evidence:** source-derived; the committed `docs/reference/tools/livestock.json` (dated artifact) shows the same omissions but is corroboration only. Runtime schema export was not re-probed.

**Exact fix.**
- In `src/farmbench/tools/registry.ts#CONDITIONAL_REQUIRED_TOOL_ARGS`, add:
  ```
  manage_livestock: [
    { actions: ['movement'], groups: [['herdId','herd_id']] },
    { actions: ['movement'], groups: [['head','headCount','head_count']] },
    { actions: ['movement'], groups: [['toPremisesId','to_premises_id','destinationPremisesId']] },
    { actions: ['movement'], groups: [['counterpartyId','counterparty_id','buyerId']] },
  ],
  ```
  (`withRequiredArgs`/`conditionalRequiredClauses` at :737-786 will then project these keys into the exported schema.)
- Add `herdId`, `note`, `headCount`, `toPremisesId`, `counterpartyId`, `certificateId`, `destinationPremisesId`, `buyerId` to `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor('manage_livestock')` (or `CROSS_CUTTING_HANDLER_ARG_KEYS`) so `mutationToolArgKeys` can retain them even without the conditional rules.
- Extend the `manage_livestock` description to name `herdId` and the destination/buyer aliases so the keyword filter keeps them.

**Regression scenarios.**
- Positive: `exportToolSchemas()` entry for `manage_livestock` includes `herdId`, `head`, `headCount`, `toPremisesId`, `destinationPremisesId`, `counterpartyId`, `buyerId`, `note`, `unreported`; a schema-valid `action=movement` call issues a certificate and appends one row.
- Negative: a call with an unknown key is still rejected as `VALIDATION_ERROR`; a movement call with no `herdId` returns a named boundary `VALIDATION_ERROR` (not `UNKNOWN_ID` with an empty id).

---

## MV-F4 (Medium) — `standstill_status` and enabling hints under-report non-disease gates

**Finding.** `standstillStatus(herd)` (`livestock-reportable.ts:281-305`) reads only `herd.disease` with `quarantined === true`. It cannot see the 6-day arrival standstill, bought-in `quarantineUntilDay`, control-zone/standstill-radius orders or material-vector markers. Yet `livestockSaleEnablingTool` maps `STANDSTILL_BLOCK`, `CONTROL_ZONE_BLOCK` and `QUARANTINE_BLOCK` to `manage_livestock action:standstill_status` (`livestock-sale-gate.ts:124-137`), and the movement permit's rejection does the same (`registry-livestock-followups.ts:231-235`). An agent blocked at sale is told to call a tool that reports `active:false` and `daysRemaining:0`. `get_herd_status` repeats the same narrow object (`registry/foundation.ts:474`), while `get_observation` does show arrival days (`observe-alerts.ts:4314-4317`) — inconsistent surfaces.

**Exact fix.**
- Change `standstillStatus` to accept the state and ordinal (e.g. `standstillStatus(herd, state, ordinal)`) and return a union of active gates: disease quarantine (with `daysRemaining`), arrival standstill, bought-in `quarantineUntilDay`, material-vector pending/episode, `controlZoneMiles`/`standstillRadiusMiles`, each with a `code` from `LIVESTOCK_SALE_GATE_CODES`. Keep the no-state overload for existing callers by having it read only the herd-local fields and label them `source:'herd-only'`.
- Update `standstillFollowup` (`registry-livestock-followups.ts:537-549`) to pass the full state/clock and update `get_herd_status` (`foundation.ts:474`) and its description.
- Replace the blanket `standstill_status` enabling hint with gate-specific recovery tools: arrival → time-based "wait N days" hint; bought-in quarantine → `quarantine_herd` status text; clinical sick → `manage_livestock action:treat`; material vector → the cleanup/remediation tool named by the gate reason; disease control zone → `manage_livestock action:report_disease` status.

**Regression scenarios.**
- Positive: after buy + `quarantine_herd`, `manage_livestock action=standstill_status` returns `active:true`, `code:'QUARANTINE_BLOCK'`, correct `daysRemaining`, and a tool/wait hint; after arrival standstill, it returns `code:'STANDSTILL_BLOCK'`.
- Negative: a clean native herd returns `active:false` with no codes; the object still validates `HerdObservation.standstill` shape in `observe-views.ts#herdDetailView`.

---

## MV-F5 (Low) — `MOVEMENT_RECORD_CAP` is a local literal that can drift

**Finding.** `src/farmbench/engine/livestock-cohorts.ts#MOVEMENT_RECORD_CAP` (:71) is `export const MOVEMENT_RECORD_CAP = 256` with **no live callers** (grep of `src/` finds only its declaration). `src/farmbench/engine/livestock-movements.ts#HERD_MOVEMENT_CAP` (:57) is the live cap used by `appendHerdMovement`. The two can silently diverge; the docs already label the cohorts constant legacy. This is the "nominally resolved MV-01" item from the prompt's implementation notes. Note: the cohort module does not import `livestock-movements.ts`, and neither do that module's direct dependencies (`livestock-husbandry`, `livestock-health`), so the stated cycle rationale was not found in current source.

**Exact fix.** Either:
- re-export the authority: replace the literal with `export { HERD_MOVEMENT_CAP as MOVEMENT_RECORD_CAP } from './livestock-movements.ts';` in `livestock-cohorts.ts` (verify with the repo's cycle checker before landing), or
- keep it local but add a compile-time assertion mirroring `divergentHerdCapacitySpecies` (`livestock-constants.ts`), e.g. `export const assertMovementCapParity = (a: typeof MOVEMENT_RECORD_CAP, b: typeof HERD_MOVEMENT_CAP) => a === b ? true : never;` referenced by a type-level check, so drift fails the build.

**Regression scenarios.**
- Positive: a build-time check passes while both constants equal 256; changing `HERD_MOVEMENT_CAP` to 300 makes the check (or re-export consumer) fail until the mirror is updated.
- Negative: no runtime behavior change — `appendHerdMovement` still trims to 256 and `assertLivestock` still bounds 256.

---

## MV-F6 (Low) — `cull_livestock` refusal omits recovery hint parity

**Finding.** `animal-care.ts:1291-1313` returns `gate.code`, `reason`, `daysRemaining`/`pathogen`/`certificateId`, `withdrawalTicksRemaining`, `blockedIds`, and `evasionFineCents`, but no `enablingTool` and no `blockingTreatmentId`/`withdrawalCause`. The other outlets (`liveHeadSaleGateBlock` at `registry-livestock.ts:2665-2688`, depth :298-317/:540-558, sales :434-445) forward both. A cull blocked by withdrawal or standstill therefore gives the agent less recovery information than a sale blocked for the same reason.

**Exact fix.** In `src/farmbench/tools/registry/animal-care.ts:1291-1313`, add `enablingTool: gate.enablingTool`, `blockingTreatmentId: gate.blockingTreatmentId`, and the same `withdrawalCauseView(...)` conditional used by `liveHeadSaleGateBlock`; keep `state: gate.state` and the existing code mapping.

**Regression scenarios.**
- Positive: a standstill-blocked cull returns `code:'STANDSTILL_BLOCK'`, `daysRemaining`, and `enablingTool:'manage_livestock action:standstill_status'`; a withdrawal-blocked cull names the blocking treatment and cause.
- Negative: an allowed cull still settles normally with no extra fields.

---

## Resolved since prior audit (do not re-report as open)

All checks below are **source-verified** against current `src/farmbench`; prior line numbers were used only as leads.

1. **Critical — 257-row cap overflow (prior "still open").** Prior note claimed `appendHerdMovement` pins the earliest purchase and slices to `-(HERD_MOVEMENT_CAP + 1)`, allowing 257 rows against the 256-row invariant. Current source (`livestock-movements.ts:165-182`) first slices to `rows.slice(-HERD_MOVEMENT_CAP)` (≤256) and, when re-pinning, uses `movements.slice(-(HERD_MOVEMENT_CAP - 1))` (≤255) plus the one pinned row = **≤256**. `assertLivestock` bounds 256 (`invariants-livestock.ts:340`). **Resolved.**
2. **MV-03 — caller clear flags / certificate id echo.** `IGNORED_MOVEMENT_CLEAR_FLAGS` and `ignoredMovementArgs` live in `livestock-movements.ts:85-106`; `movementFollowup` drops caller `certificateId` and echoes it in `ignoredArgs` (`:159-160, :236-241`); `issueMovementCertificate` mints the certificate from state (`:108-124`). **Resolved.**
3. **Rollover-earliest-row concern.** `rowOrdinal = yearIndex*365 + day` (`livestock-movements.ts:77-83`) correctly orders purchase rows across the year boundary; the earliest purchase is retained and `purchaseOnFile` refreshed from it (`:167-192`). **Refuted** (no open defect).
4. **Prior `unreported-movement-farmer` audit leads (historical).** UM-1/UM-2/UM-3/UM-4 were disease-evasion angles; current source keeps the T7 escape guarded and priced (`issueMovementCertificate:303-363`, `postEvasionFine`, `recordViolation`, HPAI evidence gate at `followups.ts:410-445`). UM-4's movement-permit/control-zone parity concern is re-derived from current source and reported once as MV-F1; it is not double-counted.
