---
lat:
  require-code-mention: true
---
# Top-level tests

Dashboard-style per-file test specifications.

## apiary-economics

Verifies apiary economics: purchasable beneficial inputs: every beneficial profile has a catalog-priced purchasable row; a catalog-backed lot is consumed by releaseBeneficials; an exhausted hired hand blocks a bee chore with no cash or...

Covers [[tests/apiary-economics.test.ts]] with 8 tests.

## authority-constants

Verifies T12-02 one authority per published table: DAILY_RETURN_BPS is the single table shared by engine, runner and validity; MILK_SCC_THRESHOLDS is the one published 200/250/400k tier table; welfare SCC points step at the published...

Covers [[tests/authority-constants.test.ts]] with 8 tests.

## beneficial-release

Verifies release_beneficials result data: success data publishes a per-acre price basis and field acreage; reported acreage and the 1,800c/acre lady beetle rate reproduce cost.

Covers [[tests/beneficial-release.test.ts]] with 2 tests.

## biosecurity-fine

Verifies biosecurity permit-time evasion fine: an unreported HPAI move posts the fine and AVIAN_EVASION notice on the same call; a reported certified movement posts no fine or evasion notice; the once-only map prevents a second fine for...

Covers [[tests/biosecurity-fine.test.ts]] with 4 tests.

## byproduct-sale

Verifies T11-02 straw income is booked only at sale: bale creation is inventory-only with an unposted stamp; an unposted lot settles from its value at sale; an income-posted stamp blocks a second value-based booking.

Covers [[tests/byproduct-sale.test.ts]] with 5 tests.

## care-welfare-evidence

Verifies care stamps and welfare evidence: pen_cleaning is a priced feedlot routine claimed once; pen cleaning due work is alerted from the persisted stamp; guardian deterrence ignores the retired legacy control.

Covers [[tests/care-welfare-evidence.test.ts]] with 11 tests.

## collateral-receipt

Verifies state-bound warehouse receipts: collateral value comes only from receipted lots; a caller-declared receipt value is not authority; the guard names pay_off_lien without changing the legacy check.

Covers [[tests/collateral-receipt.test.ts]] with 7 tests.

## consultation-alias

Verifies provider-visible consultation alias: exportToolSchemas enumerates request_consultation; alias survives findTool and routes to the canonical handler; alias entry delegates to request without duplicating the dispatcher.

Covers [[tests/consultation-alias.test.ts]] with 5 tests.

## consultation-conflict

Verifies conflict gate: night advance holds confident conflicted crop advice for a second opinion; a persisted conflicted confident spray hold is refused until cleared; the ration gate requires a cleared second opinion for conflicted...

Covers [[tests/consultation-conflict.test.ts]] with 8 tests.

## contract-sale-gate

Verifies T06-01 cover_mix is not advertised as sellable: cover_mix is absent from the previously sellable channels; an unquoted crop is refused with UNSELLABLE_CROP, not paid from lot value; strict crops refuse sale without a signed...

Covers [[tests/contract-sale-gate.test.ts]] with 8 tests.

## contractor-hire-recorded-only

Verifies baling hire records cost without minting a hay lot: a ready windrow stays uncut and no lot is created; ${service} records a single cost and one distance basis; a future booking is persisted as recorded-only for both haul services.

Covers [[tests/contractor-hire-recorded-only.test.ts]] with 5 tests.

## contractor-quote

Verifies published contractor quote surface: market and machinery status publish exactly nine weeks; the booking horizon scans nine weeks ahead over the nine-week surface; quotes and rates are ceiled to whole dimes.

Covers [[tests/contractor-quote.test.ts]] with 10 tests.

## coop-call

Verifies co-op capital-call deferral cap: first three unpaid attempts defer non-destructively and publish a count; fourth attempt emits DEFERRAL_CAP_REACHED without defaulting; a capped unpaid call still settles through the agent tool.

Covers [[tests/coop-call.test.ts]] with 6 tests.

## credit-authority

Verifies credit authority: rate separation: get_credit_status keeps rateBps on the persisted rating; get_lender_status keeps rateBps on the persisted rating; the 14-day fallback is published advisory without a disbursement.

Covers [[tests/credit-authority.test.ts]] with 8 tests.

## crop-harvest-quality

Verifies per-crop top-grade test-weight floor: low-band crops reach US No. 1 at their band max and keep the light dock; default grading and normal-weight crops keep the legacy 58 floor; a root lot without a catalog profile publishes...

Covers [[tests/crop-harvest-quality.test.ts]] with 7 tests.

## dairy-observation

Verifies dairy observation and phase readout: component derivation and settlement label ration as volume-only; broiler phase readout pins the 21/42 engine boundaries; get_herd_status publishes the phase readout for a broiler herd.

Covers [[tests/dairy-observation.test.ts]] with 7 tests.

## dealer-quote

Verifies dealer quote authority: forged price keys are echoed while prices stay catalog-derived; the new/used branch is a reproducible seeded draw; buy_machine echoes forged prices and keeps the catalog price.

Covers [[tests/dealer-quote.test.ts]] with 5 tests.

## disaster-aid-cap

Verifies disaster-aid shared recovery cap: settled indemnity is attributed only to its event, field and year; aid and insurance share one per-event/field/year ceiling; status is derived from filed documents and the persisted pool.

Covers [[tests/disaster-aid-cap.test.ts]] with 9 tests.

## duplicate-installs

Verifies duplicate sensor installs: a second active sensor of the same kind and field is refused with no debit; a farm-wide sensor cannot be installed twice regardless of field argument; a different sensor of the same scope remains...

Covers [[tests/duplicate-installs.test.ts]] with 10 tests.

## entity-ids

Verifies monotonic entity ids: transplant ids never repeat after a batch is consumed; a legacy transplant save continues its id sequence; cancelled transplant planting restores its reserved batch.

Covers [[tests/entity-ids.test.ts]] with 8 tests.

## field-history

Verifies zone history consumption: mirrored series are deduped by crop-year, sorted and capped; zone-less fields are returned untouched; harvest commit mirrors the zone history contribution.

Covers [[tests/field-history.test.ts]] with 7 tests.

## flower-cooler

Verifies flower cooler build and gate: build_structure admits flower_cooler and dispatches the builder; cooling gate names hold_flowers when no serviceable cooler exists; harvest without a cooler queues the order and leaves the stand...

Covers [[tests/flower-cooler.test.ts]] with 7 tests.

## flower-demand

Verifies florist demand-capacity gate: demand cap is bounded, deterministic, and seed-derived only; headroom is published in the flower enterprise observation; request above headroom is refused with CAPACITY_EXCEEDED and no mutation.

Covers [[tests/flower-demand.test.ts]] with 5 tests.

## fuel-pricing

Verifies fuel delivery price floor: the default quote stays above the floor after fee and bulk tier; a sub-floor caller price is clamped to the published floor; an above-floor quote is honoured and invalid prices still refuse.

Covers [[tests/fuel-pricing.test.ts]] with 8 tests.

## harvest-context

Verifies harvest context and combine settings schema: harvest_field declares closed combine-setting args with bounds; combine args validate while unknown keys and out-of-band values fail; settlement yield consumes the full field-history...

Covers [[tests/harvest-context.test.ts]] with 6 tests.

## haul-capacity

Verifies haul receiver capacity filtering: a receiver without room to cover the load is excluded from ranking; a receiver with exactly enough headroom stays but one bushel short is dropped; filtering is deterministic for the same state...

Covers [[tests/haul-capacity.test.ts]] with 4 tests.

## helper-wiring

Verifies EC-011 helpers gain live readouts: head-weighted tank temperature feeds the bulk-tank observation; survivor projection is advisory and never credits deaths; nitrate credit decays and dedupes by application identity.

Covers [[tests/helper-wiring.test.ts]] with 7 tests.

## infrastructure-observation

Verifies infrastructure observation projection: publishes each asset with id, kind, conditionPct, dueDay and failed; projects an empty assets array when no assets are registered; matches the Night roll with the field slope and blocked...

Covers [[tests/infrastructure-observation.test.ts]] with 5 tests.

## insurance-claims

Verifies CLAIM_LATE is the published late-claim code: a late report returns the same code on the notice and result; both codes stay registered (INSURANCE_CLAIM_LATE aliases to CLAIM_LATE); a denial recorded after the loss does...

Covers [[tests/insurance-claims.test.ts]] with 4 tests.

## land-enterprise-gates

Verifies T12-03 crop acres scope development, not a blanket multiplier: croppable acres are the stand acreage basis; partial enrollment does not scale per-field crop development; zone fan-out advances only zones inside croppable acres.

Covers [[tests/land-enterprise-gates.test.ts]] with 7 tests.

## lease-settlement

Verifies lease settlement: clawback posts the full amount with an accounts-payable leg on short cash; CRP breach posts a clawback only for the cover restriction and a cash crop; flex rent uses current-year leased-field revenue, not the...

Covers [[tests/lease-settlement.test.ts]] with 7 tests.

## livestock-outage-gate

Verifies water outage refusal: feed and water handlers refuse a persisted outage without mutating state; a cleared trough restores feeding and leaves the intake penalty intact; state-derived band and factor never reward a dirty or...

Covers [[tests/livestock-outage-gate.test.ts]] with 4 tests.

## market-advice-settlement

Verifies T01-03 delivered signal freshness and published metadata: a delivered signal publishes distinct clocks, cap, accuracy and standing neutrality; a stale signal is refused and raises a distinct freshness alert; a forged capBps or...

Covers [[tests/market-advice-settlement.test.ts]] with 8 tests.

## observation-alerts

Verifies observation rows and alerts with enabling tools: layer row publishes live egg accrual and a collect_eggs enabling id; labour penalty read exposes assessed cents and the last penalty night; labour reserve read publishes bond,...

Covers [[tests/observation-alerts.test.ts]] with 10 tests.

## pest-weed-gates

Verifies pest degree-day pressure: degree-day share comes from the published profile threshold; baseline components keep the standard seeded math; advisory components consume the profile threshold.

Covers [[tests/pest-weed-gates.test.ts]] with 7 tests.

## programs-authority

Verifies calibrated program authority: EQIP lag and CRP payment day come from one calibrated source; caller-declared practice cost is rejected and state cost is authoritative; preapproval must be a persisted state-bound artifact.

Covers [[tests/programs-authority.test.ts]] with 8 tests.

## provider-catalog

Verifies named lender catalog identity: lenders domain publishes named counterparties with provenance; named lender provenance is bound into the catalog hash; get_lender consumes the catalog identity and ignores caller identity.

Covers [[tests/provider-catalog.test.ts]] with 7 tests.

## published-constants

Verifies T11-04 one authority per published numeric contract: alfalfa stand age decays 8%/year to a 0.65 floor; cover-mix and corn-early keep their published GDD delta bands; pumpkin keeps the 12 C soil-temperature gate.

Covers [[tests/published-constants.test.ts]] with 6 tests.

## ration-copper-safety

Verifies ration completeness and feed composition: a label-only TMR is a 0.75 substitute until components are persisted; copper mg/kg and species scope are catalog fields read by the assessment; the feed hazard table is catalog-derived...

Covers [[tests/ration-copper-safety.test.ts]] with 7 tests.

## reproduction-schema

Verifies reproduction fallback argument keys: per-tool entries carry every protocol and herd identifier spelling; published closed schemas admit the identifiers and reject unknown keys; identifier keys map to inert string fragments...

Covers [[tests/reproduction-schema.test.ts]] with 3 tests.

## sale-lineage

Verifies T08-01 sale lineage resolution: source herd ids come from the lot origin, id and processed chain; the per-lot predicate reads only the named herd, not a species match; a lot with no herd lineage is refused even when it has...

Covers [[tests/sale-lineage.test.ts]] with 8 tests.

## scheduler-capacity

Verifies scheduler capacity consumes ramp and instruction clarity: the crew-hours factor multiplies the onboarding ramp by persisted clarity; an old vague audit does not tax a different day; a qualified free machine and operator produce...

Covers [[tests/scheduler-capacity.test.ts]] with 5 tests.

## shelf-life-schema

Verifies shelf-life bonus schema admission: the per-tool and fallback key surfaces admit only the boolean flag; the exported closed schema admits packaged and rejects unknown keys; the provider flag reaches the engine seven-day...

Covers [[tests/shelf-life-schema.test.ts]] with 3 tests.

## standing-pricing

Verifies T03-04 standing pricing: neutral standing stays a bit-identical no-op; co-op premium follows the published neighbour band; processor sale resolves a per-id key and applies terms to settlement lag.

Covers [[tests/standing-pricing.test.ts]] with 6 tests.

## storage-bin-prep

Verifies bin-prep spoilage stamp: a stamp prices only the completed year it was written in; a repeat in the same year is a no-op carrying the persisted stamp; caller-supplied date keys never author the stamp.

Covers [[tests/storage-bin-prep.test.ts]] with 7 tests.

## strict-policy-gates

Verifies opt-in rotation policy: advisory scoring is unchanged; strict rejects with an enabling hint; planting refuses a tight rotation under opt-in without mutating state; advisory score unchanged; strict incomplete ticket carries a hint.

Covers [[tests/strict-policy-gates.test.ts]] with 8 tests.

## unreported-movement-farmer

Covers the T7 unreported-movement audit: the control-zone code reaches the agent as a rejected result, clear flags are echoed, the `herdId` movement filter is admitted, and a zone outlives the depopulated flock.

Covers [[tests/unit/unreported-movement-farmer.test.ts]] with 7 tests.

## verification-telemetry

Verifies verification/rankability telemetry bridge: failed-critical verifyTask outcome is recorded with source delegation; advanceDelegationNight failed-critical outcome is a single delegation record; each successful dispatch files one...

Covers [[tests/verification-telemetry.test.ts]] with 4 tests.

## vra-schema

Verifies VRA guidance input schema: publishes a declared schema and fallback keys for both alias pairs; apply_lime publishes and requires its field and rate aliases; rejects undeclared keys while accepting either spelling.

Covers [[tests/vra-schema.test.ts]] with 9 tests.
