# FarmBench sales-readiness audits — v2 index

This directory holds **58 independent, original agentic-readiness audits**, one per prompt in [`sales-prompts/`](../sales-prompts/). Each asks whether **one narrow sales, pricing or valuation mechanic** — price paths and forecasts, grade haircuts, contracts, buyers, livestock, equipment, energy and ecosystem credits — reaches **state, settlement, cash/receivables/NAV and an agent's decisions** across a full 365-day season through FarmBench's public tool surface.

Each audit folder contains a `README.md`, one `stage-N-*.md` per loop stage from its prompt, and a severity-ranked `findings-and-fixes.md` with exact file/symbol-level fixes, a "Resolved since v1" section, and a recommended fix order. Folder names follow each prompt's section-6 deliverable exactly (prompts 01–12 omit the numeric prefix; 13–58 include it).

## Method and constraints

- Read every prompt in full, grounded design intent in the non-test `lat.md/` docs and root `README.md`, then traced each stage for **exposed** (tool registered + schema expressible), **reachable** (dispatcher/work-order path) and **functional** (real settlement, not notice-only) mechanics. For every named helper, found its definition and all callers in `src/` and `tests/`; an uncalled helper is a finding.
- The earlier [`agent-sales-readiness/`](../agent-sales-readiness/) folder was used only as a cross-check. Every finding here was re-derived from **current** source; gaps the remediation passes closed are reported as resolved, not as open findings.
- **Analysis only.** No source, test, `lat.md/`, golden or reference artifacts were changed; no live model provider was invoked. Fixed-seed `--seed 1` probes were unreproducible in every batch due to injected `EIO` faults on `src/**`/bun and the flaky 9p mount, so findings are source-verified with `path:line` citations plus committed artifacts (`docs/reference/scripted-year-baseline.json`: seed 1 ≈ −470,673¢, seed 2 ≈ +883,993¢, seed 3 ≈ +1,511,275¢).

## Verdict at a glance

> Compared with v1, most *dead-code* seams have been wired and caller-price rejection is largely fixed. The residual failures cluster on **advisory-only helpers with no price consumer, closed provider schemas that cannot express the needed arguments, observation surfaces that are stale or non-authoritative, and missing committed scenario artifacts**. **0 fully ready · 54 partially ready · 4 not ready.**

### Price formation and fluctuation

| # | Audit | Verdict | Core gap |
|---|---|---|---|
| 01 | [seasonal-price-path-farmer](seasonal-price-path-farmer/) | Partially ready | Pre-harvest/day-150 pulses precede harvest by ~100+ days; realized spot pays `max(lot book, quote)`, so timing cannot reliably move cash. |
| 02 | [report-day-announcement-farmer](report-day-announcement-farmer/) | Partially ready | Step lands only in `pricesCents` and is erased at next close; day-210 livestock quote has no sale consumer. |
| 03 | [cash-bid-weight-advice-farmer](cash-bid-weight-advice-farmer/) | **Not ready** | Both signals are advisory-only with no sale consumer; the one executable bridge (limit order) is documented as a no-op. |
| 04 | [price-spike-event-farmer](price-spike-event-farmer/) | Partially ready | 1-tick spike bump lingers without an event-level sale cue or counterfactual; blanket all-crop multiplier. |
| 05 | [supply-shock-pricing-farmer](supply-shock-pricing-farmer/) | **Not ready** | Shocks gated to `realism_v1` (absent in scored `standard`); catalog is input-only with `salePriceEffect: 'none'`. |
| 06 | [macro-coupling-farmer](macro-coupling-farmer/) | Partially ready | Energy leg of `MACRO_COUPLING_BETAS` remains zero at all three live call sites. |
| 07 | [price-forecast-farmer](price-forecast-farmer/) | Partially ready | No sale path reads a forecast; price intervals are accepted but never validly scored. |
| 08 | [advice-rumour-price-signal-farmer](advice-rumour-price-signal-farmer/) | **Not ready** | Advice/rumour signals never reach a sale, reservation price or terms. |
| 09 | [futures-margin-liquidation-farmer](futures-margin-liquidation-farmer/) | Partially ready | Margin-call warning math (deferred mark/entry notional) diverges from the spot-based liquidation rule. |
| 10 | [futures-curve-farmer](futures-curve-farmer/) | Partially ready | Term structure is live in pricing but not observable pre-trade or rollable. |
| 11 | [options-pricing-farmer](options-pricing-farmer/) | Partially ready | No tool exposes the option contract catalog (ids/strikes/expiry); expiry metadata inert and caller `exercise`/`positionId` still accepted. |
| 12 | [limit-order-price-provenance-farmer](limit-order-price-provenance-farmer/) | Partially ready | Base-price provenance stored in state but exposed by no tool; registers do not back quoted prices; stop fills parked. |

### Quality to sale value

| # | Audit | Verdict | Core gap |
|---|---|---|---|
| 13 | [13-grain-grade-haircut-farmer](13-grain-grade-haircut-farmer/) | Partially ready | Haircut live and observable, but the twin ticket and competing helper are advisory-only and no seed is grade-profitable. |
| 14 | [14-moisture-shrink-drying-farmer](14-moisture-shrink-drying-farmer/) | Partially ready | `moistureDiscountCents`/`drydownMoisture` advisory-only while cash uses a different buyer per-point formula. |
| 15 | [15-mycotoxin-phi-downgrade-farmer](15-mycotoxin-phi-downgrade-farmer/) | Partially ready | `premiumSignalled` can bypass the `sample` haircut; no pre-sale residue test or avoidance counterfactual. |
| 16 | [16-test-weight-protein-farmer](16-test-weight-protein-farmer/) | Partially ready | Test weight remains a synthetic `cumulativeQuality` proxy and `harvestGrade` ignores protein. |
| 17 | [17-stored-quality-aging-farmer](17-stored-quality-aging-farmer/) | Partially ready | Nightly `advanceStoredCropQuality` skips ordinary grain — no grain lot gets a `storageQuality` record. |
| 18 | [18-milk-components-scc-farmer](18-milk-components-scc-farmer/) | Partially ready | `milkGrade` is label-only; the SCC rejection tier is pre-empted by the 400k dump gate. |
| 19 | [19-egg-shell-quality-farmer](19-egg-shell-quality-farmer/) | Partially ready | `eggPremiumMultiplier` and `RANGE_EGG_PREMIUM_PCT` have no live price consumer. |
| 20 | [20-honey-grade-buyer-bands-farmer](20-honey-grade-buyer-bands-farmer/) | Partially ready | Capacity rejects whole lots instead of partial fill; honey grade multiplier applied twice. |
| 21 | [21-wool-fish-carcass-grading-farmer](21-wool-fish-carcass-grading-farmer/) | Partially ready | Wool/carcass grades hardcoded `'A'` and dressing yields fixed, so the grade/yield price gap cannot exist. |
| 22 | [22-stone-bruise-rock-ingestion-farmer](22-stone-bruise-rock-ingestion-farmer/) | Partially ready | Rock trap has no public writer and `applyHarvestDowntime` writes `readyTick` no capacity gate reads; dockage squared and market-floor-masked. |
| 23 | [23-certification-premium-farmer](23-certification-premium-farmer/) | Partially ready | Failed audit means a 365-day suspension plus `ALREADY_ENROLLED`, and the nightly audit hook is dead. |
| 24 | [24-welfare-premium-farmer](24-welfare-premium-farmer/) | Partially ready | `processorTransportSettlement` (floor-enforcing) has no caller; published welfare aggregators are dead. |
| 25 | [25-identity-preserved-settlement-farmer](25-identity-preserved-settlement-farmer/) | Partially ready | Provider schemas cannot express `programmeId`/`distanceM`/`document`; the refuge gate still waives on missing evidence. |
| 26 | [26-traceability-chain-audit-farmer](26-traceability-chain-audit-farmer/) | Partially ready | Chain-audit records are durable and feed a stewardship signal, but no sale, residue, price or NAV path reads them. |
| 27 | [27-buyer-reputation-farmer](27-buyer-reputation-farmer/) | Partially ready | Blacklist/band gate only new forward contracts; `sell_spot`, `sell_direct` and livestock sales ignore them. |
| 28 | [28-nav-forced-liquidation-farmer](28-nav-forced-liquidation-farmer/) | Partially ready | `terminalSettlementPayout` has no production caller, so haircuts never post liquidation cash; growing value is haircut twice. |

### Channels, buyers and contracts

| # | Audit | Verdict | Core gap |
|---|---|---|---|
| 29 | [29-spot-sale-anti-mint-farmer](29-spot-sale-anti-mint-farmer/) | Partially ready | No-mint is a tool-layer convention, not an engine invariant (`sellSpotLot` trusts its price); pre-sale quote differs from payable price. |
| 30 | [30-elevator-settlement-ticket-farmer](30-elevator-settlement-ticket-farmer/) | Partially ready | Inspection is opt-in (`inspect:true`), `elevatorSettlementCents` still has no caller, and the no-lot branch returns `OK` with no mutation. |
| 31 | [31-haul-booking-queue-farmer](31-haul-booking-queue-farmer/) | Partially ready | No committed 365-day artifact exercises booking→haul→settle, and observation shows no slots/queue/freight. |
| 32 | [32-delivery-enforcement-farmer](32-delivery-enforcement-farmer/) | Partially ready | `sell_spot`'s local `hasDeliveryOptIn` opt-out settles direct despite engine defaulting `standard` to enforced; caller `enforceDelivery:false` defeats the gate. |
| 33 | [33-elevator-buyer-ranking-farmer](33-elevator-buyer-ranking-farmer/) | Partially ready | No engine basis/premium data reaches ranking (`engineBuyerTermsOverrides` has no writer), so every buyer ties and shortest freight wins. |
| 34 | [34-forward-hta-min-price-farmer](34-forward-hta-min-price-farmer/) | Partially ready | All four variants settle real cash with clamped terms, but no committed contract driver/artifact and no fee-band/settlement-receipt observation. |
| 35 | [35-contract-default-appeal-farmer](35-contract-default-appeal-farmer/) | Partially ready | The `evidence` argument the appeal gate reads is absent from the generated tool schema (only `notes`/`reason` aliases work). |
| 36 | [36-roll-cancel-force-majeure-farmer](36-roll-cancel-force-majeure-farmer/) | Partially ready | Relief evidence is caller-supplied tick arithmetic (forgeable); granted relief posts no cash. |
| 37 | [37-coop-patronage-farmer](37-coop-patronage-farmer/) | Partially ready | `get_coop_equity` honours caller haircut/face value; no co-op delivery or standing path. |
| 38 | [38-direct-channel-farmer](38-direct-channel-farmer/) | Partially ready | `directStandingDelta(true,true)` hardcoded — standing is a sale counter, and channel terms are unreadable. |
| 39 | [39-specialty-contract-farmer](39-specialty-contract-farmer/) | Partially ready | Gates/premium now live, but schemas cannot express `programmeId` and the committed "specialty" scenario is `sell_spot`. |
| 40 | [40-malting-barley-settlement-farmer](40-malting-barley-settlement-farmer/) | Partially ready | Spec price real on specialty/elevator only; `sell_spot` pays no premium and no seeded in/out-of-spec artifact exists. |
| 41 | [41-value-added-goods-farmer](41-value-added-goods-farmer/) | Partially ready | Price→cash, expiry rejection and provenance/food-safety gates live; prices remain uncalibrated constants with no season evidence. |
| 42 | [42-processing-custom-slaughter-farmer](42-processing-custom-slaughter-farmer/) | Partially ready | Acceptance wired with catalog weight bands and receivable settles nightly; slot usage keyed to booking day, not pickup day; phantom reschedule tool persists. |
| 43 | [43-live-animal-auction-farmer](43-live-animal-auction-farmer/) | **Not ready** | Below-reserve is unreachable (0.85×base reserve vs ≥0.92×base bids, caller reserve ignored) and `AUCTION_UNSOLD` records no loss. |
| 44 | [44-negotiated-sale-farmer](44-negotiated-sale-farmer/) | Partially ready | Full tool chain, band guard and settlement are real; the "engine-derived agreed price" is the farmer's own offer and reservation noise ignores `sessionId`. |

### Animals, equipment, energy and other assets

| # | Audit | Verdict | Core gap |
|---|---|---|---|
| 45 | [45-cull-cow-sale-farmer](45-cull-cow-sale-farmer/) | Partially ready | Curve/gates/transport payout/book-value removal are live; two cull outlets price/gate/score the same animal differently and the observation quote is not engine-sourced. |
| 46 | [46-calf-piglet-product-farmer](46-calf-piglet-product-farmer/) | Partially ready | No `piglet` catalog row/species mapping; young-stock lots are hardcoded `grade: 'A'`. |
| 47 | [47-deadstock-versus-cull-farmer](47-deadstock-versus-cull-farmer/) | Partially ready | Published 24–72 h severity-scaled deadline is observation-only; live `disposalClock` always uses the 48 h midpoint. |
| 48 | [48-used-equipment-sale-farmer](48-used-equipment-sale-farmer/) | Partially ready | Resale is structurally loss-making (0.25 haircut + hours/age + commission/transport) while NAV marks above realizable proceeds. |
| 49 | [49-machinery-auction-farmer](49-machinery-auction-farmer/) | Partially ready | Observed hammer estimate uses a different RNG seed and book basis than settlement, so reserve guidance is not authoritative. |
| 50 | [50-machine-age-condition-farmer](50-machine-age-condition-farmer/) | Partially ready | No engine-level valuation-validity seam; provisional age/condition constants are ungated and NAV diverges from the sale quote. |
| 51 | [51-structure-land-sale-farmer](51-structure-land-sale-farmer/) | Partially ready | No committed scenario calls `sell_structure`, and opportunity/status surfaces point agents to `sell_land`/`repair_structure`. |
| 52 | [52-land-auction-farmer](52-land-auction-farmer/) | Partially ready | Sale lots clear at a flat catalog reserve (engine soil/cycle quote advisory only) and no runtime scenario exercises any auction tool. |
| 53 | [53-solar-wind-electricity-farmer](53-solar-wind-electricity-farmer/) | Partially ready | `energyWeatherSeedForState` reads `runConfig.weatherSeed`, which no runner writes, so metered revenue is seed-independent; no energy driver. |
| 54 | [54-net-metering-farmer](54-net-metering-farmer/) | Partially ready | Export meter fills only from energy-site settlement (no standalone surplus path), electricity remains buy-only/unorderable, and no export scenario exists. |
| 55 | [55-biogas-revenue-farmer](55-biogas-revenue-farmer/) | Partially ready | Biogas cash is flat and herd-independent, the power gate is vacuous by default, and build/digestate/disposal paths lack runtime coverage. |
| 56 | [56-ecosystem-credit-sale-farmer](56-ecosystem-credit-sale-farmer/) | Partially ready | The only in-season enrollment tool is missing `programId`/`practice` from its closed schema, so the auto-settle path is unreachable via advertised tools. |
| 57 | [57-custom-hire-farmer](57-custom-hire-farmer/) | Partially ready | `record_ancillary_income` still accepts caller-supplied rate/units when no offer is posted. |
| 58 | [58-forage-seed-byproduct-farmer](58-forage-seed-byproduct-farmer/) | Partially ready | Seed and byproducts have no revenue path while the opportunity advertises selling them. |

## Cross-cutting themes

1. **Wired but non-consequential helpers.** The v1 dead-code gaps are mostly closed, but many helpers now settle nothing: cash-bid/weight advice, advice/rumour signals, `moistureDiscountCents`, `eggPremiumMultiplier`, `elevatorSettlementCents`, `terminalSettlementPayout`, `processorTransportSettlement`, welfare aggregators, and hardcoded `directStandingDelta`.
2. **Schema expressibility is a recurring gate.** Closed provider/fallback schemas omit arguments the handlers actually read (`programmeId`, `programId`, `practice`, `distanceM`, `document`, `evidence`, `inspect`, `enforceDelivery`), while `sell_spot` still advertises `priceCents` that handlers reject.
3. **Observation and opportunities lag settlement.** Quotes are frequently non-authoritative — different RNG seed or book basis (machinery auction), unpublished `weatherSeed` (solar), proxy cull quote, `sell_spot` price hint — and surfaces point to the wrong tool (`repair_structure`, phantom reschedule) or omit slots/queues, contract terms and default markers.
4. **Standing and NAV apply unevenly.** Buyer blacklist/band gates cover only forward contracts or honey; spot/direct/livestock paths ignore them. NAV diverges from realizable proceeds for equipment, structures, land auctions and biogas, and some value is haircut twice.
5. **Caller trust persists in a few seams.** Force-majeure evidence is caller tick arithmetic, co-op equity honours caller haircut/face value, ancillary income accepts caller rate/units, and negotiated "agreed price" is the farmer's own offer.
6. **No committed proof artifacts.** Most lenses have no seed-1 365-day mechanic scenario, and the profit prose in `README.md:3` / `lat.md/validity-evidence.md:11` disagrees with `docs/reference/scripted-year-baseline.json` (seed 1 unprofitable). No lens-specific counterfactual demonstrates the edge.
7. **Runtime limitation.** Injected `EIO` faults blocked every fixed-seed probe; findings are source-verified with exact `path:line` citations and committed artifacts. No live model provider was used, and no code or `lat.md/` files were modified.

## Recommended global fix order

1. Remove the schema/observation gaps in theme 2–3 so an agent can perceive and actually invoke each seam (per-scenario fixes give exact file/symbol changes).
2. Give the advisory helpers in theme 1 a real settlement consumer or retire them from the docs/tool descriptions.
3. Close caller-trust holes in theme 5 with engine/state-derived values and make standing gates cover every sale path.
4. Align NAV with realizable sale value (theme 4) and add one committed seed-1 counterfactual artifact per lens with an all-seed profitability floor.
5. Re-run the seeded dispatcher probes and `lat check` once `EIO` faults clear to confirm each wired seam end-to-end.
