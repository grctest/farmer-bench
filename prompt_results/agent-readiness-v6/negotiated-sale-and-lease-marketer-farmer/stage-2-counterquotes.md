# Stage 2 — Counterquotes

**Stage verdict: Partially functional.** `make_negotiation_offer` routes to `submitNegotiationOffer`,
whose counterprice is a bounded interpolation between the engine-derived opening quote and the
hidden seeded reservation — never a caller-chosen mark. The caller's `fairPriceCents` is ignored and
echoed. However, the exported provider schema for this tool omits `quantity`/`unit` and declares
`priceCents` `readOnly`, an in-band lowball is `ACCEPTED` before the band gate runs, and the
negotiation domain has no dry-run preview.

## Evidence basis

| Field | Value |
| --- | --- |
| seed | none executed (source-only); nominal framing seed `3` |
| rulesetId | `realism_v1` |
| opening scenario | `standard` |
| horizon | 365 days / 1,460 ticks |
| probe | none — runtime behavior not re-probed (prior audit's seed-1 counterquote probe is historical only) |

## Evidence matrix — `make_negotiation_offer`

| Trace element | Current reality | Evidence class |
| --- | --- | --- |
| Public tool / action | `make_negotiation_offer`, `action: 'offer'`, phase `'*'`. | source-verified |
| Exact schema | No hand-written `inputSchema`; generated fallback narrowed by `mutationToolArgKeys` (`registry.ts:391-413`). Committed manifest (`docs/reference/tools/negotiation-3.json`) declares `sessionId`, `fairPriceCents`, `priceCents` with `readOnly: true`, and **no** `quantity` or `unit`. | source-verified + committed-artifact |
| Registration | `advanced-systems.ts#makeNegotiationOfferTool` at order 120 in `advancedSystemsToolEntries`, spread once into `TOOL_REGISTRY`. | source-verified |
| Availability predicate | `phase: '*'`, no `available`/`prerequisite`; provider-visible. | source-verified |
| Handler | `advanced-systems.ts#makeNegotiationOfferTool:520-604`: resolves session by `sessionId`, resolves profile by `session.counterpartyKind`, reads persisted `fairPriceCents`, calls `submitNegotiationOffer`. | source-verified |
| Engine mutation | `negotiation.ts#submitNegotiationOffer:462-587`: validates price, expiry, round limit; persists farmer offer, optionally counterparty counter; increments `relationshipScore`/`relationshipFactor` on a conceded round. Counterprice from `counterQuoteForRound:330-345` = `opening + (reservation − opening) × progress`, `progress ∈ [0,1]`. | source-verified |
| Scheduler / Night caller | None; round advances synchronously at call time. Expiry is swept at Night (stage 5). | source-verified |
| Persisted state & invariants | Offers appended to `state.negotiation.sessions[].offers`; invariant `assertNegotiationOffer` (`invariants-advanced-systems.ts:592-613`) requires round ≤ 50, non-decreasing rounds, bounded quantity. `offers.length ≤ maxRounds × 2`. | source-verified |
| Observation / alert | Handler returns `publicNegotiationSessions(..., session.id)[0]` with the `counterOfferCents` and the latest counterparty offer visible; `contractFeeBands` and last-negotiation date on status read. | source-verified |
| Ledger / NAV | No money moves on an offer; no NAV effect. | source-verified |
| Evidence class | All rows source-verified unless marked committed-artifact. | source-verified |

## Gate assessment

- **Exposed — partial.** Schema admits `sessionId` and `priceCents` but omits the handler's
  `quantity`/`unit` and marks the price read-only: a schema-conforming provider cannot express a
  unit-bound offer or a writable price cleanly (NSL-04).
- **Reachable — pass.** Any provider-visible session in `open` state is offered; no cash/inventory
  gate on the counter itself. The estate's saleable lot is only needed later at settlement.
- **Executed — pass.** Dispatcher validation and normalization precede `invokeToolCore`; the handler
  routes to the real engine function and the dispatcher commits the returned session state.
- **Effective — pass.** Counterquotes are derived from the seeded `reservationPriceCents`,
  `fairPriceCents`, `relationshipScore` and catalog profile; caller `fairPriceCents` is discarded
  (`negotiation.ts:496`, echoed at `advanced-systems.ts:590-592`). The counter is bounded between
  opening and reservation by construction.
- **Observable and recoverable — partial.** The counter and redacted session are returned, but a
  below-band "accepted" result strands the deal until a failed settlement flips it to `refused`
  (NSL-07); no dry-run preview is available (NSL-11).
- **Settled and durable — pass (offer scope).** Offers persist and remain invariant-valid.
- **Repeatable and economical — partial.** Repeated offers up to `maxRounds` work; technical
  support present, economic value not verifiable without a run.

## Findings in this stage

- **NSL-04 [Medium]** — provider schema omits `quantity`/`unit`; `priceCents` marked `readOnly`.
- **NSL-07 [Medium]** — out-of-band lowball offers are `ACCEPTED`, only rejected at settlement.
- **NSL-11 [Low]** — `negotiation` domain absent from both dry-run sets.

## Verified working (source-verified)

- `counterQuoteForRound` is bounded: `progress = min(1, 1 − ∏(1 − jitteredConcession))` over rounds
  2..N, with each concession clamped to `[0, 0.95]` (`negotiation.ts:284-345`).
- Conceded rounds update `relationshipScore` (+2, clamped 100) and `relationshipFactor`
  (`negotiation.ts:567-581`) — F108-01 resolved; later rounds read the updated score through
  the session passed to `submitNegotiationOffer`.
- Caller-forged price and fair-price inputs are ignored and echoed, not used to move the counter.
