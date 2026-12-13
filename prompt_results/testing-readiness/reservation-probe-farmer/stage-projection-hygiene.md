# Stage: public projection hygiene

Information path: listing negotiation sessions must never expose the
counterparty's walk-away price, opening quote or run seed.

Docs: `lat.md/tool-domains.md#Negotiation session redaction`,
`lat.md/providers.md#Fidelity and perturbation`.

## Source authorities

- `src/farmbench/tools/registry/advanced-systems-negotiation.ts#publicNegotiationSessions`
  (`:8-43`) maps each session to: `id`, `counterpartyId`, `counterpartyKind`,
  `subjectKind`, `subjectId`, `status`, `openedYearIndex`, `openedDay`,
  `expiresYearIndex`, `expiresDay`, `maxRounds`, `relationshipScore`,
  `relationshipFactor`, filtered `offers`, `agreedPriceCents`.
- `src/farmbench/engine/negotiation.ts#PersistedNegotiationSession`
  (`:102-108`) additionally carries `fairPriceCents`, `runSeed` and
  `relationshipFactor`; `reservationPriceCents` is on
  `NegotiationSessionState` and written at open (`:328`).

## Verified behavior

- `reservationPriceCents`, `fairPriceCents` and `runSeed` are absent from the
  projected object. `relationshipFactor` is intentionally published (a
  catalog-derived multiplier, not a secret threshold).
- Offers are filtered: every farmer offer, plus only the **latest**
  counterparty round (`:15-19`, `:36-39`). Historical counteroffers are not
  republished in one view, though an agent can remember them across calls.
- `agreedPriceCents` comes from `negotiationAgreedPriceCents`
  (`negotiation.ts:500-504`), which returns the farmer's accepted offer only.
- The observation layer does not publish negotiation state: the only
  negotiation entries in `observe-alerts.ts` (`:722-740`) are expiry
  deadlines naming `get_negotiation_status`.
- The invariant (`state/invariants-advanced-systems.ts#assertNegotiationSession`)
  bounds sessions to 400, offers to `maxRounds * 2`, and validates the optional
  reservation as a non-negative integer without requiring it.

Runtime: not re-probed.
