# Stage 8 — Failure modes and recovery (operating line)

Verdict: **pass** — each enumerated failure has a specific non-destructive code and an enabling/retry path; no cash mint found. Evidence: source-verified; runtime not re-probed.

## Evidence matrix

| Failure | Class | Source symbol | Result |
|---|---|---|---|
| Insufficient cash / over-limit draw | source-verified | `finance.ts:176-190`, `engine/finance.ts:235-246` | pass |
| Ineligible collateral (unknown asset) | source-verified | `finance-credit.ts#pledge_collateral:667-682` (`UNKNOWN_COLLATERAL`) | pass |
| Missed notice / deadline | source-verified | `insurance.ts:DEADLINE_PASSED`; `lender.ts:876-906` | pass |
| Covenant breach | source-verified | `lender.ts#checkLenderCovenants:781` | pass |
| Caller-forged price/rate | source-verified | `finance-credit.ts:160-175` (`ignoredArgs`) | pass |
| Duplicate settlement | source-verified | `settledYear`, `CREDIT_DISBURSEMENT_KIND` removal, unique ids | pass |
| Blocked sale (lien) | source-verified | `lender.ts#lienSaleGuard:650`, `SALE_REQUIRES_LIEN_RELEASE → release_lien` | pass |

## Full trace

- **Public tool/action + schema:** `borrow_operating_line`, `repay_operating_line`, `request_credit`, `pledge_collateral`, `release_lien`, `pay_off_lien`, sale tools.
- **Registration/availability:** single registrations; validationInputSchema broad for generated tools (F-01 limits native callers, does not mint cash).
- **Handler:** all rejections return `{ state }` unchanged or with only an explicit denial marker.
- **Engine mutation:** guarded postings; `postLedgerEntry` throws on unbalanced input and handlers catch to `VALIDATION_ERROR`/`INVALID_AMOUNT`.
- **Scheduler/Night:** no partial write across a thrown exception (each subsystem returns a new state).
- **Persisted state/invariants:** id uniqueness via `uniqueId`/`uniqueNoticeId`; invariant hub rejects malformed loan/default state.
- **Observation/alert:** each rejection code is in `CANONICAL_TOOL_ERROR_CODES` / `TOOL_RESULT_CODES`; enabling tools named.
- **Ledger/NAV:** no negative or duplicate cash from rejection paths (source-derived).
- **Fix refs:** none blocking; F-01 affects argument expressibility only.
