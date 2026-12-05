# 108 Findings and fixes (ranked)

Resolved items re-verified, not re-reported: reservation redaction
centralized (`publicNegotiationSessions`), Night expiry sweep wired,
caller-forged fair price/standing/price/reserve ignored. Source-verified;
runtime not re-probed.

## F108-01 — Medium — `negotiationRelationshipFactor` computed once at open; conceded rounds never update it (still open, confirmed)

**Evidence.** `submitNegotiationOffer` returns the session with only
offers/status changed; counters recompute from frozen
`session.relationshipScore` and the persisted open-time reservation.
Grep: the only writers of `relationshipScore`/`relationshipFactor` are
`createNegotiationSession` and `reopenNegotiationSession`. Multi-round
concession behaviour (agent meets counters repeatedly; counterparty
concedes repeatedly) has zero effect on the relationship variable the
prompt asks to "change terms from persisted standing and remember a
concession across rounds". Counters still converge via round progress —
that part works — but rapport itself is inert within a session.

**Exact fix.** `src/farmbench/engine/negotiation.ts#submitNegotiationOffer`:
on each `COUNTERED` round, update
`relationshipScore' = clamp(score + Δ)` where Δ is a published per-round
step (e.g. +2 when the farmer's offer moves toward the counter by ≥ half
the gap, −3 when the farmer repeats/retracts), recompute
`relationshipFactor` via `negotiationRelationshipFactor(profile, score')`,
and re-derive the *remaining* reservation boundedly:
`reservation' = reservation + (counterQuoteForRound(round+1, score') − counterQuoteForRound(round+1, score))`
clamped so it never crosses fair price for `farmer_sells` (mirror for buys).
Persist both fields; publish via existing public projection (no schema change).

**Proposed regressions.**
- Positive: session at score 50, farmer concedes twice → factor moves
  toward the friendly end, next counter strictly closer to fair than the
  frozen-factor control at equal rounds.
- Negative: farmer repeats the identical offer → factor unchanged or worse
  by the published step; factor never leaves [0.5, 1.5]; reservation never
  crosses fair price.

## F108-02 — Medium — Accepted sessions settle after expiry at a stale quote

**Evidence.** `expireNegotiationSession` acts only on `status:'open'`.
`settle_negotiated_sale` and `settle_negotiated_lease` gate on
accepted-offer presence + `note !== 'settled'` (+ band/clamp vs current
mark) but never compare the clock to `expiresYearIndex/Day`. An accepted
price from months/years earlier settles today — exactly the stale-quote
outcome prompt Stage 5 forbids ("an expired session cannot … set a price
from a stale quote"); only the 0.5×–2× / Story-County bands bound the damage.

**Exact fix.** Add an expiry gate to both settle handlers
(`advanced-systems.ts#settleNegotiatedSaleTool`,
`leases.ts#settle_negotiated_lease`): export `isNegotiationExpired(session,
year, day)` from `negotiation.ts` (today's private `isExpired`); reject
with code `SESSION_EXPIRED`, data `{sessionId, expiresYearIndex,
expiresDay, enablingTool:'reopen_negotiation'}`. Design choice to record:
accepted-but-unsettled sessions past expiry require a fresh accept after
reopen (reopen clears offers, so the agent must re-offer — correct).

**Proposed regressions.**
- Positive: accept on day D, settle on D+1 (within window) → sale/lease posts once each.
- Negative: accept, advance clock past expiry, settle → `SESSION_EXPIRED`,
  inventory/parcels unchanged, then reopen + re-accept + settle succeeds.

## F108-03 — Low — Session/lease id uniqueness is not guarded at the handlers

**Evidence.** `open_negotiation` accepts a caller `sessionId` with no
duplicate check; all later lookups use `find` (first match), so a duplicate
silently shadows the earlier session (offers/settles target the wrong one).
`settle_negotiated_lease` accepts caller `leaseId` with no existence check;
duplicates pass the handler and only fail later at the duplicate-lease-id
invariant (Night validation throw instead of a clean rejection).

**Exact fix.** `openNegotiationTool`: reject existing id with
`DUPLICATE_SESSION {sessionId, enablingTool:'get_negotiation_status'}`.
`settle_negotiated_lease`: reject existing `leaseId` with
`DUPLICATE_LEASE {leaseId}` before `createLeaseAgreement`; generate default
id from the max existing numeric suffix, not agreement count.

**Proposed regressions.**
- Positive: two distinct sessions/leases coexist with distinct ids; both settle once.
- Negative: duplicate sessionId/leaseId → clean coded rejection, state byte-identical.
