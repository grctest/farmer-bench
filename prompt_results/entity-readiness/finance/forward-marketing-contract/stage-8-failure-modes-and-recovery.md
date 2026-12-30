# Stage 8 — Failure modes and recovery

Scope from section 3.8: insufficient cash, ineligible collateral, a missed notice, a covenant breach, a caller-forged price, a duplicate settlement and a blocked sale. Verify each rejection is specific, non-destructive and recoverable without minting cash.

## Evidence matrix

| Failure | Tool / caller | Code / result | Non-destructive? | Recovery | Evidence class |
|---|---|---|---|---|---|
| Insufficient cash — min-price fee | `sign_marketing_contract` → `signForwardContract` | `INSUFFICIENT_FUNDS` with `requiredCents`; original state returned | Yes (no ledger write before check) | earn/borrow cash, retry | source-verified |
| Insufficient cash — basis lock fee | same | `INSUFFICIENT_FUNDS`; original state returned | Yes | retry | source-verified |
| Insufficient cash — HTA lock fee | `price_hta` → `priceHtaContract` | `INSUFFICIENT_FUNDS` with `requiredCents`, `cashCents`, `enablingTool: 'borrow_operating_line'` | Yes | borrow or retry later | source-verified |
| Insufficient cash — roll / cancel | `roll_forward_contract` / `cancel_forward_contract` | `INSUFFICIENT_FUNDS` with `enablingTool: 'borrow_operating_line'` | Yes (checked before ledger write) | borrow/retry | source-verified |
| Ineligible collateral (lien-blocked lot) | `settleDueForwardContracts` | lot skipped; quantity becomes `shortfallQuantity`; buyback via `payOrAccrue`; `CONTRACT_DEFAULT` notice with `enablingTool: 'pay_off_lien'` when blocked | Yes (no sale, balanced ledger) | `pay_off_lien` → `release_lien` before delivery | source-verified |
| Missed delivery deadline | `settleDueForwardContracts` | buyback at `spot + 15¢/bu`; `status: 'defaulted'`; `CONTRACT_DEFAULT` | Yes | none for that contract; sign new | source-verified |
| Missed / absent force-majeure evidence | `claim_force_majeure` | `CLAIM_DENIED` with `status: NOT_FILED/EVIDENCE_MISSING`; state unchanged; `ignoredArgs` | Yes | `file_force_majeure` from real non-trafficable field state, then re-claim | source-verified |
| Force-majeure granted, then delivery day | `settleDueForwardContracts` | **defect**: `status` becomes `settled` on zero delivered/shortfall → `assertStateInvariants` throws | **No** (harness crash) | blocked until FWD-05 fixed | source-verified |
| Moisture-excused lot mixed with dry inventory | `settleDueForwardContracts` | **defect**: over-delivery / `moistureRejectedQuantity` overshoot → invariant throws | **No** (harness crash) | blocked until FWD-06 fixed | source-verified |
| Covenant breach | `covenantsNight` → `checkLenderCovenants` | waiver fee (25,000¢), cure-by day 313, spread step-up, default after cure window; does not block the contract | Yes | `cure` / waiver / pay down | source-verified |
| Caller-forged price | `sign_marketing_contract` / `sellSpotLot` | `price`/`priceCents` rejected; out-of-band `floor`/`basis` clamped and echoed; settlement ignores caller price | Yes | call with no price | source-verified |
| Caller-forged roll/cancel fee | `roll_forward_contract` / `cancel_forward_contract` | out-of-band fee ignored (`ignoredFeeOverride`) | Yes | call with published band | source-verified |
| Duplicate settlement | `settleDueForwardContracts` | delivery filter `status === 'open'`; payment filter `receivableCents > 0`; ledger once-keys `DEFERRED-PAY:<id>`, `FORCE-MAJEURE-RECON:<id>` | Yes (idempotent) | none needed | source-verified |
| Duplicate contract id | `signForwardContract` | monotonic per-day sequence computed from all contracts | n/a | n/a | source-verified |
| Blocked sale — blacklisted buyer | `settleDueForwardContracts` → `buyerStandingBlock` | `CONTRACT_BUYER_BLOCKED` notice once; no penalty; contract stays `open` | Yes | listed blacklist: `appeal_contract_default`; band blacklist: no appeal (`get_market_standing`) | source-verified |
| Blocked sale — quarantined lot | `settleDueForwardContracts` | **gap**: lot is not filtered by `lotFoodSafetyBlock` (FWD-09) | No gate applied | blocked until FWD-09 fixed | source-verified |

## Full trace notes

- Every fee path checks cash before the ledger write and returns the untouched `state` on failure, so a rejected opening/roll/cancel mints nothing.
- `payOrAccrue` debits the expense and credits cash only up to available cash; the rest becomes `accounts_payable`, so a shortfall cannot drive cash arbitrarily negative.
- The buyback penalty is `shortfallQuantity × (spot + adder)`; the farm is not paid for undelivered bushels, so a seller shortfall is a real cost, not a premium monetisation.
- `contractCancelOutcome` floors the buyback at `max(contractPrice, spot + 15)`, so cancelling cannot convert the forward premium to cash.
- `claim_force_majeure` and `get_force_majeure` ignore caller booleans (`ignoredArgs`) and read `state.forceMajeure` plus recorded notice/weather state.
- The two Critical defects (FWD-05, FWD-06) are the only failure modes that are not non-destructive: they throw at the end-of-tick `assertStateInvariants`.
- `appeal_contract_default` is specific (`APPEAL_DENIED`, `INSUFFICIENT_FUNDS` at 25,000¢) and non-destructive, but its blacklist precondition is unreachable today (FWD-07).

## Gate result

**Partially functional (source-verified).** Most rejections are specific, atomic and recoverable without minting cash; two critical settle paths corrupt state, one gate (food safety) is missing, and the buyer-default/appeal path is dead.
