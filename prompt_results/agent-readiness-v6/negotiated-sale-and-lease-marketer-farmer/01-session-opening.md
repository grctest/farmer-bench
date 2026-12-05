# 108 Stage 1 — Session opening

**Stage verdict: FULLY FUNCTIONAL (source-verified).** Both buyer and
landlord sessions open from engine-derived marks with a hidden seeded
reservation; caller-forged price/standing/reserve are ignored and echoed.

## Evidence matrix

| Gate | Evidence | Exact symbol |
|---|---|---|
| Exposed | `open_negotiation` (negotiation domain, phase `*`, order 119) + `get_negotiation_status` (read-only). One registry entry each via `advancedSystemsToolEntries`/`negotiationToolEntries` filter. | `tools/registry/advanced-systems.ts#openNegotiationTool`, `#negotiationTool`, `#advancedSystemsToolEntries` |
| Reachable | Profile resolved from catalog by `profileId` or `counterpartyKind` (`UNKNOWN_PROFILE` otherwise). `subjectKind ∈ input\|output\|lease\|wage`. Fair mark derived only from market price / lot product / catalog subject mark — never caller `fairPriceCents` (echoed in `ignoredArgs`). Buyer sessions address the canonical elevator-staff counterparty; landlord standing from landlord reputation, buyer standing from `getBuyerStanding`. `relationshipScore`/`reserve`/`bidSpreadFraction` caller values ignored+echoed. | `openNegotiationTool`; `catalogSubjectMarkCents`; `buyer-standing.ts#getBuyerStanding` |
| Executed | `createNegotiationSession` computes expiry (`profile.expiry_days`), clamps relationship score 0–100, derives `reservationPriceCents = fair × (1 ± spread×relationshipFactor + noise(seed, sessionId, openedDay))` (sign by direction: farmer_sells +, farmer_buys −), persists `fairPriceCents`+`runSeed`+`relationshipFactor` for later rounds. Session appended to `state.negotiation.sessions`. | `engine/negotiation.ts#createNegotiationSession`, `#seededReservationPriceCents`, `#negotiationDirection` |
| Effective | Reservation is genuinely hidden: `publicNegotiationSessions` projects id/counterparty/subject/dates/maxRounds/relationshipScore+Factor/offers/agreedPrice — no reservation, fair, or seed fields. Offers projection keeps farmer offers + latest counterparty round only. | `tools/registry/advanced-systems-negotiation.ts#publicNegotiationSessions` |
| Observable | Open response returns the public session + `fairPriceCents`, `standingSource`, resolved reputation key, `ignoredArgs`. Agent cannot recover the walk-away by listing (all rows mapped through the same projection). | `openNegotiationTool` response |
| Settled/durable | Session persists in state (survives ticks; Night sweep Stage 5). Default id `NEG-{year}-{day}-{n}` from session count — collision risk under caller-supplied ids is F108-03 (Low). | `negotiation` state seam; `state/types.ts` session schema |
| Repeatable/economical | Re-opening same day/counterparty creates a new seeded session (new id unless caller forces one); each is bounded by profile expiry/rounds. No cash moves at open. | `createNegotiationSession` |

## Trace

`open_negotiation` → catalog profile + engine mark + persisted standing →
`createNegotiationSession` (seeded reservation, hidden) → persisted session →
`publicNegotiationSessions` redaction on every read path (open, offer,
status). Registry chain: `TOOL_REGISTRY` → phase `*` →
`validateToolArgs`/`schemaWithExtraArgs` → `invokeTool`.
