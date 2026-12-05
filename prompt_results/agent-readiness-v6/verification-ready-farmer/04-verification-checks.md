# 86 Stage 4 — Verification checks (`verify_field`)

Gate: **Partial, functional core** (source-verified). All eight kinds execute, price findings, and persist outcomes; recovery/re-check and operator fallback are weak.

## Evidence matrix

| Element | Finding | Evidence |
|---|---|---|
| Tool/schema | `verify_field`, action `verify`, scheduler domain, phase M/A/E, closed schema enum `VERIFY_CHECK_KINDS` (dig_check, stand_count, coverage_check, spray_card, loss_check, bin_probe, feed_audit, calibration_check) | `scheduler.ts:597-639` |
| Prior order | required, must exist (`UNKNOWN_WORK_ORDER`) and be `complete` (`WORK_ORDER_NOT_COMPLETE`); zone must exist (`ZONE_NOT_FOUND`) — zone is validation/echo only, not passed into evaluation | ibid. 640-692 |
| Idempotency | same prior+checkKind **same day** returns recorded outcome `duplicate:true`, no re-evaluation | ibid. 703-720; `verification.ts:704-718` |
| Machine/operator | non-standalone: machine must exist, not out-of-service; operator required (W-owner or employed worker, fatigue<90). Standalone (feed_audit/calibration_check) skips machine and uses synthetic `STANDALONE-AUDIT` order | ibid. 721-767, 828-839 |
| Evaluation | `evaluateVerificationCheck`: condition≥50, calibration overdue, missing bound record (dig/coverage/loss only), per-kind setting checks; state-derived readings for bin_probe (inventory moisture) & feed_audit (ration records) — caller readings ignored | `verification.ts:37-46,264-340+` |
| Resources fallback | completed prior released bindings ⇒ caller-supplied machine/operator/skill (owner skill 1.5) fills in | ibid. 168-212; `scheduler.ts:771-800` |
| Synthetic order | non-standalone: staged → `activateOperationWorkOrder` → complete immediately; OVER_CAPACITY if not active | ibid. 840-868 |
| Priced effects | missing-record refile (`priceMissingRecord`), stand_count reseed follow-up, spray_card drift record, feed ration correction, bin spoilage dock, calibration fix; checker wage accrual for hired operator | ibid. 890-1099; `scheduler-verification.ts:23` |
| Persistence | `recordVerificationOutcome` (key workOrder:kind:year:day, cap 200), clean credit posting (stage 7) | `verification.ts:757-843` |
| Rejection safety | early rejections return original state | ibid. 649-767 |

## Trace notes
- `recordActionForCheck` covers only dig/coverage/loss — stand_count/spray_card/bin_probe never raise `missing_record` even with no log row (by design table, but persona expectation differs). Recorded as Low in V-07.
- **Recovery flaw (Medium):** file the missing log, then re-verify same day ⇒ duplicate old ISSUE returned; next day re-check can pass (new key) but `verificationFieldsFor` open-issue logic needs a later `reworkComplete` PASS for same order+kind to clear (verification.ts:875-886) — ordinary re-verification PASS has no `reworkComplete` flag set by this handler (follow-up completion sets it elsewhere). Agent-visible path to clear is murky. → V-08.
- **Caller operator fallback (Medium):** choosing W-owner (skill 1.5) as inspector can pass skill floors the actual prior operator failed. → V-09.
All source-verified; runtime not re-probed.
