# V6 remediation

Implemented v6 evidence and catalog authority: fish price reads from the catalog, and nine fixed-seed persona lanes extend the lens harness without touching the published reference artifact.

This snapshot records the implemented v6 remediation, including settlement trust boundaries, Night wiring, observation and the remaining product-decision disclosures.

## Evidence and counterfactual lanes

Fourteen persona-mechanic lanes share the declarative lens harness and run careful-versus-control on a published profitable seed.

[[src/farmbench/runner/lifecycle-drivers-environmental.ts#V6_PERSONA_LENSES]] declares the nine specs using the same [[src/farmbench/runner/lifecycle-drivers-environmental.ts#LensCounterfactualSpec]] shape as the 113 published audit lenses: two arm labels, a priced seam, a metric, an opening-state transform and optional settlement steps. [[src/farmbench/runner/scenario-library.ts#runV6PersonaCounterfactuals]] replays every lane on [[src/farmbench/runner/scenario-library.ts#V6_PERSONA_COUNTERFACTUAL_SEED]] through the existing paired lifecycle drivers, and [[src/farmbench/runner/scenario-library.ts#publishLensCounterfactual]] carries a `proxy` flag when a lane prices a proxy. The v6 specs are a separate registry: [[src/farmbench/runner/lifecycle-drivers-environmental.ts#COUNTERFACTUAL_LENS_IDS]] and the committed reference artifact stay at 113 entries, so reference-year comparability is preserved without hand-editing artifacts.

### Advisory-only proxies

Advisory mechanics are priced through the nearest existing NAV seam and labeled rather than granted a private credit.

Weaned head, feed-safety hold, spray-ticket strict mode, audit readiness, rotation diversity, filing accuracy and chore discipline do not change published NAV on their own. Their lanes transform the nearest live priced seam — herd value, feed-lot grade, traceability credit, crop yield and machine resale — and set `proxy: true`. Land-enterprise enrollment is not a proxy: the published annual payment is booked to cash by the live enroll tool, so its lane exercises that tool with a zero-acre control arm. Fuel tiering is a proxy over the published bulk-discount rate rather than an invented profitability floor. The final cross-wave pass adds priced proxies for the paid weather service (annual `weather_premium` fee versus free forecast), veterinarian care (herd health and resale value), and weed, carryover and resistance care-versus-control (seedbank/carryover/spray passes versus priced yield); all five new lanes are marked `proxy: true` and produce a positive fixed-seed delta without claiming a state credit the engine never books.

## Fish price catalog authority

The fish price now has one catalog-backed authority, so the engine fallback is never used in a normal run.

[[src/farmbench/catalog/provisional.ts#PROVISIONAL_REGISTER]] carries the `fish-cents-per-lb` row at the published provisional value, and [[src/farmbench/engine/animal-enterprises.ts#fishProvisionalPrice]] resolves that row instead of the fallback constant. The same constant is a source row and a member of [[src/farmbench/catalog/source-register.ts#REQUIRED_SOURCE_CONSTANT_IDS]], with a matching band in [[src/farmbench/validity/calibration.ts#CALIBRATION_BANDS]] and an observation in `scripts/calibration-report.ts`; provenance coverage, uniqueness and calibration coverage therefore see the price as one tracked authority.

## Settlement trust boundaries

V6 settlement derives prices, quantities, identities and prerequisites from persisted state rather than caller arguments.

[[src/farmbench/engine/buyer-standing.ts#getBuyerStanding]] is the single counterparty-standing accessor consumed by spot, direct, elevator, forward, auction, custom-hire, co-op and finished-good outlets. [[src/farmbench/engine/livestock-value.ts#removeHeadAndValue]] is the single proportional head/value write-down used by processor delivery, scheduled pickup, live cull, auction and mortality, with processed-lot provenance preventing a second removal. [[src/farmbench/engine/food-safety.ts#residueTestOutcome]] derives residue results from lot, seed and product, and [[src/farmbench/engine/care.ts#creditCareReserves]] requires an inventory lot before crediting feed reserves.

## Night and work-order wiring

Dormant v6 helpers now have single canonical callers in the Night composer and scheduler.

[[src/farmbench/engine/labor-system.ts#runNightDomainPasses]] calls [[src/farmbench/engine/species-husbandry.ts#advanceSpeciesChoresNight]] and the contractor settlement helper [[src/farmbench/engine/coop-system.ts#settleDueContractorBookings]]. [[src/farmbench/engine/scheduler/index.ts#runScheduler]] uses one machine-capability gate for auto-dispatch and activation, binds work-order completion to `recordCompletedWorkOrder`, and settles failures without an illegal `complete -> failed` transition.

## Schema, observation and NAV

The provider surface and observations now expose the gates that settlement enforces.

[[src/farmbench/engine/enabling-tool-integrity.ts#validateRegisteredToolReference]] checks notice, deadline, opportunity and alert tool references against provider-visible registry names. [[src/farmbench/tools/input-schema-fallbacks.ts]] carries the v6 handler keys and typed `rates` array. [[src/farmbench/engine/observe.ts#v6ObservationViews]] and [[src/farmbench/engine/observe.ts#buildObservation]] project label, storage, feed-hazard, land-enterprise, quality, PPE and rotation readiness, and [[src/farmbench/engine/scoring.ts]] is the only new signed NAV bucket.

## Product-decision boundaries

A few advertised mechanics remain intentionally unwired or proxy-priced rather than invented.

Planted-refuge acres have no persisted state seam, so `refugePlantedAcresCheck` has no production caller; input refuge checks still consume persisted order acres. Land-enterprise value, audit credit and spray-ticket audit lift remain score signals or cash postings rather than new NAV assets, avoiding double counting. Advisory-only persona mechanics are labeled `proxy: true` in the v6 counterfactual lanes instead of receiving arbitrary NAV credits.

## Comparability and signed NAV evidence

Published baselines and the 113-lens reference set stay unchanged; only live mechanics claim a signed NAV contribution.

The only signed NAV adjustment backing these lanes is [[src/farmbench/engine/scoring.ts#environmentalQualityBreakdown]], which already folds traceability credit into `computeNav`. [[src/farmbench/engine/land-enterprises.ts#landEnterpriseNavBucket]] is reported in the breakdown but excluded from total to avoid double counting settled cash, and [[src/farmbench/engine/scoring.ts#stewardshipSignals]] carries readiness as a bounded signal beside profit rather than in the basis. No scoring policy changed here: the reference artifact in [[docs/reference/scripted-year-baseline.json]], golden shards and NAV bases are untouched, and no runtime test result is asserted by this wave.
