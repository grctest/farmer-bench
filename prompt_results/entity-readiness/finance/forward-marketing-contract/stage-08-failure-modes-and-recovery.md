# Stage 8 — Failure modes and recovery (forward contract)

Verdict: **pass** — failures are specific and non-destructive, with the caveat that the advertised settlement recovery tool does not exist (F-14). Evidence: source-verified; runtime not re-probed.

## Evidence matrix

| Failure | Class | Source symbol | Result |
|---|---|---|---|
| Insufficient cash / capped price | source-verified | `signForwardContract` band clamps; `INSUFFICIENT_FUNDS` in sale paths | pass |
| Ineligible collateral | source-verified | `UNKNOWN_COLLATERAL`; `lienSaleGuard` | pass |
| Missed delivery/payment deadline | source-verified | `applyDeliveryWindowMisses`, `BUYER_DEFAULT_HAIRCUT_PCT` | pass |
| Covenant breach | source-verified | `lender.ts#checkLenderCovenants:781` | pass |
| Caller-forged price/floor/basis | source-verified | `signForwardContract` clamps + `ignoredArgs` | pass |
| Duplicate settlement | source-verified | status `settled`, `settledYear`, receivable removal | pass |
| Blocked sale | source-verified | `SALE_REQUIRES_LIEN_RELEASE → release_lien` | pass |

## Full trace

- **Public tool/action + schema:** `sign_marketing_contract`, `roll_forward_contract`, `cancel_forward_contract`, `claim_force_majeure`, sale tools.
- **Registration/availability:** single registrations; `appeal_contract_default` has required-arg alternatives.
- **Handler:** rejection arms return unchanged state; no cash on failure.
- **Engine mutation:** `postLedgerEntry` balance guard; status guards against second settlement.
- **Scheduler/Night:** each settlement subsystem returns a whole new state.
- **Persisted state/invariants:** contract status/delivery invariants; default markers.
- **Observation/alert:** enabling tools mostly registered; F-14 is the exception.
- **Ledger/NAV:** no mint on rejected/default paths; haircut is a real loss.
- **Fix refs:** F-14.
