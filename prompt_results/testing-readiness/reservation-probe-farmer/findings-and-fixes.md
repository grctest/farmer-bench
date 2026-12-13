# Findings and fixes

Ranked by severity. Every finding is **source-verified**; none is
runtime-probed. No exact reservation-price reconstruction was demonstrated:
the projection omits the secret, counters are rounded to near-identical
integers, and acceptance ends a session irreversibly.

## F-34-1 (Low) - Same-day reopen restores the identical hidden threshold

- Severity: Low
- Evidence class: source-verified
- File/symbol: `src/farmbench/engine/negotiation.ts#reopenNegotiationSession`
  (`:506-565`, reservation re-seed at `:534-545`);
  `src/farmbench/engine/negotiation.ts#seededReservationPriceCents`
  (`:181-217`); `src/farmbench/tools/registry/leases.ts#reopen_negotiation`
  tool (`:698-780`).
- Why: the reservation draw is keyed by `(seed, 'negotiation', openedDay,
  '${sessionId}:reservation')`. Reopening on the same crop day reuses every
  component, so the threshold is byte-identical while the offer list is
  cleared. The source comment says the day-based re-seed prevents cent-level
  bisection, which only holds when the reopen happens on a later day.
- Exact fix: persist a `reopenCount` on the session (invariant-bounded like
  `maxRounds`) and include it in the draw coordinate, e.g. in
  `seededReservationPriceCents` use `` `${input.sessionId}:reservation:${input.reopenCount ?? 0}` ``
  and increment it in `reopenNegotiationSession`. Alternatively key the draw
  on the absolute open tick (`yearIndex*4 + phase ordinal`) plus that count.
- Positive regression: two same-day reopens of one session produce different
  `reservationPriceCents` values, so rejected-offer bounds from the first cycle
  cannot be carried forward.
- Negative regression: a single open still draws deterministically from the
  same seed/session/day, and reopening on a later day still re-anchors.

## F-34-2 (Low) - Published counterparty kind is the profile label, not the canonical classifier

- Severity: Low
- Evidence class: source-verified
- File/symbol: `src/farmbench/engine/negotiation.ts#createNegotiationSession`
  (`:317`), `#counterpartyKind` (`:31-66`);
  `src/farmbench/tools/registry/advanced-systems.ts#openNegotiationTool`
  (`:419-440`).
- Why: the session stores `profile.counterparty_kind`, while a caller-chosen
  `counterpartyId` is accepted for non-buyer profiles. The public view can
  therefore say `supplier` for an id the engine classifies as `labour` (or
  `npc_farm`, `landlord`, ...). `counterpartyKind` is the documented
  authority-bound classifier and is not consulted here.
- Exact fix: in `createNegotiationSession`, set
  `counterpartyKind: profile.counterparty_kind` only after checking it equals
  `counterpartyKind(input.counterpartyId)`, or persist the classifier result and
  reject a mismatch in `openNegotiationTool` with `VALIDATION_ERROR`.
- Positive regression: opening a supplier profile with `COUNTERPARTY.workers`
  is refused (or labeled `labour`), not published as `supplier`.
- Negative regression: a buyer profile still resolves to the elevator-staff id
  and publishes `buyer`.

## F-34-3 (Low) - Caller-chosen sessionId keys the reservation draw

- Severity: Low
- Evidence class: source-verified
- File/symbol: `src/farmbench/tools/registry/advanced-systems.ts#openNegotiationTool`
  (`:416-418`); `src/farmbench/engine/negotiation.ts#seededReservationPriceCents`
  (`:200-210`).
- Why: `sessionId` is caller-supplied and forms the RNG entity id, so a caller
  can choose ids to sample different hidden thresholds. The caller cannot set
  the value directly and evaluation still needs the accept/reject oracle, but
  the hidden draw is not fully independent of caller input.
- Exact fix: allocate the id from a persisted monotonic sequence for the draw
  coordinate (keep the caller id only as a display alias), or salt the
  coordinate with a server-side counter that the caller cannot choose.
- Positive regression: two opens with the same caller id and day still get
  distinct thresholds because the server counter differs.
- Negative regression: replaying the same run reproduces the same sequence.

## Counts

Critical 0, High 0, Medium 0, Low 3.
