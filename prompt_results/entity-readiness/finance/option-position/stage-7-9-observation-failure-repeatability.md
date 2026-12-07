# Option position — Stages 7–9: observation, failure modes, invariants & repeatability

Overall for this group: **Partially functional**. Settlements are idempotent by status and the ledger is balanced, but the status tool omits margin/call and no economic reconciliation was run.

## Evidence matrix

| Stage | Public tool / schema | Registration & availability | Handler | Engine mutation | Night caller | Persisted state & invariants | Observation | Ledger / NAV | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| 7 Observation/alerts | `get_options` | phase `*`, read-only (`advanced-systems.ts:186-194`) | closure | none | n/a | reads positions, marks, intrinsic, open count (`196-248`) | does **not** publish maintenance margin, call amount or next expiry | readable | `advanced-systems.ts:186-251` | source-verified |
| 8 Failure/recovery | `open_option`, `settle_option`, `close_position` | phase `*`/market phases | registry + engine | `ALREADY_SETTLED` when status != open (`advanced-systems.ts:902-908`); short cannot settle before expiry (`909-923`); caller mark/exercise ignored (`924-939`) | n/a | status `open → exercised|expired`; margin zeroed (`options.ts:392-444`) | specific codes `UNKNOWN_POSITION`, `PRECONDITION_FAILED`, `INSUFFICIENT_FUNDS` | no double pay; `optionSettlementCashFlowCents` nets already-posted premium/margin (`options.ts:473-498`) | `options.ts:392-498`, `advanced-systems.ts:880-1010` | source-verified |
| 9 Profit/invariants/repeatability | `get_insolvency_status` | phase `*` | read-only | none | n/a | position status prevents resettlement; marks survive tick | n/a | margin asset counted in NAV via `futuresMarginAssetCents` (market seam) | `options.ts:392-444`, `scoring.ts:611` | source-verified |

## Trace
- **Observation:** `get_options` is strong on position/mark/intrinsic but silent on margin requirement, call amount and the next deadline; a short facing a call must rely on notices.
- **Failure modes:** unknown position, already settled, short-before-expiry, insufficient funds, invalid quantity/date are all specific and non-destructive. Caller-supplied mark and exercise are ignored at the settlement handler.
- **Invariants:** settlement is a pure function of position + engine close; status transitions prevent double settlement; cash and margin legs are balanced.
- **Repeatability/economics:** **not verified.** No second year or 365-day reconciliation; with OP-F1 present, economics cannot be certified even in principle from source alone.
