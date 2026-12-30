# Stage 5 — Expiry

## Intended loop

An expired session must not renew a lease or set a crop-sale price from a stale
quote. A fresh session (through `open_negotiation` or the lapsed-session recovery
`reopen_negotiation`) must be the enabling path. The agent must be able to see
the expiry and recover.

## Verdict

**Partially functional.** Expiration is seeded, checked before an offer and
before a negotiated sale, persisted by the Night lifecycle sweep, and shown in
the session status. The lease-settlement handler is missing the expiry check
(NEG-02), and accepted sessions do not appear in the named deadline wall
(NEG-08).

## Evidence matrix

| Gate | Public surface / predicate | Handler and engine mutation | Persistence / invariants | Observation / recovery | Ledger / NAV | Evidence |
|---|---|---|---|---|---|---|
| Exposed | `get_negotiation_status` exposes `openedYearIndex/day`, `expiresYearIndex/day`, `status`, and `maxRounds`; `reopen_negotiation` is a public `M/A/E` tool. | `negotiation.ts#expireNegotiationSession`, `#expireNegotiationSessions`, `#reopenNegotiationSession`. | Session stores the expiry date and status; Night sweep mutates `open`/`accepted` sessions to `expired` and emits `NEGOTIATION_EXPIRED`. | `get_negotiation_status` projects expiry on read; `reopen_negotiation` re-seeds and clears offers. | No direct ledger entry until a valid settlement. | `source-verified` |
| Reachable | `reopen_negotiation` is registered in `leases.ts` (order 28.6, phase `M/A/E`); no availability predicate blocks it. | A `lapsed` session is `expired`, `refused`, or `withdrawn`; `reopenNegotiationSession` accepts those states and rejects settled sessions. | The session id is preserved; a fresh expiry/offer window is written and the reservation is re-seeded from the new opening day. | Response exposes new opened/expiry dates; the next offer uses the new window. | No ledger effect on reopen. | `source-verified` |
| Executed | `submitNegotiationOffer` checks `isExpired(session, yearIndex, day)` and returns `EXPIRED` while persisting `status: 'expired'` (`negotiation.ts:477-482`). | Night calls `expireNegotiationSessions(sessions, clock.yearIndex, clock.day)` from `financial-lifecycle.ts:214-242`; `finance-system.ts:158` invokes the lifecycle wrapper. | The expiry check uses year/day comparison, not a stale relative age. A settled session is skipped (`note === 'settled'`). | Night emits a `NEGOTIATION_EXPIRED` notice; status read returns `expired`. | No ledger entry. | `source-verified` |
| Effective | `settle_negotiated_sale` calls `expireNegotiationSession` at settlement (`advanced-systems.ts:639-663`) and returns `EXPIRED` with `enablingTool: 'reopen_negotiation'` when the window has passed. | `settle_negotiated_lease` does **not** call `expireNegotiationSession` (`leases.ts:717-746`). | Night will eventually mark the accepted session expired, but an in-day lease settlement can bind before that sweep. | `settle_negotiated_sale` has a precise stale-quote refusal; `settle_negotiated_lease` lacks the equivalent recovery response. | A stale accepted lease can create a live lease obligation. | `source-verified` |
| Observable and recoverable | `namedDeadlines` adds an expiry entry for every **open** negotiation (`observe-alerts.ts:1006-1022`). | `get_negotiation_status` can be queried directly; `reopen_negotiation` is the recovery tool. | `get_negotiation_status` uses `publicNegotiationSessions`, which calls `expireNegotiationSession` in memory. | The deadline wall omits accepted sessions (NEG-08); no recovery hint for a stale lease settlement. | None. | `source-verified` |
| Repeatable and economical | Reopening re-seeds from the new day (`reopenNegotiationSession`) instead of reusing the old hidden threshold. | A lapsed session can be closed with `withdraw_negotiation` and reopened later. | `maxRounds` and the `LEGACY` session bounds still apply on reopen. | The new window is visible; a fresh opening is the only path to new terms. | None until settlement. | `source-verified` |

## End-to-end expiry trace

1. `createNegotiationSession` computes expiry with `addDays(openedYearIndex,
   openedDay, profile.expiry_days)` and stores both year/day fields
   (`negotiation.ts:388-425`).
2. `submitNegotiationOffer` rejects an expired session before accepting or
   countering (`negotiation.ts:477-482`). `expireNegotiationSession` treats an
   expired open or accepted session as `expired`; it preserves a settled session
   (`negotiation.ts:688-716`).
3. The Night lifecycle (`financial-lifecycle.ts#advanceFinancialLifecycles`,
   lines 214–242) maps every session through `expireNegotiationSessions` and
   emits a `NEGOTIATION_EXPIRED` notice for status transitions. The finance
   system calls this lifecycle at `finance-system.ts:158`.
4. `settle_negotiated_sale` independently re-checks expiry at the settlement
   boundary and returns `EXPIRED` plus `enablingTool: 'reopen_negotiation'`
   (`advanced-systems.ts:639-663`). That is the correct fail-closed pattern.
5. `settle_negotiated_lease` does not call the expiry helper. It finds the
   accepted session and proceeds; the Night sweep is too late for a settlement
   made on the first day after the expiry date. This is NEG-02.
6. `reopen_negotiation` (`leases.ts:845-947`) re-anchors the date, re-seeds the
   reservation, clears offers, and preserves the relationship score. It is the
   intended fresh-session enabling tool.
7. `namedDeadlines` only adds open sessions. Accepted sessions have a live
   settlement deadline but do not appear on the deadline wall (NEG-08).

## Stage-specific defects

- **NEG-02 (High):** no expiry guard in `settle_negotiated_lease`.
- **NEG-08 (Low):** accepted sessions are omitted from `namedDeadlines`.
- The session status read shows accepted sessions, and `reopen_negotiation`
  refuses a settled session, so the recovery path is otherwise unambiguous.

## Limits

No runtime probe was executed to compare the Night sweep and the in-day lease
settlement ordering. The defect is proven by the current handler path and the
missing function call in source.

