# Stage 8 — Failure modes and recovery (crop insurance)

Verdict: **pass** — every enumerated failure has a specific, non-destructive code with a recovery path; no cash mint found. Evidence: source-verified; runtime not re-probed.

## Evidence matrix

| Failure | Class | Source symbol | Result |
|---|---|---|---|
| Insufficient cash at premium billing | source-verified | `insurance-night.ts:76-78` skips non-positive farmer-paid (no negative posting) | pass |
| Ineligible collateral / unknown policy | source-verified | `insurance.ts:UNKNOWN_POLICY`, `finance-credit.ts:UNKNOWN_COLLATERAL` | pass |
| Missed notice / deadline | source-verified | `DEADLINE_PASSED`, `CLAIM_LATE`, `INSURANCE_CLAIM_LATE` | pass |
| Coverage void / covenant breach | source-verified | `INSURANCE_COVERAGE_VOID`, `COVENANT_*` | pass |
| Caller-forged price/premium | source-verified | `insurance.ts:97-101` `ignoredArgs` | pass |
| Duplicate settlement | source-verified | `settledYear`, `nonCropSettledClaimKey`, unique notice ids | pass |
| Blocked sale (lien) | source-verified | `SALE_REQUIRES_LIEN_RELEASE → release_lien` | pass |

## Full trace

- **Public tool/action + schema:** `enroll_insurance`, `report_crop_loss`, `claim_prevented_planting`, `appeal_insurance_denial`, sale tools.
- **Registration/availability:** one registration each.
- **Handler:** rejection arms return unchanged state or explicit denial notice.
- **Engine mutation:** `postLedgerEntry` guards balance; no partial writes.
- **Scheduler/Night:** each night subsystem returns a whole new state.
- **Persisted state/invariants:** unique notice ids; policy `settledYear` prevents second pay.
- **Observation/alert:** denial notices carry `enablingTool: 'appeal_insurance_denial'` via `noticeEnablingTool`.
- **Ledger/NAV:** no cash on rejected paths.
- **Fix refs:** none blocking.
