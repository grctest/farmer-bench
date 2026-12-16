# Stage 4 — Offers

Question: does `submitNegotiationOffer` mutate session state through the dispatcher?

## What works

- **source-verified** The `submit_negotiation_offer` tool finds the session, resolves its profile, calls `submitNegotiationOffer` with the session fair price and the caller's price, and writes the returned session back into `state.negotiation.sessions`, stamping `lastNegotiationYearIndex/Day` (`src/farmbench/tools/registry/advanced-systems.ts:510-615`).
- **source-verified** `submitNegotiationOffer` validates a positive whole-cent price, refuses a closed session, expires a stale one, caps rounds at `maxRounds`, appends the offer, and returns an `accepted`/`counter`/`refused` code (`negotiation.ts:391-520`).
- **source-verified** A caller `fairPriceCents` is echoed as ignored (`advanced-systems.ts:600-610`); the persisted session fair price is used.

## What is broken

- **source-verified** The offer quantity/unit are optional and if supplied by the caller can differ from the lot the session was opened on; settlement later validates the unit and subject lot, but the negotiation itself accepts them.
- **source-verified** A non-open session still returns the unchanged session under a `REFUSED` code, and the tool writes the same session back (no-op) rather than refusing the call.

Fix: validate quantity/unit against the session subject at offer time.
