# Projection hygiene

**Verdict: guarded at the field level.** The public projection omits every reservation-price field.

## Intent

`lat.md/tool-domains.md#Negotiation session redaction#Public negotiation sessions` requires that hidden reservation prices stay engine-internal while observable session fields remain inspectable, and that redaction holds for a full listing, not just a single lookup.

## Reality (source-verified)

- `src/farmbench/tools/registry/advanced-systems-negotiation.ts:8-32` — `publicNegotiationSessions(state, sessionId?)` filters `state.negotiation?.sessions` by optional id and maps a fixed shape: `id`, `counterpartyId`, `counterpartyKind`, `subjectKind`, `subjectId`, `status`, `openedYearIndex`, `openedDay`, `expiresYearIndex`, `expiresDay`, `maxRounds`, `relationshipScore`, `relationshipFactor`, `offers`, `agreedPriceCents`. There is no `reservationPriceCents`/`walkAway` key and no spread of the whole session object.
- `src/farmbench/engine/negotiation.ts#negotiationAgreedPriceCents` (`:487`) derives the agreed price from accepted offers, not from the hidden bound.
- Consumers: `tools/registry/advanced-systems.ts:154`, `:427`, `:516` route all session reads through the projection.

## Observed (runtime-probed)

A synthetic session carrying `reservationPriceCents: 57188` produced a projection whose serialized JSON did **not** contain the string `57188`; returned keys matched the fixed shape above.

## Classification

**Guarded** for direct field disclosure. The indirect channel through `offers` is treated separately in `no-inference-channel.md`.
