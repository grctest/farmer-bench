# Stage 2 - Reservation

Is `seededReservationPriceCents` derived from seed and state, never from caller
input?

## What works

- `seededReservationPriceCents` (`src/farmbench/engine/negotiation.ts:181-217`)
  derives the hidden walk-away price from the run seed, session id, opened day,
  catalog profile spread, relationship factor and subject direction. The noise
  draw uses `uniform(seed, 'negotiation', openedDay, sessionId:reservation, 0)`.
- Live callers: `createNegotiationSession` (`negotiation.ts:305-313`),
  `submitNegotiationOffer`'s legacy fallback (`:401-411`) and
  `reopenNegotiationSession` (`:537-545`).
- Caller input cannot set it: `open_negotiation` ignores `reserve` and
  `fairPriceCents` (`advanced-systems.ts:447-460`) and the reservation is
  redacted from every public session read
  (`advanced-systems-negotiation.ts:10-51`).
- The relationship factor is catalog-weighted and clamped
  (`negotiation.ts:162-178`, `RELATIONSHIP_FACTOR_MIN/MAX` `:150-152`).

## What is broken or missing

- **Same-day reopen keeps the same seed.** `reopenNegotiationSession` re-seeds
  using the current day (`negotiation.ts:537-545`); a reopen on the same day
  with the same session id reproduces the same reservation (modulo the +2
  relationship score per countered round). The comment at `:534-536` claims
  re-seeding prevents bisection, but same-day reopens do not re-randomize.
- **Reopen is free.** The `reopen_negotiation` tool
  (`src/farmbench/tools/registry/leases.ts:700-783`) charges nothing, so an
  agent can reset the offer history repeatedly and probe the threshold.
- **Reservation is persisted in clear state.** It is a session field
  (`src/farmbench/engine/state/advanced-systems-state.ts:83`) and only the
  registry redacts it; any future raw-state or snapshot read would leak it.

## How to fix

1. Re-seed on a monotonic reopen counter (not just the day) or on a fresh
   session id, so a reopen always draws a new threshold.
2. Charge a reopening fee or cap reopens per negotiation.
3. Keep the reservation out of exported state views, or mark it write-only.
