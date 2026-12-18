# Stage 4 - Offers

Question: does `submitNegotiationOffer` mutate session state through the dispatcher?

## What works

- **source-verified** `make_negotiation_offer` (`src/farmbench/tools/registry/advanced-systems.ts:520-604`)
  resolves the session and its catalog profile by counterparty kind, calls
  `submitNegotiationOffer`, and writes the returned session back into
  `state.negotiation.sessions`, stamping `lastNegotiationYearIndex/Day`. The dispatcher commits
  the replacement state after its guard chain (`runner/dispatcher.ts:1608-1641`).
- **source-verified** `submitNegotiationOffer` (`engine/negotiation.ts:462-587`) validates a
  positive whole-cent offer, refuses a non-open session, expires a stale one, caps at `maxRounds`,
  appends the farmer offer (with optional quantity/unit/terms), computes the acceptance threshold
  from the persisted reservation (`:347-368, 518-529`), and on concession appends the counterparty
  counter and raises the relationship score by 2.
- **source-verified** The fair-price base is read from the persisted session, never from the
  caller: `persisted.fairPriceCents ?? 0` (`negotiation.ts:490-496`); the caller `fairPriceCents`
  is echoed in `ignoredArgs` (`advanced-systems.ts:548-552, 590-592`).
- **probe** Seed `'1'`: `make_negotiation_offer` on a fresh L-003 session returned `ACCEPTED`
  through `invokeTool`; the agreed price appeared in the public session readout.

## What is broken or missing for an agent

- **source-verified** Offer `quantity`/`unit` are not checked against the session's subject lot.
  They are forwarded and persisted whenever > 0 / non-empty (`advanced-systems.ts:563-574`,
  `negotiation.ts:508-517`). Settlement only checks the unit if the accepted offer carried one
  (`advanced-systems.ts:706-720`) and only checks quantity against the lot at settlement
  (`:721-735`). An offer can therefore name `quantity` above the lot or a wrong unit and still be
  accepted.
- **source-verified** `open_negotiation` does not check that a caller `sessionId` is unique
  (`advanced-systems.ts:438-492`; it only appends). The state invariant requires unique session ids
  (`state/invariants-advanced-systems.ts:552-590`), so the dispatcher rejects the second call with
  an opaque `VALIDATION_ERROR / INVARIANT_VIOLATION` ("negotiation session DUP-1 is invalid")
  instead of a named duplicate-id code. **probe** confirms exactly this on `sessionId: 'DUP-1'`.
- **source-verified** `open_negotiation` also does not check that `subjectId` names a real lot or
  crop; an unknown subject only fails later at settlement (`UNKNOWN_LOT`,
  `advanced-systems.ts:677-682`).
- **probe** The acceptance rule is one-sided: for a selling session the buyer accepts *any* offer
  at or below its threshold. A 1-cent offer on a 500-cent lot returned `ACCEPTED` with agreed
  price 1. The only floor is the settlement band (stage 6), so an agent that lowballs locks a
  deal it cannot settle until it attempts settlement.
- **source-verified** Offers on a closed session return `REFUSED` with the unchanged session, but
  the handler still maps it back and stamps the negotiation date - a no-op state write instead of
  an early refusal (`advanced-systems.ts:575-586`).
- **source-verified** `negotiation` is not in `DRY_RUN_DOMAINS` (`tools/registry.ts:235-247`), so
  there is no dry-run preview for an offer or a settlement.

## Fixes

1. In `make_negotiation_offer`, resolve the subject lot and reject quantity above the lot or a
   unit that differs from `lot.unit` before calling the engine.
2. In `open_negotiation`, reject an existing `sessionId` with a named code (e.g.
   `DUPLICATE_SESSION`) and validate the subject id.
3. Reject (or clamp) offers that would put the session outside the settlement band, or at least
   return the band floor/ceiling with each counter so a lowball cannot be accepted unknowingly.
4. Return early on `REFUSED`/`EXPIRED` without writing the session.
5. Add `negotiation` to `DRY_RUN_DOMAINS` (the domain is pure state-to-state) so offers and
   settlement can be previewed.
