# Stage 5 — Negotiation and sale

**Audit header:** seed 1 (not executed), ruleset `realism_v1`, opening `standard`,
horizon 365 days. Evidence class: **source-verified** only. Runtime probe: not
performed.

## Scope

`open_negotiation`, `make_negotiation_offer`, `get_negotiation_status`, and
`settle_negotiated_sale`; verify hidden seeded reservation, bounded rounds/expiry,
engine-mark price bands, accepted-lot consumption, and caller-price rejection.

## Evidence matrix

| Loop step | Tool / action | Schema & availability | Handler → engine | Night caller | Persisted state / invariants | Ledger / NAV | Observation / alerts | Exact source | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| Open session | `open_negotiation` (`*`) | `schemaWithExtraArgs` (echoes `reserve`, `fairPriceCents`, etc. as ignored) | resolves catalog profile; derives `fairPriceCents` from engine market mark, inventory lot `valueCents/qty`, or catalog base; buyer profile maps to `COUNTERPARTY.elevatorStaff`; `createNegotiationSession` seeds hidden `reservationPriceCents` from seed/session/day and persisted relationship score | none | `state.negotiation.sessions` with hidden `reservationPriceCents`; `assertNegotiations`; **L-02** duplicate caller `sessionId` not guarded | none | `get_negotiation_status` (redacted by `publicNegotiationSessions`); `negotiation_expiry` deadline | `advanced-systems.ts` entry; `negotiation.ts#createNegotiationSession`, `seededReservationPriceCents` | source-verified |
| Offer round | `make_negotiation_offer` (`*`) | generated; `sessionId`, `priceCents`, `quantity`, `unit` | re-derives profile; uses persisted `fairPriceCents` (caller `fairPriceCents` ignored); `submitNegotiationOffer` increments round (≤ `maxRounds`), returns `INVALID`/`REFUSED`/`EXPIRED`/`COUNTERED`/`ACCEPTED`; hidden reservation and acceptance price are seeded in `counterQuoteForRound` | none | offers appended with round number; `relationshipScore` +2 on countered rounds; `assertNegotiationOffer` validates ordering and price | none | post-acceptance `negotiationAgreedPriceCents`; `negotiation_expiry` metrics | `advanced-systems.ts` entry; `negotiation.ts#submitNegotiationOffer`, `counterQuoteForRound` | source-verified |
| Status | `get_negotiation_status` (`*`, read-only) | generated (`sessionId`) | `publicNegotiationSessions` strips `reservationPriceCents`; exposes fair market mark, accepted band (0.5×–2×), offers, status | none | read-only | none | `get_negotiation_status`; expiration notice | `advanced-systems.ts` entry; `advanced-systems-negotiation.ts#publicNegotiationSessions` | source-verified |
| Settle | `settle_negotiated_sale` (`*`) | `schemaWithExtraArgs` (extra `priceCents` echoed); generated fallback keys include `sessionId`, `lotId`, `quantity` | requires accepted output session, not already `settled`; expires session by clock; `negotiationAcceptedOffer`; lot matches `session.subjectId` when it names one; `negotiatedSalePriceWithinBand(mark, agreedPrice)` 0.5×–2×; rejects buyer standing block; `sellSpotLot` consumes the lot with the agreed price as an engine-validated contract term | none | session `note: 'settled'`; inventory lot reduced; `assertNegotiations` | `sellSpotLot` posts `cash` debit / `crop_sales` credit; `recordBuyerSale` adjusts reputation | settlement data echoes `ignoredPriceCents` / `ignoredQuantity`; `get_contract_settlement` not used | `advanced-systems.ts` entry; `negotiation.ts#negotiationAcceptedOffer`, `negotiatedSalePriceWithinBand` | source-verified |
| Withdraw/reopen | `withdraw_negotiation` (M/A/E), `reopen_negotiation` (M/A/E) | explicit schemas (`sessionId`) | withdraw sets `withdrawn`; reopen re-seeds reservation on the reopen day (prevents bisection on the same threshold) and clears offers | none | statuses open/accepted/refused/expired/withdrawn | none | `SESSION_NOT_OPEN`, `EXPIRED`, `ALREADY_SETTLED` paths | `advanced-systems.ts`; `leases.ts` reopen; `negotiation.ts#reopenNegotiationSession` | source-verified |

## Caller-economics resistance (source-derived)

- `open_negotiation`: caller `fairPriceCents`, `relationshipScore`,
  `bidSpreadFraction`, and `reserve` are ignored and echoed (`ignoredArgs`); the
  base is read from engine state or catalog.
- `make_negotiation_offer`: caller `fairPriceCents` is ignored; the session
  persists the engine-derived fair price, and `submitNegotiationOffer` uses the
  persisted value.
- `settle_negotiated_sale`: caller `priceCents` is ignored (echoed as
  `ignoredPriceCents`); the agreed price is the accepted offer and is bounded
  against the engine mark before `sellSpotLot`; the mark is also passed as the
  reference so the anti-mint clamp cannot truncate an in-band contract.

## Known gap (still open)

- **L-01 / F21-03 (Low):** when the accepted offer has no persisted quantity,
  `settle_negotiated_sale` falls back to the entire lot quantity; caller
  `quantity` is ignored (echoed as `ignoredQuantity`).

## Gate verdict (this pass)

- Exposed: pass (no duplicate/shadow entries; schemas cover the handler reads).
- Reachable: pass (profile/state gates and produce a session; fair-price base
  must exist).
- Executed: pass (handlers mutate the seeded session state and consume lots).
- Effective: reservation hidden, rounds/expiry bounded, sale band enforced,
  accepted lot identity validated.
- Observable: pass (`get_negotiation_status`, expiry deadline).
- Settled/durable: pass; reputation recorded on settlement.
- **Stage status: functional at source level apart from L-01 (Low); runtime not
  re-probed.**
