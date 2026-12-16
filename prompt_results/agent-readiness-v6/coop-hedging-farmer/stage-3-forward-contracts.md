# Stage 3 - Forward contracts

Verdict: **Fully functional**.

Goal: engine-priced terms, delivery slots, inventory/unit requirements, fees, shortfall penalties, default haircuts, receivables and live Night collection.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Tools | `sign_marketing_contract`, `price_hta`, `roll_forward_contract`, `cancel_forward_contract`, `claim_force_majeure` (`src/farmbench/tools/registry/markets.ts`) | source-verified |
| Pricing | `FORWARD_PREMIUM_BPS`; `signForwardContract` (`src/farmbench/engine/marketing-contracts.ts`) clamps caller floors/basis to `FORWARD_TERM_BANDS` and echoes ignored args; HTA one-shot lock via `adviceHtaDecision` | source-verified |
| Roll/cancel fees | catalog-derived; out-of-band overrides flagged `ignoredFeeOverride` (F21-01/F21-02 resolved) | source-verified |
| Delivery | contract delivery checks each lot with `lienSaleGuard`; pledged lots stay unsold and count toward shortfall; unit matching enforced | source-verified |
| Shortfall | buyback booked at `FORWARD_SHORTFALL_PENALTY_CENTS_PER_UNIT`; no buyer blacklist from a seller shortfall | source-verified |
| Buyer default | `BUYER_DEFAULT_HAIRCUT_PCT` and `BUYER_DEFAULT_COLLECTION_RECOVERY_PCT`; `buyerDefaultKey` read by deferred-pay settlement - no current public workflow writes that marker (so buyer nonpayment is not yet an end-to-end event) | source-verified |
| Night caller | `settleDueForwardContracts`/`settleDueCollections` in the market Night pass | source-verified |

## Gate Results

All applicable gates pass on the seller side; the buyer-default branch is structurally present but not reachable end-to-end (documented, not newly reported as a defect here).

No findings at this stage.
