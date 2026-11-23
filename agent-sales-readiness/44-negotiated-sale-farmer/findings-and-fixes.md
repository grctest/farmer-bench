# Findings and fixes — negotiated sale farmer

Severity-ranked findings from a source-verified audit of the negotiated-sale lens. Every section-4 symbol was opened in source and its callers traced across `src/` and `tests/`, along with dispatcher registration, work-order/session persistence, settlement into cash, lot and buyer standing, and the fixed-seed reference artifact. No live model provider was used and no source, test or `lat.md/` file was modified. Cross-references point to the stage documents in this folder.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | **High** | "Engine-derived agreed price" is the farmer's own accepted offer; the engine counter-quote is never paid. | 3, 5 |
| F-02 | Medium-High | Counterparty reputation never enters negotiation; `relationshipScore` is caller-supplied. | 1, 2, 7 |
| F-03 | Medium-High | Reservation/opening-quote noise keyed to `openedDay`, not `sessionId`; `sessionId` unused. | 2 |
| F-04 | Medium | Geometric concession schedule is effectively flat (1%/round, 4 rounds, no final counter). | 3, 4 |
| F-05 | Medium | No fixed-seed 365-day driver exercises a negotiated sale; docs contradict the committed baseline. | 8 |
| F-06 | Low | Negotiation opportunity is mis-gated on field presence and weakly ranked; band window not published pre-sale. | 1, 6 |
| F-07 | Low | `settle_negotiated_sale` has no explicit fallback-schema entry and no receivables/grade channel. | 6, 7 |
| F-08 | Info (works) | Verified live chain: tool exposure, seed-derived reservation, persisted offers, live band guard, real cash/lot/reputation settlement, night expiry. | all |
| F-09 | Info (probe) | Single `--seed 1` probe ran (`noop_loop`, 1460 steps) but does not exercise negotiation; brief's EIO not reproduced. | 8 |

---

## F-01 — High — agreed price is the farmer's offer, not an engine quote

- **Evidence:** `negotiationAgreedPriceCents` returns `negotiationAcceptedOffer(session)?.priceCents` (`src/farmbench/engine/negotiation.ts:362-381`), and `negotiationAcceptedOffer` returns the last `by: 'farmer'` offer when status is `accepted` (`:311-324`). Settlement passes that exact value to `sellSpotLot` (`advanced-systems.ts:477,529-540`) and returns it as `data.priceCents` (`:565`). The engine's geometric `counterQuoteForRound` has exactly one caller, `submitNegotiationOffer` (`negotiation.ts:335-344`), and its result is persisted only as a counter-offer (`:345-359`) — never as a settlement price. [[lat.md/enterprise-economics#Options and negotiation]]
- **Effect:** the persona's core expectation — "settle only when the agreed price is engine-derived" — is unmet. An agent can name any price at or below the hidden reservation and up to the 2× band ceiling and have it treated as the engine-agreed price, capturing the surplus; the converging counter-quotes it studies are informational only. [[lat.md/validity-evidence#Capabilities and disclosure]]
- **Fix:** decide and document the semantics. Either set the accepted session's agreed value from the engine counter-quote in `submitNegotiationOffer` (`negotiation.ts:311-324`) and have `negotiationAgreedPriceCents` return it, or rename the exposed field to `agreedFarmerOfferCents` and state in `lat.md/enterprise-economics.md` and the tool description (`advanced-systems.ts:456-457`) that "engine-derived" means cleared against the hidden reservation and band. Add `agreedPriceSource` to `publicNegotiationSessions` (`:76-96`) and the settlement result (`:558-572`).

## F-02 — Medium-High — reputation does not shape negotiated offers or terms

- **Evidence:** `open_negotiation` sets `relationshipScore: numberArg(input, 'relationshipScore', 50)` (`advanced-systems.ts:333`), and that value scales the reservation spread and opening concession (`negotiation.ts:104-108,132-136`). `advanced-systems.ts` imports only `recordSaleReputation` from `reputation.ts` (`:49`) and calls it at settlement (`:541-545`); it never calls `getReputationScore`, `getCounterpartyReputation` or `counterpartyReputationMultipliers` (`reputation.ts:84-113`). Those multipliers are live only in `marketing-contracts.ts:687`, `market-sale-paths.ts:130` and `market-system.ts:830`. `get_reputation` does publish the graph (`tools/registry/community.ts:80-115`). [[lat.md/community-welfare#Counterparty reputation]]
- **Effect:** a `trusted` or `blacklisted` buyer band is readable but inert for negotiation; settlement raises buyer standing, yet the improved score never improves a later negotiated quote. The documented "reputation adjusts prices and terms per counterparty" holds for forward/graded channels but not for this tech tree.
- **Fix:** in `openNegotiationTool.invoke` (`advanced-systems.ts:267-356`), derive `relationshipScore` from `getReputationScore(state, counterpartyId)` for known counterparties and report caller overrides in `ignoredArgs` (mirroring `:314-317`); add `counterparty` price/terms multipliers from `counterpartyReputationMultipliers` to `publicNegotiationSessions` (`:76-96`).

## F-03 — Medium-High — reservation noise ignores session identity

- **Evidence:** `seededReservationPriceCents` declares `sessionId` in its input (`negotiation.ts:92-100`) but draws `uniform(input.seed, 'negotiation', input.openedDay, 'reservation', 0)` (`:109-113`); `openingCounterQuoteCents` does the same with phase `'opening'` (`:137-140`). The purpose-built `rngPhaseCoordinate` (`src/farmbench/core/rng.ts:108-121`) is not used. [[lat.md/simulation#Determinism]]
- **Effect:** every session opened on the same day with the same seed, profile, fair price and relationship score shares one hidden reservation and one opening quote. An agent that opens two sessions learns the first reservation from the second, weakening the "hidden, seed-derived" property.
- **Fix:** pass the session id into the phase coordinate at `negotiation.ts:109-113` and `:137-140` via `rngPhaseCoordinate(...)`, and add a seeded regression asserting distinct same-day reservations plus bit-identical replay for a fixed seed+session.

## F-04 — Medium — concession schedule is live but practically flat

- **Evidence:** the geometric formula is correct (`negotiation.ts:163-169`) and called with `round + 1` at `:335-344`, persisted at `:345-359`. The buyer profile sets `per_round_concession_pct: 1`, `max_rounds: 4`, `reservation_spread_pct: 10` (`src/farmbench/catalog/data/negotiation/profiles.json:20-33`), and a fourth farmer offer is refused without a counter (`negotiation.ts:325-334`). Progress is therefore ~1%, ~1.99%, ~2.97% of the opening-to-reservation gap across the three available counter-quotes.
- **Effect:** an agent cannot infer the walk-away price from geometric convergence inside the session window; the mechanic exists but cannot drive the persona's strategy. [[lat.md/catalog-domains#Water, sensors, and contracts]]
- **Fix:** recalibrate `neg-buyer-standard` (e.g. 8–12% per round, 6 rounds) in `profiles.json:20-33`, allow a final counter at `maxRounds`, and add a seeded regression asserting ≥50% gap closure by the last counter.

## F-05 — Medium — no full-season negotiated-sale evidence; stale baseline docs

- **Evidence:** `src/farmbench/runner/scripted.ts` contains no negotiation call; `docs/reference/scripted-year-baseline.json:1-45` records `scripted_farm_year` with seeds 1/2/3 all `profitable: true` (`profitCents` 240167 / 1400425 / 1761889). `lat.md/validity-evidence.md:11` still claims the script is profitable on one of three seeds and "unprofitable on all three"; `lat.md/agent-readiness.md:27` say all seeds lose ~$50k. [[lat.md/validity-evidence#Baselines]] [[lat.md/agent-readiness]]
- **Effect:** no artifact shows negotiated agreed-price cash, NAV or buyer standing over 365 days, and an agent reading the docs gets the wrong economics. Single-tool evidence exists only in `tests/unit/tools/wave-c-coop.test.ts:56-116`.
- **Fix:** add a `negotiated_sale` lifecycle driver that plants/harvests a graded lot, opens, offers, accepts and settles, publishing cash/NAV/buyer-score bands; reconcile the stale lat.md statements with the committed artifact; add a seed-1 counterfactual for in-band settlement and out-of-band rejection.

## F-06 — Low — opportunity discoverability and pre-sale band visibility

- **Evidence:** the `negotiation` opportunity (`src/farmbench/engine/profit-opportunities.ts:278-282`) is gated only on `state.fields.length > 0` (`:400-401`) despite `requires: 'a lot or standing crop to price'`, and has relevance 5 unless a co-op seam is active (`:503-505`); `buildObservation` slices to eight opportunities (`observe.ts:44,1877,1972-1979`). Band multiples are module-private (`negotiation.ts:53-55`) and only returned in a settlement rejection (`advanced-systems.ts:516-527`). [[lat.md/tool-catalog#Observation and memory]]
- **Effect:** the opportunity can be advertised with nothing to sell or crowd out of observations, and an accepted in-band-feeling offer can still fail at settlement because the window was never published.
- **Fix:** gate the opportunity on a positive inventory lot, raise its relevance when a lot exists, and return `minSettlementPriceCents`/`maxSettlementPriceCents` from `open_negotiation` (`advanced-systems.ts:337-356`) plus the exported band multiples in `get_negotiation_status`.

## F-07 — Low — settlement schema entry and deferred/grade channels missing

- **Evidence:** `input-schema-fallbacks.json`'s `tools` map has entries for `open_negotiation`, `make_negotiation_offer` and `get_negotiation_status` but none for `settle_negotiated_sale`; reachability survives only through `COMMON_TOOL_ARG_KEYS` (`sessionId` at `input-schema-fallbacks.ts:366`, `priceCents` at `:329`, `quantity` at `:320`, `lotId` at `:261`) merged by `fallbackArgKeysFor` (`:376-382`). Settlement hard-codes `'cash'` (`advanced-systems.ts:539`) although `sellSpotLot` supports `'receivables'` (`markets.ts:386,445`), and it bypasses `qualityAdjustedPriceCents` (`market-sale-paths.ts#qualityAdjustedPriceCents`). [[lat.md/tool-domains#Schema fallbacks]]
- **Effect:** the tool is reachable today but fragile to fallback changes, and the persona cannot settle a deferred-pay negotiated sale or see a grade premium flow to cash.
- **Fix:** add an explicit `settle_negotiated_sale` entry with `sessionId`/`lotId`/`quantity`/`priceCents` to the fallback schema; expose an optional `settlementAccount` argument and pass it to `sellSpotLot`; use `qualityAdjustedPriceCents` as the engine mark when grades apply.

## F-08 — Info (verified working, no fix required)

- All four negotiation tools are registered once (`advanced-systems.ts:98-122,258-359,449-575,1729-1733`) and reach the global registry (`src/farmbench/tools/registry.ts:18,180-182`).
- `open_negotiation` derives the fair price from the engine mark and ignores/reports caller overrides (`advanced-systems.ts:287-317,64-65`; `tests/unit/tools/wave-b-coop-hedging-fixes.test.ts:47-65`).
- `seededReservationPriceCents` is seed-derived, validated and persisted (`negotiation.ts:92-120,199-222`); the reservation is redacted on reads (`advanced-systems.ts:76-96`).
- `submitNegotiationOffer` is a live round that persists offers/status through the dispatcher (`negotiation.ts:256-360`; `advanced-systems.ts:406-443`), with real `ACCEPTED`/`COUNTERED`/`REFUSED`/`EXPIRED` outcomes.
- The hard band is enforced at settlement before any posting (`negotiation.ts:52-69`; `advanced-systems.ts:516-527`), and caller `priceCents` is ignored (`advanced-systems.ts:528,566-568`; `tests/unit/tools/wave-c-coop.test.ts:91-103`; `tests/unit/tools/wave-b-coop-hedging-fixes.test.ts:76-108`).
- Settlement is real: `sellSpotLot` posts balanced cash and `crop_sales`, consumes the lot and refreshes cash (`markets.ts:409-501`), `recordSaleReputation` raises buyer standing (`reputation.ts:154-161`), and a `note: 'settled'` marker blocks double settlement (`advanced-systems.ts:485-491,546-557`; `tests/unit/tools/wave-c-coop.test.ts:105-116`). [[lat.md/validity#Publication gates]]

## F-09 — Info — runtime probe ran but did not cover negotiation

- **Evidence:** one fixed-seed probe was attempted. `bun` is absent from `PATH` (exit 127); `./node_modules/.bin/bun run farmbench run --seed 1` completed with `{"seed":"1","steps":1460,"navCents":19359296,"finalHash":"8a648f99018c343e6ab8d724fc7160ac3ce2d0e468c09694dd3a4baca67fa4a2"}` using the `noop_loop` driver. The `EIO reading .../src/farmbench/core/rng.ts` intermittency described in the brief did not reproduce on this single attempt; the filesystem is still described as flaky and no negotiation tool was invoked by that driver. [[lat.md/simulation#Phase clock]]
- **Effect:** dispatcher and phase-clock plumbing are runtime-confirmed, but the negotiated-sale chain's runtime reachability remains unverified; all negotiation conclusions here rest on source-verified callers plus committed unit regressions and artifacts. No probe result has been fabricated.
- **Fix:** once a negotiation lifecycle driver exists (F-05), rerun a single fixed-seed `createRun` → `createSession` → `invokeTool` probe that opens, offers, accepts and settles a graded lot, and record its raw output.

## Recommended fix order

1. **F-01** — settle on a truly engine-derived agreed price (or rename the field and document its provenance); the lens cannot pass until "engine-derived" is accurate.
2. **F-02, F-03** — make the hidden reservation state-derived and session-unique so counterparty profile and seed, not caller input, set the terms.
3. **F-04, F-06** — make convergence observable and the opportunity/band discoverable so an agent can actually play the rounds.
4. **F-05** — add a fixed-seed negotiated-sale driver and reconcile the stale baseline docs; this supplies the missing season-level evidence.
5. **F-07** — harden the settlement schema and add receivables/grade support, then **F-09** rerun the fixed-seed probe to confirm the whole loop at runtime.
