# Stage 4 - Offers

Does `submitNegotiationOffer` mutate session state through the dispatcher?

## What works

- The tool `make_negotiation_offer` (`src/farmbench/tools/registry/advanced-systems.ts:500`)
  calls `submitNegotiationOffer` (`:542-556`) and persists the returned session
  into `state.negotiation.sessions` (`:557-570`), advancing
  `lastNegotiationYearIndex/Day`.
- `submitNegotiationOffer` (`src/farmbench/engine/negotiation.ts:366-483`)
  validates the price, refuses closed/expired sessions, enforces `maxRounds`,
  records the farmer offer, decides acceptance against the hidden reservation,
  and appends the counterparty counter or closes the session.
- A caller `fairPriceCents` is ignored and reported (`advanced-systems.ts:526-530`,
  `:571-575`); the base is the persisted session fair price or the last counter
  (`:527-531`).
- Sessions are bounded and persisted by the state schema
  (`src/farmbench/engine/state/advanced-systems-state.ts`).

## What is broken or missing

- **No check that the offer matches the session subject/unit.** The offer tool
  does not validate `unit` against the subject lot; settlement later rejects a
  unit mismatch (`advanced-systems.ts:650-670`), so a whole negotiation can end
  with an unsettleable accepted offer.
- **Accepted sessions are not marked with the round that accepted them** beyond
  the offer list; `negotiationAcceptedOffer` scans backwards for the last farmer
  offer (`negotiation.ts:486-497`), which is correct only if no farmer offer is
  appended after acceptance (the code stops, so it holds).
- **A below-band offer is accepted by the engine** and only fails at settlement
  (see `06-hard-band.md`).

## How to fix

1. Validate the offer unit/quantity against the session subject at offer time.
2. Check the agreed price against the engine-mark band at acceptance time and
   warn (or refuse) before marking the session accepted.
