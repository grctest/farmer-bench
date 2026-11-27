# Negotiated sale farmer — agentic readiness audit (v2)

This folder audits one narrow lens: an agent opens a negotiation, submits offers across rounds, watches counter-quotes converge geometrically, and settles only when the agreed price is engine-derived and inside a hard band. It also tries to force a caller-supplied price outside the band and expects rejection. The persona does not auction animals or sell into an elevator pool.

## Scope and method

- Grounded in `README.md` and non-test docs, especially [[lat.md/marketing-channels]], [[lat.md/community-welfare#Counterparty reputation]], [[lat.md/events-markets]], [[lat.md/enterprise-economics#Options and negotiation]], [[lat.md/catalog-domains#Water, sensors, and contracts]], [[lat.md/tool-catalog]], [[lat.md/tool-domains]], [[lat.md/agent-readiness]], [[lat.md/simulation]], [[lat.md/validity]] and [[lat.md/validity-evidence]].
- Traced every section-4 symbol and all callers across `src/` and `tests/`: `seededReservationPriceCents`, `counterQuoteForRound`, `submitNegotiationOffer`, `negotiationAgreedPriceCents`, `negotiatedSalePriceWithinBand`, `settle_negotiated_sale`, plus tool registration, fallback schemas, ledger posting and observation.
- One fixed-seed (`--seed 1`) CLI probe was attempted three times and blocked by injected `EIO reading .../src/farmbench/cli/commands/verify-run.ts`. No live model provider was invoked; findings rest on source-verified caller chains and the committed baseline, with probe unreproducibility recorded as Info.

## Verdict

**Partially ready.** The mechanical loop is genuinely live — four registered tools, seed-derived reservation, persisted rounds, a hard band guard, caller-price rejection and real cash/reputation settlement — but the "engine-derived agreed price" is in fact the farmer's own accepted offer, the hidden reservation's noise ignores session identity, reputation/caller relationship is not state-derived, and no committed 365-day artifact exercises a negotiated sale.

## Document index

| Stage | Document | One-line status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Counterparty is readable via `get_reputation`; reservation stays hidden; negotiation opportunity is mis-gated. |
| 2. Reservation | [stage-2-reservation.md](stage-2-reservation.md) | Seed/fair-price derived, but noise ignores `sessionId` and relationship is caller-supplied. |
| 3. Concessions | [stage-3-concessions.md](stage-3-concessions.md) | Geometric schedule is live but effectively flat at catalog rates. |
| 4. Offers | [stage-4-offers.md](stage-4-offers.md) | `submitNegotiationOffer` persists rounds/status through the dispatcher. |
| 5. Agreed price | [stage-5-agreed-price.md](stage-5-agreed-price.md) | Settled price is the farmer's last offer, not an engine counter-quote. |
| 6. Hard band | [stage-6-hard-band.md](stage-6-hard-band.md) | `negotiatedSalePriceWithinBand` blocks out-of-band prices before posting. |
| 7. Settlement | [stage-7-settlement.md](stage-7-settlement.md) | `settle_negotiated_sale` posts balanced cash, consumes the lot and records reputation. |
| 8. Settlement and evidence | [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md) | No full-season negotiation artifact; settlement is cash-only and fallback schema is implicit. |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked F-01…F-09 with verified-working mechanics and probe limitation. |

## Cross-cutting facts

- `negotiationAgreedPriceCents` (`src/farmbench/engine/negotiation.ts:377-381`) returns `negotiationAcceptedOffer(session)?.priceCents`; `negotiationAcceptedOffer` (`:363-374`) returns the last `by:'farmer'` offer. Settlement passes it to `sellSpotLot` at `src/farmbench/tools/registry/advanced-systems.ts:520-531`.
- `seededReservationPriceCents` (`:92-120`) and `openingCounterQuoteCents` (`:123-147`) declare `sessionId` but draw `uniform(input.seed,'negotiation',input.openedDay,'reservation'|'opening',0)` at `:110,138`; `rngPhaseCoordinate` (`src/farmbench/core/rng.ts#rngPhaseCoordinate`) is unused.
- `counterQuoteForRound` (`:150-170`) has one production caller, `submitNegotiationOffer` (`:335-344`), and its result is persisted only as a counterparty offer (`:345-359`).
- `negotiatedSalePriceWithinBand` (`:58-69`) enforces `[0.5×mark, 2×mark]`; the guard is called at `advanced-systems.ts:507-518` before any posting.
- All four tools are registered at `src/farmbench/tools/registry/advanced-systems.ts:87,252,355,443` and assembled via `src/farmbench/tools/registry.ts:184`.
- `open_negotiation` derives fair price from engine mark and ignores/reports caller `fairPriceCents` (`advanced-systems.ts:278-317`), but sets `relationshipScore: numberArg(input,'relationshipScore',50)` at `:324`; `getReputationScore`/`counterpartyReputationMultipliers` (`src/farmbench/engine/reputation.ts`) are not consulted. [[lat.md/community-welfare#Counterparty reputation]]
- The `negotiation` opportunity is gated on `state.fields.length > 0` (`src/farmbench/engine/profit-opportunities.ts:455-458`) despite `requires:'a lot or standing crop to price'` (`:278-282`).
- `src/farmbench/tools/input-schema-fallbacks.json` has no `settle_negotiated_sale` entry; reachability survives through `COMMON_TOOL_ARG_KEYS`. [[lat.md/tool-domains#Schema fallbacks]]
- Reference baseline `docs/reference/scripted-year-baseline.json:1-45` and 12 mechanics (`:48-330`) contain no negotiation scenario. [[lat.md/validity-evidence#Baselines]]
