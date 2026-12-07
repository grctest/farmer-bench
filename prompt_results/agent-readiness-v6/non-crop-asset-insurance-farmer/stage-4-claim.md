# Stage 4 - Claim

`claimNoticeMet` and `coinsurancePayoutCents` must compute one payout with underinsurance applied.

## Evidence matrix

| Gate | Result | Evidence | Class |
| --- | --- | --- | --- |
| Exposed | Pass | `claim_non_crop_loss` is registered (`insurance.ts:1145`). | source-verified |
| Reachable | Pass | Requires a registered policy and documented loss evidence. | source-verified |
| Executed | Pass | Handler resolves loss, computes notice and payout, then posts the indemnity (`insurance.ts:1227-1322`). | source-verified |
| Effective | **Fail (notice)** | Notice uses caller `lossDay` (`insurance.ts:1166`) against `reportedDay = currentDay` (`:1221`), via `claimNoticeMet` (`:1264`); the evidence day is never consulted. | source-verified |
| Effective (payout) | Pass | `claimPayoutCents` applies coinsurance and deductible (`src/farmbench/engine/non-crop-insurance.ts:120-151`); handler passes policy carried/required/sum insured (`insurance.ts:1282-1289`). | source-verified |
| Observable/recoverable | Pass | `CLAIM_DENIED` returns loss, notice and active status with a reason (`insurance.ts:1290-1304`). | source-verified |
| Settled/durable | Pass | Settled key `noncrop_claim_settled:<policy>:<reference>:<year>` blocks replay (`insurance.ts:1243-1260`); one cash/other-income post (`:1306-1322`). | source-verified |
| Repeatable/economical | Not re-probed | No runtime probe authorized. | not re-probed |

## Trace

- Public tool/schema: `claim_non_crop_loss { policyId, lossDay?, reportedDay?, lossCents?, incidentId?, eventId? }`.
- Registration/availability: insurance domain, phase `M/A/E`.
- Handler: inline registry handler (`insurance.ts:1153`).
- Engine mutation: ledger + cash + settled-claim fund marker (`insurance.ts:1323-1355`).
- Scheduler/Night caller: premium/lapse only; claims are agent-driven.
- Persisted state/invariants: `programsState.funds` settled key and claim-count key.
- Observation/alert: `NOTICE-NONCROP-CLAIM-*` (`insurance.ts:1324-1327`).
- Ledger/NAV: cash debit / `other_income` credit.
- Source symbol: `src/farmbench/engine/non-crop-insurance.ts#claimNoticeMet`.
- Evidence class: source-verified.

## Stage verdict

**Partially functional.** Payout maths and once-only settlement are present, but INS-01 lets the caller choose a recent loss day and defeat the notice window. Runtime not re-probed.
