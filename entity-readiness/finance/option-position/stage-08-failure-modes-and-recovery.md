# Stage 8 — Failure modes and recovery (option position)

Verdict: **pass** — all enumerated failures are specific and non-destructive; no cash mint found. Evidence: source-verified; runtime not re-probed.

## Evidence matrix

| Failure | Class | Source symbol | Result |
|---|---|---|---|
| Insufficient cash | source-verified | `advanced-systems.ts:753-759` (`INSUFFICIENT_FUNDS`) | pass |
| Ineligible collateral / unknown contract | source-verified | `UNKNOWN_CONTRACT`, `UNKNOWN_COLLATERAL` | pass |
| Missed notice / expiry | source-verified | `optionExpired`, `OPTION_AUTO_SETTLED` (non-destructive) | pass |
| Covenant breach | source-verified | `lender.ts#checkLenderCovenants:781` | pass |
| Caller-forged price/exercise | source-verified | `IGNORED_SALE_PRICE_ARGS`, settle `ignoredArgs` | pass |
| Duplicate settlement | source-verified | `position.status !== 'open'` short-circuit at `options.ts:366` | pass |
| Blocked sale | source-verified | `SALE_REQUIRES_LIEN_RELEASE → release_lien` | pass |

## Full trace

- **Public tool/action + schema:** `open_option`, `settle_option`, sale tools.
- **Registration/availability:** single registrations.
- **Handler:** rejection arms return unchanged state; `settleOptionPosition` returns early for non-open positions.
- **Engine mutation:** balanced postings only; `postLedgerEntry` guards balance.
- **Scheduler/Night:** lifecycle auto-settle checks status before posting.
- **Persisted state/invariants:** position status, advanced-systems invariants.
- **Observation/alert:** codes in canonical vocabulary with enabling tools where applicable.
- **Ledger/NAV:** no negative or duplicate cash.
- **Fix refs:** none blocking.
