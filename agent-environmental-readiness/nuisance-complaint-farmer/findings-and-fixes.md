# Findings and fixes — nuisance-complaint farmer

Severity-ranked findings from a source-verified audit of the full neighbour-nuisance loop. Every section-4 symbol was opened in source and its callers traced across `src/`, the tool registry, the Night finance lifecycle, the event system and the observation builder. The intended fixed-seed dispatcher/driver probe could not run because this environment injects `EIO reading ...` failures on many `src/**` paths for every available `bun` binary; `bun run farmbench --help` and `catalog check` both fail with `Module not found "src/farmbench/cli.ts"`. No live model provider was used. Profit findings rest on the committed `docs/reference/scripted-year-baseline.json`. Cross-references point to the stage documents in this folder.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | **Critical** | Only 3 of 6 declared complaint kinds are live; noise and trespass events produce no complaint, crop_damage dead-ends at `file_complaint`; `COMMUNITY_COMPLAINT_KINDS` has no caller. | 2, 3, 5 |
| F-02 | **Critical** | Odour/runoff/noise complaints are random catalog events with no causal nuisance state; standing loss is a flat −12 that ignores published magnitude bands. | 3, 4 |
| F-03 | **High** | Standing has essentially no economic consequence: `communityStandingMultiplier` is used only by the `trade_with_neighbour` quote, no NAV bucket, no lease/contract/access effect, and the sign can reward low standing on buys. | 4, 6, 7 |
| F-04 | **High** | Proximity is ignored for odour and agritourism (`neighbours[0]`); `driftComplaintRisk` is dead; distance/sensitivity hidden from `communityReport` and `buildObservation`. | 1, 5 |
| F-05 | **High** | `file_complaint` is directionally inverted (farm complains about neighbour) and duplicates settlement with −10 instead of `recordNeighbourComplaint`'s −12; no remediation/response tool for complaints against the farm. | 3, 6 |
| F-06 | Medium | Complaint events surface as anonymous alerts with no neighbour, kind code or enabling tool; no complaint view in `buildObservation`; magnitude bands are report-only. | 1, 5 |
| F-07 | **Critical** | No fixed seed is profitable and standing cannot move NAV; no complaint counterfactual or driver exists. | 7 |
| F-08 | Info (verified working, no fix required) | Standing mutation/clamping/invariants, Night complaint settlement wiring, spray-drift and disposal complaints, `get_community`/`get_reputation` tools and fallback schemas, 1460-tick clock, dual-basis scoring. | all |

---

## F-01 — Critical — the full taxonomy is declared but half-dead

- **Evidence:** `CommunityComplaintKind` (`src/farmbench/engine/community.ts:13-19`) and `COMMUNITY_COMPLAINT_KINDS` (`:52-59`) list drift/odour/runoff/noise/trespass/crop_damage, but no source imports the constant. `complaintKindForEvent` (`:269-283`) maps only `neighbour_drift_complaint`, `neighbour_odour_complaint`, `neighbour_runoff_complaint`. `neighbour_noise_complaint` exists in `src/farmbench/catalog/data/events/events.json:230-237` (0.03/yr) and `trespass` at `:239-246` (0.04/yr), yet both are skipped by `applyCommunityComplaintEvents` (`:304-305`). `wildlifeCropDamageComplaint` (`src/farmbench/engine/wildlife.ts:322-335`) is called only by `wildlifeAlerts` (`:487-496`), whose message at `:492` says "file a crop_damage complaint with file_complaint" — but `file_complaint` hardcodes `['drift','odour','runoff','noise','trespass']` (`src/farmbench/tools/registry/community.ts:472`) and rejects `crop_damage` with `VALIDATION_ERROR`. [[lat.md/precision-agronomy#Precision agronomy#Vertebrate pests]]
- **Effect:** an agent that installs wildlife controls, buffers a creek or keeps night noise down sees no difference in standing from the noise/trespass/crop_damage branches. The persona's headline question — "is the full taxonomy live?" — is no.
- **Fix:** import `COMMUNITY_COMPLAINT_KINDS` into `src/farmbench/tools/registry/community.ts` and replace the literal at `:472`; add cases to `complaintKindForEvent` for `neighbour_noise_complaint`, `trespass` (or add `neighbour_trespass_complaint` to `events.json`) and `crop_damage`; make `wildlifeAlerts` either call `recordNeighbourComplaint(..., {kind:'crop_damage'})` directly or rely on the now-accepting tool. Add a table-driven test that every `CommunityComplaintKind` is both event-mapped and tool-fileable.

## F-02 — Critical — complaints are random, kind-blind and flat-rated

- **Evidence:** `createEventSystem` (`src/farmbench/engine/events.ts:84-143`) triggers catalog events from `annual_probability * shockFrequencyMultiplier` only (`:96-123`). `applyCommunityComplaintEvents` (`src/farmbench/engine/community.ts:289-335`) checks only event id and tick window (`:304-308`). `recordNeighbourComplaint` (`:196-209`) takes no `kind` or magnitude and always applies −12. `EVENT_MAGNITUDES` bands (`src/farmbench/engine/events-breadth.ts:40-44`) are consumed only by `eventMagnitude`/`summarizeEventBreadth` (`:49-55,139-160`). There is no read of manure/waste, erosion/runoff, night-work or fence state in the complaint path. [[lat.md/environmental-systems#Environmental systems#Waste handling]]
- **Effect:** a clean, quiet, well-fenced farm suffers the same complaint rate as a neglectful one; mitigation actions cannot reduce complaint probability. Magnitude/severity data is decorative.
- **Fix:** generate complaints in `communityComplaintsNight` (`src/farmbench/engine/finance/lifecycle-night.ts:17-22`) from real nightly state — odour from `manure-storage`/waste due flags, runoff from `phosphorusPotassiumRunoffKgHa`/`erosionLossKgHa`, noise from night work orders, trespass from failed fences — and pass `{kind, magnitude}` into a widened `recordNeighbourComplaint`; scale the delta with `eventMagnitude(event.eventId, event.severity)`. Keep a small seeded random floor only if documented.

## F-03 — High — standing is economically inert (or perversely signed)

- **Evidence:** `communityStandingMultiplier` (`src/farmbench/engine/community.ts:72-74`) = `0.95 + standing/1000` (neutral 1.0 at 50). Its only caller is `neighbourPriceCents` (`src/farmbench/tools/registry/community.ts:29-35`), used at `:155-156` and `:194,253` of `trade_with_neighbour`. `RawNavSums` (`src/farmbench/engine/scoring.ts:91-112`) has no community bucket, matching the module header (`community.ts:1-7`). `negotiate_lease` (`:517-630`) uses `getCounterpartyReputation(state,'landlord')`; sale prices use `reputationPriceMultiplier` (`src/farmbench/engine/reputation.ts:61-69`) and `marketSalePaths.counterpartyStanding` (`src/farmbench/tools/registry/markets.ts:632-640`), neither derived from neighbour standing. `neighbourReputationKey` (`community.ts:252-255`) is written by `donate`/`file_complaint` but is outside `COUNTERPARTY` (`reputation.ts:18-28`).
- **Effect:** a −12 drift complaint changes a chosen neighbour-trade price by ~1.2% and nothing else; because the multiplier scales buys too, a low-standing neighbour becomes a cheaper input source. No market price, contract, lease, access or NAV responds, so there is no rational profit incentive to be neighbourly. [[lat.md/community-welfare#Community and welfare#Community standing]]
- **Fix:** add a published `communityTermsMultiplier` from standing and apply it in `market-sale-paths.ts#applyCounterpartyTerms` (`:118-135`) and the input-quote path; invert the buy-side sign; blend standing into `negotiate_lease`'s `discountPct` (`:543-545`). Echo multiplier and neighbour id in result `data`. Add a seed-1 counterfactual asserting lower sale revenue after a complaint.

## F-04 — High — proximity and sensitivity are discarded or hidden

- **Evidence:** `applyCommunityComplaintEvents` targets `neighbours[0]` for odour (`src/farmbench/engine/community.ts:314-316`), which is `neighbour-hansen` (corn farm, not sensitive, 0.8 km) per `src/farmbench/catalog/data/community/neighbours.json:4-15`. `hostAgritourism` also uses `state.neighbours?.[0]?.id` (`src/farmbench/engine/diversified-enterprises.ts:317-322`). `driftComplaintRisk` (`:215-231`) has no production caller. `communityReport` (`:141-167`) omits `distanceKm`, `bearing`, `sensitiveCrop`, `waterBody`; `buildObservation` (`src/farmbench/engine/observe.ts:444-613,885-973`) has no community view or complaint alert. [[lat.md/tools#Agent tools#Observations]]
- **Effect:** complaints land on the first catalog row rather than the exposed neighbour; the agent cannot see who is sensitive or how close they are, so it cannot triage or verify the engine's target.
- **Fix:** replace both `neighbours[0]` selectors with kind-specific proximity selectors built on `nearestSensitiveNeighbour` (`:234-250`) and bearing/distance geometry; call `driftComplaintRisk` in complaint generation; extend `communityReport` and the `Observation.community` view with distance, bearing and sensitivity.

## F-05 — High — inverted and duplicated complaint tool; no remediation

- **Evidence:** `file_complaint` (`src/farmbench/tools/registry/community.ts:455-507`) description at `:462-463` says "complaint against a neighbour"; it docks the neighbour −10 standing, increments their complaint count and adjusts `neighbour:<id>` reputation −10 inline (`:480-504`) instead of calling `recordNeighbourComplaint` (−12, `community.ts:196-209`). No tool consumes `COMMUNITY_COMPLAINT`/`SPRAY_DRIFT_COMPLAINT` notices against the farm.
- **Effect:** the only agent-facing complaint action changes *someone else's* standing, not the farm's; a farm that gets complained about cannot answer, mitigate or restore standing, and the two constants make audits ambiguous.
- **Fix:** make `file_complaint` delegate to `recordNeighbourComplaint` with a kind argument and document its direction; add `respond_to_complaint` that consumes `NOTICE-COMPLAINT-*`, posts a kind-priced mitigation and restores bounded standing; wire `enablingTool` into `noticeEnablingTool` in `src/farmbench/engine/observe.ts`.

## F-06 — Medium — complaint signals are anonymous and magnitude is report-only

- **Evidence:** `buildObservation` maps active events to alerts with only `event.name`/`event.severity` (`src/farmbench/engine/observe.ts:881-892`); `allAlerts` (`:936-973`) has ~30 domain sources but none for community standing, complaint notices or response deadlines. `EVENT_MAGNITUDES` (`events-breadth.ts:15-45`) feeds only objective summaries. `get_community` is the sole standing read and must be called explicitly.
- **Effect:** a text-only agent is told "Neighbour odour complaint" without neighbour, kind code or `requires`, so it cannot act during the same phase; severity bands never influence the consequence.
- **Fix:** add `communityAlerts()` to `buildObservation` with `tool: 'respond_to_complaint'`, neighbour id, kind and standing delta; include magnitude in the standing settlement from F-02; surface a `community` block in `Observation`.

## F-07 — Critical — no profitable fixed seed and no complaint counterfactual

- **Evidence:** `docs/reference/scripted-year-baseline.json`: seeds 1/2/3 profitCents −5,634,594 / −5,100,325 / −4,928,778, all `profitable:false`, one harvested lot. `README.md:3-7` and [[lat.md/validity-evidence#Validity evidence#Baselines]] state fixed costs/yield need external calibration and no profitability floor is enforced; [[lat.md/runner-scripts]] lists no complaint-response driver; `scripts/check-reference-year.ts` verifies the committed numbers but not profitability.
- **Effect:** even a perfect neighbourly season cannot show a winning year, and nothing proves the complaint tree is beatable or consequential.
- **Fix:** add a `nuisance_complaint` lifecycle driver/scenario with a published band and a seeded counterfactual (complaint-heavy vs neighbourly arms) asserting lower standing, lower effective sale price and lower NAV in the heavy arm; enforce a profitability floor once calibration lands. [[lat.md/validity#Validity#Calibration and performance]]

## F-08 — Info — verified working, no fix required

- `recordNeighbourComplaint`/`adjustNeighbourStanding` (`src/farmbench/engine/community.ts:170-209`) mutate bounded state, validated by `assertCommunity` (`src/farmbench/engine/state/invariants-community.ts:8-58`).
- `applyCommunityComplaintEvents` (`:289-335`) is genuinely called at Night via `communityComplaintsNight` (`src/farmbench/engine/finance/lifecycle-night.ts:9,17-22`) and deduplicates notices by event id.
- `applySprayDriftComplaints` (`src/farmbench/engine/crop-interventions.ts:215-292`) settles real drift complaints from completed sprays (`src/farmbench/engine/crop-operations.ts:737`); disposal compounding adds another (`src/farmbench/engine/livestock-husbandry.ts:1095-1099`).
- `get_community`, `get_reputation`, `trade_with_neighbour`, `share_equipment`, `donate`, `file_complaint` are registered in `communityToolEntries` (`src/farmbench/tools/registry/community.ts:65-633`) with working fallback argument keys in `input-schema-fallbacks.json` ([[lat.md/tool-domains#Tool domains#Schema fallbacks]]).
- Four-phase/365-day clock (1460 ticks; `src/farmbench/engine/clock.ts#PHASE_WINDOWS`, `src/farmbench/core/calendar.ts#TICKS_PER_CROP_YEAR`), work-order settlement and dual-basis scoring (`src/farmbench/engine/scoring.ts#scoreFarmRun`) are shared production paths; standard/ruleset separation follows [[lat.md/architecture#Architecture#Rulesets and comparability]].

## Recommended fix order

1. **F-01, F-02** — single-source the taxonomy, map every kind, and make at least odour/runoff/noise/trespass complaints arise from real nuisance state with magnitude-scaled deltas. Without this the persona's actions cannot change the complaint stream.
2. **F-04, F-06** — expose proximity/sensitivity and standing/complaint alerts through `communityReport`/`buildObservation`, and route complaint targets to the genuinely exposed neighbour so the agent can perceive and triage the loop.
3. **F-05** — fix the direction/duplication of `file_complaint` and add a priced `respond_to_complaint` tool so a complaint against the farm has a recovery path.
4. **F-03** — make standing move sale prices, input quotes and lease terms with a documented monotonic multiplier, and remove the buy-side perverse sign.
5. **F-07** — publish a complaint-response driver and counterfactual, rebalance fixed costs/yields, and enforce a profitability floor; re-run seed 1 once the environment's `EIO` failures are removed.
