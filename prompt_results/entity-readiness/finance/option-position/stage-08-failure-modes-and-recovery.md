# Stage 8 — Failure modes and recovery (`option position`)

**Stage verdict: Partially functional (source-verified).**

| Failure | Code/source | Non-destructive | Recovery | Evidence |
|---|---|---|---|---|
| Insufficient cash | `INSUFFICIENT_FUNDS` (`advanced-systems.ts:765-771`) | Yes | `borrow_operating_line` | source-verified |
| Unknown contract / side / strike | `UNKNOWN_CONTRACT`/`VALIDATION_ERROR` (`:692-698,746-752`; `options.ts:526-539`) | Yes | published contract/strike | source-verified |
| Caller-forged mark/exercise | ignored and echoed (`advanced-systems.ts:888-897`) | Yes | engine mark only | source-verified |
| Duplicate settlement | closed-position status short-circuit (`options.ts:398-405`); Night auto-settlement checks status | Yes | — | source-verified |
| Margin call | `optionMarginCallCents` + balanced posting (`financial-lifecycle.ts:155-206`) | Yes — priced | add cash / close | source-verified |
| Blocked sale / covenant breach | `SALE_REQUIRES_LIEN_RELEASE`, `covenantResults` | Yes | `release_lien` | source-verified |
| Fractional quantity | non-integer premium → ledger integer guard → `HARNESS_ERROR` (OP-03) | State unchanged, misclassified | typed validation | source-verified |
| Caller-set expiry/floor | accepted (OP-01) | Yes but changes economics | engine-derived expiry needed | source-verified |

No runtime retry executed; invariant survival is source-derived.

**Findings:** OP-01, OP-02, OP-03, OP-04. **Regressions:** positive — each domain rejection returns unchanged state with a named reason; negative — a forged price/exercise cannot set the payout.
