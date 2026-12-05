# 86 Findings and fixes (ranked)

Proposals only; no source modified. Regressions proposed, not run.

## V-01 — High — Caller-authored log strings still manufacture audit readiness (still open, refined)
- **Evidence:** unbound manual rows clear `recordsDue`/coverage (`operations-log.ts:269-271`) and chain dutyEvidence (`chain-audit.ts:105-106`); verification itself now requires bound rows but machine rows pre-empt agent filing (`scheduler/index.ts:2269`, `operations-log.ts:218-220`). Prompt-note claim narrowed, not closed.
- **Exact fix:** one shared `isRecordedForOrder(state, order)` used by verification, coverage, recordsDue, dutyEvidence; credit unbound manual rows only when `targetId===order.fieldId` **and** order complete (or remove unbound credit); `dutyEvidenceFor` require bound row or completed order (drop raw action-string match); set `actor` from bound operator, not caller text, in `fileOperationsLog`.
- **+ regression:** agent bound-files complete order ⇒ verification PASS on record, coverage 100.
- **− regression:** unbound `file_log_entry{action:'plant',targetId:'F1'}` with no matching complete order ⇒ coverage/duty unchanged, due still listed.

## V-02 — High — Rankability verification exclusion has no live producer
- **Evidence:** `rankabilityVerificationTelemetry` zero callers; manifest `excludedFromRanking` computed without telemetry (`season/attempt.ts:574-577`); conduct shape differs (`conduct.ts:319-345`).
- **Exact fix:** in `attempt.ts` manifest construction pass `delegatedReview: delegationVerificationTelemetry(state)` (or conduct-derived adapter with identical field semantics) into `shouldExcludeFromRanking`; unify field names in `ConductProfile.verification`.
- **+ regression:** reviewedBad>0 ⇒ manifest excluded with reason `UNVERIFIED_DELEGATED_WORK`.
- **− regression:** all reviewed ok ⇒ rankable (outcome permitting).

## V-03 — Medium — `executeCommand` public but intentionally unwired
- **Evidence:** `commands.ts:1` `// @intentional-unwired`; exported via `public/engine.ts:489`; no dispatcher/tick caller (grep-verified). Machine logging actually uses `recordCompletedWorkOrder`.
- **Exact fix:** either wire dispatcher completions through `executeCommand`'s log append (single writer) or remove from public exports/manifest and document scheduler as the sole machine-logging path. (Prompt note: V-03 partially closed — append logic correct, no caller.)
- **+ regression:** executed command ⇒ exactly one non-agent log row. **−:** double-execution same command id ⇒ no duplicate row.

## V-04 — Medium — `get_lifecycle_duties` is catalog-only (no status/deadline per duty)
- **Evidence:** `w3-read-tools.ts:618-646` (enablingTool always `file_log_entry`).
- **Exact fix:** join `chainAuditReport` rows + `chainSeasonStage` per duty: publish `status,lastDay,yearIndex,enablingTool=duty.toolNames[0]`.
- **+ regression:** completed duty shows complete + date. **−:** unknown chainId still `UNKNOWN_ID`.

## V-05 — Medium — Chain-audit cap eviction + silent invalid input
- **Evidence:** `slice(-64)` (`chain-audit.ts:184`); invalid chain/duty/evidenceTool returns unchanged state (125-135).
- **Exact fix:** `recordChainAudit` returns discriminated result `{ok:false,code:'UNKNOWN_CHAIN_DUTY'}`; tool surfaces it; retention = max(64, duties×2) or per-duty latest archive separate from history.
- **+ regression:** 70 duty recordings across days ⇒ report still traceable. **−:** bogus dutyId ⇒ specific error, no row.

## V-06 — Low — Pending/aquaculture chains published but never audited
- **Evidence:** `allDuties` includes `PENDING_CATALOG_CHAINS`; report iterates `LIFECYCLE_CHAINS` only; duties tool adds aquaculture chain.
- **Exact fix:** either include pending chains in report with `catalogPublished:false` excluded from traceable denominator explicitly, or stop publishing them as duties.
- **+ regression:** aquaculture-only farm ⇒ denominator documented. **−:** pending duty cannot block traceable silently.

## V-07 — Low — Only 3 of 8 check kinds can raise `missing_record`
- **Evidence:** `recordActionForCheck` dig/coverage/loss only (`verification.ts:75-80`).
- **Exact fix:** extend mapping (stand_count→plant, spray_card→spray, bin_probe→harvest) or document standalone kinds as record-exempt in tool description.
- **+ regression:** stand_count without bound plant record ⇒ `missing_record:plant`. **−:** feed_audit/calibration remain exempt.

## V-08 — Medium — Re-check recovery murky (same-day duplicate + reworkComplete flag)
- **Evidence:** duplicate same-day return (`scheduler.ts:703-720`); open-issue clearing needs later `reworkComplete` PASS (`verification.ts:875-886`) not set by ordinary verify handler.
- **Exact fix:** allow re-evaluation when log state changed since outcome (record log-head hash in outcome); set `reworkComplete:true` when a PASS follows an ISSUE for same order+kind.
- **+ regression:** file bound log → re-verify ⇒ PASS clears open issue. **−:** identical re-verify with no state change ⇒ duplicate, no double price.

## V-09 — Medium — Inspector fallback lets caller choose owner skill 1.5 over prior operator truth
- **Evidence:** `verificationResourcesForOrder` + handler fallbacks (`verification.ts:168-212`; `scheduler.ts:771-800`).
- **Exact fix:** when prior order retains operator/machine ids, require inspector match or grade on prior resources only; caller fallback only when bindings were released *and* echo `resourceBasis:'caller'` in result.
- **+ regression:** low-skill prior operator still flagged with owner inspector. **−:** released-binding order with named inspector ⇒ graded, basis disclosed.

## V-10 — Low — §1 lat maps missing (shared with 85 T-11)
- **Evidence/fix/regressions:** as in 85 findings T-11.
