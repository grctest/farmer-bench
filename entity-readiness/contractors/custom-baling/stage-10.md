# Stage 10 — Standing and reputation consequences

Persona: seed `farmbench-audit-baling-2026`, `standard`, default opening, 365-day horizon. **Source-verified**; no runtime probe.

## Gate summary

| Gate | Result | Basis |
|---|---|---|
| Exposed | Pass | `contractorScore` in `get_contractor_market`; bands in observation |
| Reachable | Pass | score read from persisted state on every booking |
| Executed | Partial | −3 on cancel works; +2 on honour works only in the immediate path |
| Effective | Fail | future booking honour (the documented 25%-term path) never grants +2 (CB-02) |
| Observable + recoverable | Pass | score surfaced via tool + observation bands |
| Settled + durable | Pass | score persisted in `state.reputation` |
| Repeatable + economical | Partial | next booking reads updated score, but the honour update never happens for future bookings |

## Evidence matrix

| Claim | Exact source symbol (file:line) | Evidence class | Result |
|---|---|---|---|
| +2 honouring | `machinery.ts:1392-1406` (immediate path only) | source-verified | Partial |
| −3 cancellation | `machinery.ts:1477-1492` | source-verified | Pass |
| +2 applied once on future honour | `coop-system.ts:402-515` has no `adjustReputation` call | source-verified | **Fail (CB-02)** |
| Next booking reads updated score | `machinery.ts:120-130` → `contractorContext` at `1098,1199`; `reputation.ts:119-151` | source-verified | Pass |
| 0/50/100 → 0.8/1.0/1.2 | `contractor-capacity.ts:395` (`0.8 + score/250`) | source-verified | Pass |
| Score persisted + surfaced | `reputation.ts:142-150`; `machinery.ts:877-878`; `observe-views.ts:2365-2369` | source-verified | Pass |
| Overpay neither buys capacity nor mints cash | `contractor-capacity.ts:270-287`; `scoring.ts:813-853` | source-verified | Pass |

## Full trace

- **Public tool/action + schema:** `hire_contractor`, `cancel_contractor_booking`, `get_contractor_market` (`contractorScore`).
- **Registration/availability predicate:** as prior stages.
- **Handler:** `machinery.ts:1392-1406` (+2), `1477-1492` (−3), `120-130` (score read).
- **Engine mutation:** `adjustReputation` (`reputation.ts:119-151`) clamps 0..100, increments `violations` on negative delta, stamps year/day/reason.
- **Scheduler/Night caller:** `settleDueContractorBookings` (`coop-system.ts:402-515`) settles a honoured future booking **without** calling `adjustReputation` — CB-02. Wiring `labor-system.ts:606-611`.
- **Persisted state + invariants:** `state.reputation.counterparties.contractor` (`reputation.ts:142-150`); `DEFAULT_REPUTATION_SCORE = 50` (`reputation.ts:35,74`); no invariant on reputation bounds beyond clamp.
- **Observation/alert:** `observe-views.ts:2365-2369` reputation bands; `get_contractor_market` score; no alert about damaged/trusted relationship specifically for baling.
- **Ledger/NAV settlement:** reputation does not post ledger; it changes capacity via `contractorAdjustedRemainingPct` (`contractor-capacity.ts:327-340`).
- **Exact source symbols:** as in the matrix. Evidence class **source-verified**.

## Stage verdict

Reputation mechanics are **source-verified except for the missing +2 on honoured future bookings** (CB-02, High).
