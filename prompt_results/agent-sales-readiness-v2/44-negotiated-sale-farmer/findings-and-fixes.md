# Findings and fixes — negotiated sale farmer

Severity-ranked findings from an original, source-verified audit of the negotiated-sale lens against the current tree. Every section-4 symbol was opened and its callers traced across `src/` and `tests/`, along with dispatcher registration, fallback schemas and settlement. The fixed-seed probe was attempted three times and blocked by EIO, so no runtime figures are claimed. [[lat.md/enterprise-economics#Options and negotiation]]

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | **High** | "Engine-derived agreed price" is the farmer's own accepted offer; the engine counter-quote is never paid. | 3, 5 |
| F-02 | Medium-High | Counterparty reputation does not enter negotiation; `relationshipScore` is caller-supplied. | 1, 2 |
| F-03 | Medium-High | Reservation/opening-quote noise is keyed to `openedDay`, not `sessionId`. | 2 |
| F-04 | Medium | Geometric concession schedule is effectively flat (1%/round, 4 rounds, no final counter). | 3 |
| F-05 | Medium-High | No full-season negotiated-sale evidence in the committed baseline. | 8 |
| F-06 | Low | Negotiation opportunity mis-gated on field presence; band window not published pre-sale. | 1, 6 |
| F-07 | Low | `settle_negotiated_sale` has no explicit fallback-schema entry and no receivables/grade channel. | 6, 7 |
| F-08 | **Info (works)** | Verified live chain: tool exposure, seed-derived reservation, persisted offers, live band guard, real cash/lot/reputation settlement, nightly expiry. | all |
| F-09 | Info | Fixed-seed probe unavailable: three attempts failed with EIO before any run started. | 7, 8 |

---

## F-01 — High — agreed price is the farmer's offer, not an engine quote

- **Evidence:** `negotiationAgreedPriceCents` returns `negotiationAcceptedOffer(session)?.priceCents` (`src/farmbench/engine/negotiation.ts:377-381`), and `negotiationAcceptedOffer` returns the last `by:'farmer'` offer when status is `accepted` (`:363-374`). Settlement passes that value to `sellSpotLot` (`src/farmbench/tools/registry/advanced-systems.ts:520-531`) and returns it as `data.priceCents` (`:556`). `counterQuoteForRound` (`:150-170`) has one caller, `submitNegotiationOffer` (`:335-344`), and its result is persisted only as a counterparty offer (`:345-359`). [[lat.md/enterprise-economics#Options and negotiation]]
- **Effect:** the persona's core expectation — settle only when the agreed price is engine-derived — is unmet. An agent can name any price at/below the hidden reservation and inside the band and capture the surplus; the converging quotes it studies are informational.
- **Fix:** either settle from the engine counter-quote (and have `negotiationAgreedPriceCents` return it) or rename the field to `agreedFarmerOfferCents` and document that "engine-derived" means cleared against the hidden reservation and band; add `agreedPriceSource` to the session projection and settlement result.

## F-02 — Medium-High — reputation does not shape negotiated offers or terms

- **Evidence:** `open_negotiation` sets `relationshipScore: numberArg(input,'relationshipScore',50)` (`src/farmbench/tools/registry/advanced-systems.ts:324`), which scales reservation spread/concession (`src/farmbench/engine/negotiation.ts:104-108,132-136`). The file imports only `recordSaleReputation` from `src/farmbench/engine/reputation.ts` (`:61`) and uses it at settlement (`:532-536`); it never calls `getReputationScore`, `getCounterpartyReputation` or `counterpartyReputationMultipliers`. Those are live in `src/farmbench/engine/market-sale-paths.ts` and `src/farmbench/engine/marketing-contracts.ts`. [[lat.md/community-welfare#Counterparty reputation]]
- **Effect:** a trusted or blacklisted buyer band is readable but inert for negotiation; settlement raises standing, yet the improved score never improves a later negotiated quote.
- **Fix:** derive `relationshipScore` from state reputation in `openNegotiationTool.invoke`, report caller overrides in `ignoredArgs`, and expose reputation multipliers in `get_negotiation_status`.

## F-03 — Medium-High — reservation noise ignores session identity

- **Evidence:** `seededReservationPriceCents` declares `sessionId` (`src/farmbench/engine/negotiation.ts:94`) but draws `uniform(input.seed,'negotiation',input.openedDay,'reservation',0)` (`:110`); `openingCounterQuoteCents` does the same with `'opening'` (`:138`). `rngPhaseCoordinate` (`src/farmbench/core/rng.ts#rngPhaseCoordinate`) is unused. [[lat.md/simulation#Determinism]]
- **Effect:** two sessions opened the same day with the same seed/profile/fair price/relationship share one hidden reservation and opening quote; opening a second session leaks the first, weakening the "hidden, seed-derived" property.
- **Fix:** pass `sessionId` into both phase coordinates via `rngPhaseCoordinate` and add a seeded regression for distinct same-day reservations plus bit-identical replay.

## F-04 — Medium — concession schedule is live but practically flat

- **Evidence:** the geometric formula is correct (`negotiation.ts:163-169`) and called with `round+1` at `:335-344`, persisted at `:345-359`. `neg-buyer-standard` in `src/farmbench/catalog/data/negotiation/profiles.json` sets `per_round_concession_pct:1`, `max_rounds:4`, `reservation_spread_pct:10`; a fourth farmer offer is refused without a counter (`negotiation.ts:325-334`). [[lat.md/catalog-domains#Water, sensors, and contracts]]
- **Effect:** an agent cannot infer the walk-away price from geometric convergence inside the session window; the mechanic exists but cannot drive the persona's strategy.
- **Fix:** recalibrate the buyer profile (e.g. 8–12%/round, 6 rounds), allow a final counter at `maxRounds`, and assert ≥50% gap closure by the last counter.

## F-05 — Medium-High — no full-season negotiation evidence

- **Evidence:** `src/farmbench/runner/scripted.ts:1013-1216` contains no negotiation call; `docs/reference/scripted-year-baseline.json:1-45` plus 12 mechanics (`:48-330`) have no negotiation scenario. [[lat.md/validity-evidence#Baselines]]
- **Effect:** no artifact shows negotiated agreed-price cash, NAV or buyer standing over 365 days; the single-tool evidence lives only in `tests/unit/tools/wave-c-coop.test.ts:56-116`.
- **Fix:** add a `negotiated_sale` lifecycle driver publishing cash/NAV/buyer-score bands and verify it in `scripts/check-reference-year.ts`.

## F-06 — Low — opportunity discoverability and pre-sale band visibility

- **Evidence:** the `negotiation` opportunity (`src/farmbench/engine/profit-opportunities.ts:278-282`) is gated on `state.fields.length > 0` (`:455-458`) despite `requires:'a lot or standing crop to price'`; band multiples are module-private (`src/farmbench/engine/negotiation.ts:53-55`) and only returned in a settlement rejection (`advanced-systems.ts:507-518`). [[lat.md/tool-catalog#Observation and memory]]
- **Effect:** the opportunity can be advertised with nothing to sell, and an accepted in-band-feeling offer can still fail at settlement because the window was never published.
- **Fix:** gate on a positive inventory lot and return band bounds from `open_negotiation`/`get_negotiation_status`.

## F-07 — Low — settlement schema and deferred/grade channels missing

- **Evidence:** `src/farmbench/tools/input-schema-fallbacks.json` has no `settle_negotiated_sale` entry; reachability survives via `COMMON_TOOL_ARG_KEYS` merged by `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor`. Settlement hard-codes `'cash'` (`advanced-systems.ts:530`) and bypasses `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`. [[lat.md/tool-domains#Schema fallbacks]]
- **Effect:** the tool is reachable but fragile to fallback changes, and the persona cannot settle deferred-pay or see a grade premium reach cash.
- **Fix:** add an explicit schema entry and optional `settlementAccount`; use the engine settled-value/grade helper as the mark when grades apply.

## F-08 — Info (works) — verified live chain

- **Evidence:** all four tools are registered once (`src/farmbench/tools/registry/advanced-systems.ts:87,252,355,443`; `src/farmbench/tools/registry.ts:184`); `open_negotiation` derives fair price from the engine mark and reports caller overrides (`:278-317`); the reservation is seed-derived, validated and redacted on reads (`:76-96`, `negotiation.ts:92-120`); `submitNegotiationOffer` persists offers/status (`:256-360`); the band guard fires before posting (`negotiation.ts:58-69`, `advanced-systems.ts:507-518`); caller price is ignored (`:519,557-559`); settlement posts balanced cash, consumes the lot, raises reputation and blocks double settlement (`:520-548`); sessions expire nightly (`negotiation.ts:396-403`). [[lat.md/validity#Publication gates]]
- **Effect:** the mechanical loop is real; the gaps above are semantic/observability issues, not plumbing failures.
- **Fix:** none; preserve these behaviours while fixing F-01–F-07.

## F-09 — Info — probe availability

- **Evidence:** three `./node_modules/.bin/bun run farmbench run --seed 1` attempts failed before running with `error: EIO reading "/workspace/farmer-bench/src/farmbench/cli/commands/verify-run.ts"`; `/workspace/.tools/bun` was absent. No model provider was invoked and no result was fabricated.
- **Effect:** runtime evidence unavailable; findings rest on source-verified caller chains, committed unit regressions and the baseline.
- **Fix:** once F-05 lands, pin a fixed-seed open→offer→accept→settle probe and record raw output; retry on a stable mount. [[lat.md/validity-evidence#Automated evidence assembly]]

## Resolved since v1

- No v1 finding for this scenario is fully resolved in the current tree: v1 F-01–F-07 remain open at the symbols cited above (the agreed-price value still comes from the farmer's offer, reservation still keys on `openedDay`, `relationshipScore` is still caller-supplied, buyer profile still has 1%/round). They are re-derived here from current source rather than copied.
- v1 F-08 (verified working mechanics) was re-verified and is recorded as F-08 above at current lines `advanced-systems.ts:87,252,355,443,507-565`.
- The v2/v3 "caller-seeded negotiated prices" remediation is present only for the **fair price base** (`advanced-systems.ts:278-317`), not for the agreed settlement price, so it does not close F-01.

## Recommended fix order

1. **F-01** — make "engine-derived" accurate (settle on an engine quote or rename/document the field); the lens cannot pass otherwise.
2. **F-02, F-03** — make the hidden reservation state-derived and session-unique so reputation and seed, not caller input, set the terms.
3. **F-04, F-06** — make convergence and the price band observable so an agent can play the rounds.
4. **F-05** — add a fixed-seed negotiated-sale driver and publish its season evidence.
5. **F-07, F-09** — harden settlement schema and channels, then re-run the seeded probe once the mount permits.
