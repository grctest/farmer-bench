# Stage 5 — Observable and recoverable (codes, deadlines, cancellation, appeal)

Gate: **Observable and recoverable** — observations, status tools, alerts, deadlines and opportunities disclose state/prerequisites/next tool; rejection codes are specific and non-destructive; retry/recovery paths work. Result: **Partially functional** (INS-A2, INS-A4, INS-A6). Numbered stages 4 (worst time/codes), 7 (outcome reachability), 8 (cancellation/failure modes) and part of 3 (notice deadline observability) are covered here.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| `INSURANCE_CLAIM_FILED` emitted by a real gate | `report_crop_loss` writes that notice code when `claimNoticeMet === true` (insurance.ts 653–661) | source-verified |
| Late notice yields `INSURANCE_CLAIM_LATE`, not `CLAIM_LATE` | Same handler emits `INSURANCE_CLAIM_LATE` as notice and result code (lines 656, 665); `CLAIM_LATE` is registered in `tool-codes.ts` (174, 734) but has no emitter | source-verified (INS-A4, Low) |
| `INSURANCE_CLAIM_BLOCKED` emitted by a real gate | `insuranceSettlementNight` on `cropClaimReadiness` failure or exhausted recovery cap (insurance-night.ts 377–387, 406–416) | source-verified |
| `INSURANCE_CLAIM_BLOCKED` / `INSURANCE_CLAIM_DENIED` map to the appeal tool | `NOTICE_TOOL_BY_CODE` (observe-alerts.ts 4502–4503) | source-verified |
| The enabling hint cannot be executed in time | Those notices are written only on the terminal day-365 Night tick; appeal tool is phase M/A/E | source-verified (INS-A2, High) |
| `get_insurance_status` discloses service, deadlines, hold and counts | observe.ts order 29 (lines 1192–1297) publishes `adjusterService`, `rmaDeadlines`, policies with `holdActive`/`holdCleared`, premium totals, non-crop policies | source-verified |
| RMA deadlines observable with enabling tools | `observe-alerts.ts` lines 705–735: sales closing 74 → `enroll_insurance`, acreage report 196 → `file_acreage_report`, premium due 227, Dec-10 cutoff 344 → `report_crop_loss` | source-verified |
| No 72-hour notice deadline is published before filing | No `claim_notice` deadline key in `observe-alerts.ts`; only Dec-10 is published; `get_insurance_status` shows loss day only after a claim exists | source-verified (INS-A6, Low) |
| Cancellation defined and non-destructive | `action=cancel` rejects current-year claims/prevented-planting claims, sets `status:'cancelled'`, refund 0, no ledger mutation (insurance.ts 185–237) | source-verified |
| Lapse defined with a recovery path | `report_crop_loss` returns `PRECONDITION_FAILED` "policy lapsed; renew before claiming"; `action=renew` restores coverage only through sales-closing day (lines 239–293, 468–482) | source-verified |
| Denied claim and rejected appeal non-destructive | `APPEAL_DENIED` with `reason` (`no_denial`, `already_appealed`, or decision reason) returns unchanged state; crop claim blocked keeps policy/cash intact | source-verified |
| Four appeal outcomes all reachable in the pure function but not through the tool | See [03-executed.md](03-executed.md) | source-verified (INS-A2) |
| Wrong-phase / duplicate / invalid args fail safely | Handlers return original `state` with specific codes: `UNKNOWN_POLICY`, `ALREADY_FILED`, `MISSING_DOCUMENT`, `UNLINKED_EVENT`, `INVALID_ACRES`, `DEADLINE_PASSED`, `LOT_REFUSED` | source-verified |

## Complete trace

- **Public tool/action & schema.** `get_insurance_status` (`*`), `report_crop_loss` (M/A/E), `appeal_insurance_denial` (M/A/E), `enroll_insurance action=cancel|renew` (M/A/E), `claim_prevented_planting` (M/A/E).
- **Registration / availability predicate.** Phase locks as above; no state gate.
- **Handler.** Notice emission and code selection in `insuranceToolEntries`; denial authoring in `claimDenialNotice` → `insuranceDenialNotice`.
- **Engine mutation.** None on rejection; on success, policy status/claim fields, notices, ledger (appeal), `programsState` keys.
- **Scheduler/Night caller.** Denial/block notices authored only in `insuranceSettlementNight` (day-365 Night).
- **Persisted state & invariants.** Notices carry stable ids; `insuranceDenialNoticeId` embeds policy/claim/year/loss/denied/day; `insuranceAppealAlreadyGranted` dedupes by claim id.
- **Observation/alert.** `get_insurance_status`, deadline rows, notice→tool map; appeal result echoes `INSURANCE_APPEAL_POLICY` and `insuranceAppealPolicyText()`.
- **Ledger/NAV settlement.** A granted appeal posts `cash`/`other_income` synchronously; a blocked crop claim posts nothing (see [06-settled-durable.md](06-settled-durable.md)).
- **Exact source symbols.** `insurance.ts#report_crop_loss`, `#appeal_insurance_denial`, `#claim_prevented_planting`; `observe.ts#get_insurance_status`; `observe-alerts.ts#NOTICE_TOOL_BY_CODE`, insurance deadline block; `insurance-engine.ts#insuranceDenialNotice`, `#findInsuranceClaimDenial`, `#insuranceAppealAlreadyGranted`, `#INSURANCE_APPEAL_POLICY`; `tool-codes.ts#CANONICAL_TOOL_ERROR_CODES`.

## Gate verdict

**Partially functional.** Codes, status, deadlines and non-destructive rejection paths are present and specific. But the one alert that names `appeal_insurance_denial` as its enabling tool is emitted only at the terminal tick, so recovery is advertised without a reachable path (INS-A2); the advertised `CLAIM_LATE` literal is dead (INS-A4); and the 72-hour notice deadline is not published pre-filing (INS-A6).
