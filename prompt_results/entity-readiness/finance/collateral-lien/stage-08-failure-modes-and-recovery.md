# Stage 8 — Failure modes and recovery (collateral and lien)

Verdict: **pass** — all enumerated failures are specific and non-destructive with enabling tools; no cash mint found. Evidence: source-verified; runtime not re-probed.

## Evidence matrix

| Failure | Class | Source symbol | Result |
|---|---|---|---|
| Insufficient cash | source-verified | `pay_off_lien` cash check; `INSUFFICIENT_FUNDS` in finance tools | pass |
| Ineligible collateral | source-verified | `UNKNOWN_COLLATERAL` (`finance-credit.ts:671-682`) | pass |
| Missed notice / covenant breach | source-verified | `COVENANT_BREACH`/`COVENANT_DEFAULT` notices | pass |
| Caller-forged collateral value | source-verified | `ignoredArgs` at `finance-credit.ts:659-666` | pass |
| Duplicate settlement | source-verified | `recordLienRelease` guard, unique notice ids | pass |
| Blocked sale | source-verified | `SALE_REQUIRES_LIEN_RELEASE → release_lien`; `NOT_PLEDGED`/`PAYOFF_REQUIRED` | pass |

## Full trace

- **Public tool/action + schema:** `pledge_collateral`, `pay_off_lien`, `release_lien`, sale tools.
- **Registration/availability:** single registrations.
- **Handler:** rejection arms return unchanged state or explicit marker; `release_lien` verifies pledge then payoff.
- **Engine mutation:** `postLedgerEntry` guards balance; no partial writes.
- **Scheduler/Night:** each subsystem returns a whole new state.
- **Persisted state/invariants:** marker prefixes; unique notice ids via `uniqueNoticeId`.
- **Observation/alert:** specific codes with `enablingTool` (`pay_off_lien`, `release_lien`, `get_lender_status`).
- **Ledger/NAV:** no cash on rejected paths; payoff posts once.
- **Fix refs:** none blocking.
