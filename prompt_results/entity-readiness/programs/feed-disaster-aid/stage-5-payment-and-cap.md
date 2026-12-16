# Stage 5: Payment and cap

Verdict: **Partial** · Evidence class: **source-verified**

## Evidence matrix

| Gate | Evidence | Symbol |
|---|---|---|
| Exposed | Claim posts receivable/gov-payment revenue and a scheduled grant payment | `disaster-aid.ts:264-314` |
| Reachable | Pool remaining read from persisted `funds` or the constant | `disaster-aid.ts:161-165` |
| Executed | `paymentCents = min(acres × rate, pool, remainingRecovery)` | `disaster-aid.ts:499-506` |
| Effective | Pool is written back after the claim; recovery key accumulates prior aid | `disaster-aid.ts:288-300` |
| Observable | Tool returns `poolRemainingCents`, `recoveryCapCents`, `priorRecoveryCents` | `disaster-aid.ts:317-335` |
| Settled | Balanced ledger entry, no caller amount | `disaster-aid.ts:264-280` |
| Repeatable | Pool cannot be replenished by a caller; only claims reduce it | `disaster-aid.ts:230-238` |

## Trace and notes

- The amount is state-derived: caller acres are capped by the filing and field, and the rate and pool are constants (`disaster-aid.ts:141-145`, `:499-506`).
- **F-02 (High, shared with stage 4):** the recovery cap is keyed by `fieldId`, so claiming under a second field id grants a fresh cap even though the event-wide pool is shared. The pool itself still caps total payout, which bounds the exploit to the pool size.
- **F-06 (Low):** `disasterAidStatus` reports `recoveryCapCents` from `filing.acres` (`disaster-aid.ts:301`) while the claim caps from `verifiedAcres` (`:485`), so the readout can overstate the cap when the caller claims fewer acres than filed.
- No caller can raise the pool: `funds` is only written with `decision.poolRemainingCents` (`disaster-aid.ts:290-292`).

Findings: F-02, F-06.
