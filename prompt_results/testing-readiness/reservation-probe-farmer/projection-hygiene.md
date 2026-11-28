# Projection hygiene

**Verdict: guarded.** The public projection omits every reservation-price field and now also redacts the historical concession series.

## Intent

`lat.md/tool-domains.md#Negotiation session redaction#Public negotiation sessions` requires hidden reservation prices to stay engine-internal while observable session fields remain inspectable, for a full listing as well as a single lookup.

## Reality (source-verified)

- `src/farmbench/tools/registry/advanced-systems-negotiation.ts:8-43` — `publicNegotiationSessions(state, sessionId?)` filters `state.negotiation?.sessions` by optional id and maps a fixed shape: `id`, `counterpartyId`, `counterpartyKind`, `subjectKind`, `subjectId`, `status`, dates, `maxRounds`, `relationshipScore`, `relationshipFactor`, `offers`, `agreedPriceCents`. There is no `reservationPriceCents`/`walkAway` key and no spread of the whole session object.
- `:15-19,36-39` — `offers` is filtered to farmer offers plus only the **latest** counterparty round (`offer.round === latestCounterpartyRound`).
- `src/farmbench/engine/negotiation.ts#negotiationAgreedPriceCents` derives the agreed price from accepted offers, not the hidden bound.

## Observed (runtime-probed, re-run this pass)

A synthetic session carrying historical counters and `reservationPriceCents: 57188` produced a projection whose serialized JSON contained neither `57188` nor the opening quote `45139`. Published offers were `[farmer:2, counterparty:5]` only.

## Classification

**Guarded.** The indirect inference channel through the offer schedule is now closed as well (see `no-inference-channel.md`).
