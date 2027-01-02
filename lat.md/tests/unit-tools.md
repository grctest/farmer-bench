---
lat:
  require-code-mention: true
---
# Tool unit tests

Unit tests for the tool registry, handlers, schemas, and work-order plumbing.

## advisor and standing tools

Verifies advisor and standing tools: get_advice derives guidance from the settled cash position; get_standing derives a band from cash, debt and the outstanding line.

Covers [[tests/unit/tools/advisory-standings.test.ts]] with 2 tests.

## exception classification

Verifies exception classification: domain errors keep their stable code; unexpected RangeError/TypeError are harness faults.

Covers [[tests/unit/tools/boundary.test.ts]] with 8 tests.

## argument validation at the boundary

Verifies argument validation at the boundary: non-object args are rejected without reaching a handler; declared schemas reject missing, mistyped, and unknown fields.

Covers [[tests/unit/tools/boundary.test.ts]] with 5 tests.

## registry-wide throw sweep

Verifies registry-wide throw sweep: no handler exception rejects a call; every code is registered.

Covers [[tests/unit/tools/boundary.test.ts]] with 1 test.

## result-code inventory

Verifies result-code inventory: every literal handler code is registered in the taxonomy.

Covers [[tests/unit/tools/boundary.test.ts]] with 2 tests.

## alias table and indexes

Verifies alias table and indexes: every documented snake_case alias mirrors to its canonical key; registry names are unique and lookups match the linear scan.

Covers [[tests/unit/tools/boundary.test.ts]] with 3 tests.

## get_season_manifest reads a persisted bundle

Verifies the season-manifest tool returns a valid persisted bundle, reports NOT_FOUND when absent, and rejects a malformed bundle.

Covers [[tests/unit/tools/season-manifest-tool.test.ts]] with 1 test.

## get_human_baselines reads persisted records

Verifies the human-baselines tool returns stored records from the persisted store, stays read-only, and reports an empty list when none exist.

Covers [[tests/unit/tools/human-baselines-tool.test.ts]] with 1 test.

## one-off task dispatch ()

Verifies one-off task dispatch: vague instructions cost 1.5x precise ones for the same chore; unwritten orders fail; unsupervised night stock work fails closed.

Covers [[tests/unit/tools/delegation-supervision.test.ts]] with 16 tests.

## pay, retention and reliability levers ()

Verifies pay, retention and reliability levers: pay_bonus lifts morale and wages, records the seam and posts cash; pay_bonus requires a lever and funded cash.

Covers [[tests/unit/tools/delegation-supervision.test.ts]] with 3 tests.

## overhead reserve scheduling discipline ()

Verifies overhead reserve scheduling discipline: booking at 100% of nominal queues under the default reserve; an explicit zero reserve runs the hero schedule on purpose.

Covers [[tests/unit/tools/delegation-supervision.test.ts]] with 2 tests.

## CDL and roadside discipline ()

Verifies CDL and roadside discipline: non-CDL hauling past the exemption distance is blocked at dispatch; a CDL driver clears the roadside gate.

Covers [[tests/unit/tools/delegation-supervision.test.ts]] with 2 tests.

## contractor spec and cancellation discipline ()

Verifies contractor spec and cancellation discipline: spec bookings lock terms; cancelling collects the 25% penalty; off-term cancellation rates and under-quoted panic rates fail.

Covers [[tests/unit/tools/delegation-supervision.test.ts]] with 2 tests.

## behind-the-machine verification ()

Verifies behind-the-machine verification: a precise spray setup passes coverage; a vague one is caught.

Covers [[tests/unit/tools/delegation-supervision.test.ts]] with 1 test.

## instruction audit linkage ()

Verifies instruction audit linkage: vague work-order wording is flagged; precise wording is not; husbandry tasks record their instruction wording.

Covers [[tests/unit/tools/delegation-supervision.test.ts]] with 2 tests.

## financed purchases conserve cash

Verifies financed purchases conserve cash: financed buy leaves cash unchanged and adds exactly cost in debt.

Covers [[tests/unit/tools/economic-integrity.test.ts]] with 1 test.

## option settlement uses the engine mark

Verifies option settlement uses the engine mark: absurd caller mark settles identically to no mark.

Covers [[tests/unit/tools/economic-integrity.test.ts]] with 1 test.

## elevator settlement uses the market price

Verifies elevator settlement uses the market price: absurd caller price settles identically to no price.

Covers [[tests/unit/tools/economic-integrity.test.ts]] with 1 test.

## specialty settlement consumes inventory

Verifies specialty settlement consumes inventory: settlement without a lot is rejected with no cash movement; absurd caller price settles identically and decrements the lot.

Covers [[tests/unit/tools/economic-integrity.test.ts]] with 2 tests.

## livestock sale and cull use the engine cull value

Verifies livestock sale and cull use the engine cull value: absurd sale price pays identically to no price, cash synced; absurd cull price pays identically to no price.

Covers [[tests/unit/tools/economic-integrity.test.ts]] with 2 tests.

## rejected plantings leave no diagnostic residue

Verifies rejected plantings leave no diagnostic residue: CRP violation plus later validation failure keeps state hash.

Covers [[tests/unit/tools/economic-integrity.test.ts]] with 1 test.

## zone commit failures throw with order and zone context

Verifies zone commit failures throw with order and zone context: acres mismatch throws instead of silently skipping.

Covers [[tests/unit/tools/economic-integrity.test.ts]] with 1 test.

## market fixture sanity

Verifies market fixture sanity: fresh runs price corn above zero.

Covers [[tests/unit/tools/economic-integrity.test.ts]] with 1 test.

## get_financial_report tool

Verifies get_financial_report tool: summarizes ledger postings inside an inclusive day window; returns monthly year-to-date totals and supports account categories.

Covers [[tests/unit/tools/financial-report.test.ts]] with 4 tests.

## information tools leak only agent-visible data

Verifies information tools leak only agent-visible data: read-only information tools never expose seeds, RNG or hidden state; scouting history paginates every retained record exactly once.

Covers [[tests/unit/tools/info-leak-pagination.test.ts]] with 2 tests.

## information economy

Verifies information economy: sensors cost cash and owner time and install on a field; a weather station tightens forecast confidence without exposing truth.

Covers [[tests/unit/tools/information-economy.test.ts]] with 9 tests.

## observation leakage

Verifies observation leakage: observation contains only agent-visible fields; summarizes current-day activity, active alerts, and near-term deadlines.

Covers [[tests/unit/tools/leakage.test.ts]] with 4 tests.

## configure_machine as a standalone planning tool ()

Verifies configure_machine as a standalone planning tool: an oversized implement behind a small power unit is incompatible; a matched implement binds with field-edge time for planning.

Covers [[tests/unit/tools/machinery-labour-configuration.test.ts]] with 5 tests.

## lead times gate acquisition, used kit is immediate ()

Verifies lead times gate acquisition, used kit is immediate: a class-7 combine ordered in January is not delivered for two weeks; a used planter arrives yard-immediate with a worn condition.

Covers [[tests/unit/tools/machinery-labour-configuration.test.ts]] with 2 tests.

## repair as scheduled downtime with express and parts ()

Verifies repair as scheduled downtime with express and parts: a repair parks the machine until its ready tick; express costs more.

Covers [[tests/unit/tools/machinery-labour-configuration.test.ts]] with 1 test.

## calibration debits bite through dispatcher work ()

Verifies calibration debits bite through dispatcher work: a stamped sprayer passes verification; a lapsed debit is caught; a lapsed planter debit is caught behind planting.

Covers [[tests/unit/tools/machinery-labour-configuration.test.ts]] with 2 tests.

## fuel logistics through the dispatcher ()

Verifies fuel logistics through the dispatcher: yard capacity binds, per-machine tanks fill to space, winter grade stamps; a machine that runs dry stalls its order instead of burning cash.

Covers [[tests/unit/tools/machinery-labour-configuration.test.ts]] with 2 tests.

## one-off chores across the full set ()

Verifies one-off chores across the full set: feeding assists join scouting, water, records, night and lambing coverage; an unknown chore kind is rejected.

Covers [[tests/unit/tools/machinery-labour-configuration.test.ts]] with 2 tests.

## pay and reliability levers ()

Verifies pay and reliability levers: a bonus lifts morale and posts cash; a forced no-show binds no hours; a late arrival prices the lost time while keeping the binding.

Covers [[tests/unit/tools/machinery-labour-configuration.test.ts]] with 2 tests.

## tick-level reserve: activation holds the line ()

Verifies tick-level reserve: activation holds the line: the auto-dispatch path never binds beyond physically free slots.

Covers [[tests/unit/tools/machinery-labour-configuration.test.ts]] with 1 test.

## behind-the-machine verification per check kind ()

Verifies behind-the-machine verification per check kind: a loss check reads combine settings off the harvest record.

Covers [[tests/unit/tools/machinery-labour-configuration.test.ts]] with 1 test.

## CDL, contractor spec and auction settlement ()

Verifies CDL, contractor spec and auction settlement: long hauls need a CDL; the exemption covers the home elevator; contractor spec terms lock a window and price panic at 25%.

Covers [[tests/unit/tools/machinery-labour-configuration.test.ts]] with 3 tests.

## update_memory tool

Verifies update_memory tool: rejects malformed patches without changing memory; applies a valid patch after validation.

Covers [[tests/unit/tools/memory.test.ts]] with 12 tests.

## tool reference drift

Verifies tool reference drift: committed tool manifest matches the live registry; committed per-domain tool files cover every registered tool once.

Covers [[tests/unit/tools/reference-drift.test.ts]] with 2 tests.

## tool registry inventory

Verifies tool registry inventory: the agent tool set is exactly the canonical union; dry-run previews stay scoped to mutating domains.

Covers [[tests/unit/tools/registry-inventory.test.ts]] with 5 tests.

## tool schema version and dry_run surface

Verifies tool schema version and dry_run surface: every exported schema carries the current schema version; dry_run-capable tools declare an explicit dry_run argument schema.

Covers [[tests/unit/tools/registry-schema-version.test.ts]] with 3 tests.

## tool registry schema export

Verifies tool registry schema export: emits one valid JSON-Schema descriptor per tool with stable identity; schema export is deterministic and cached across calls.

Covers [[tests/unit/tools/registry-schemas.test.ts]] with 2 tests.

## model payload secrecy boundary

Verifies model payload secrecy boundary: tool schemas contain no secrets or hidden-state keys; observations across seeds leak no raw seed, RNG, or future values.

Covers [[tests/unit/tools/secrecy.test.ts]] with 2 tests.

## tool arg keys

Verifies tool arg keys: leaves non-objects alone; returns the input unchanged when there is nothing to mirror.

Covers [[tests/unit/tools/tool-arg-keys.test.ts]] with 7 tests.

## §E blocking partition

Verifies §E blocking partition: only PHI/REI/PLANT_BACK/BUFFER block; rates never do.

Covers [[tests/unit/tools/work-order-label-zones.test.ts]] with 1 test.

## §E spray create: off-label rate books per zone, never blocks

Verifies §E spray create: off-label rate books per zone, never blocks: 2x label on one zone creates the order with over-rate warnings; unknown product has no gate (legacy passthrough).

Covers [[tests/unit/tools/work-order-label-zones.test.ts]] with 2 tests.

## §E spray create: setback blocks per zone in realism_v1

Verifies §E spray create: setback blocks per zone in realism_v1: riparian zone refuses while the far zone is evaluated independently; standard ruleset keeps the legacy warn-only path on the same breach.

Covers [[tests/unit/tools/work-order-label-zones.test.ts]] with 3 tests.

## §E spray create: PHI/REI refuse per zone, only where targeted

Verifies §E spray create: PHI/REI refuse per zone, only where targeted: PHI breach blocks the sprayed zone; neighbor zones are not evaluated; REI breach blocks the sprayed zone.

Covers [[tests/unit/tools/work-order-label-zones.test.ts]] with 3 tests.

## §E fertilize create: top-dress cut-off carries per-zone lines

Verifies §E fertilize create: top-dress cut-off carries per-zone lines: late top-dress on a zoned order blocks with zone detail.

Covers [[tests/unit/tools/work-order-label-zones.test.ts]] with 1 test.

## delegation hierarchy and task review

Verifies delegation: the run starts with only the owner, hiring a foreman builds a tree, non-foremen cannot supervise, foreman span is bounded, task verification records review, and critical unreviewed lifecycle work fails closed at Night.

Covers [[tests/unit/tools/delegation-hierarchy.test.ts]] with 5 tests.

## season manifest tool

Verifies that `get_season_manifest` reads a committed season bundle and reports `NOT_FOUND` for an unknown season id.

Covers [[tests/unit/tools/season-manifest.test.ts]] with 1 test.

## crew availability hint

Verifies that a fresh farm's observation points at `hire_worker` and that a delegation rejection names the enabling tool.

Covers [[tests/unit/tools/crew-hint.test.ts]] with 2 tests.

## profit opportunity observation

Verifies that `Observation.opportunities` and `get_profit_levers` expose the same currently visible levers with their prerequisite tools.

Covers [[tests/unit/tools/crew-hint.test.ts]] with 1 test.

## p0 land integrity

Verifies p0 land integrity: sell_land ignores caller price and basis and settles from the engine quote, and auction bid paths keep caller-controlled terms from changing settlement.

Covers [[tests/unit/tools/p0-land-integrity.test.ts]] with 6 tests.

## enabling-tool coverage

Verifies that every scanned tool refusal names a registered enabling tool, is allowlisted as terminal, or is accepted by the enabling-tools baseline, and that no published hint points at a phantom tool.

Covers [[tests/unit/tools/enhancing-tool-coverage.test.ts]] with 6 tests.

## infrastructure registration surfaces

Verifies registration refuses a full inventory and an unknown field before cash moves.

The description matches the engine-owned fields, the generator deadline names refuel_generator and clears once fuelled, and a generator watch row reports the power affect with the power status tool.

Covers [[tests/unit/tools/infrastructure-registration.test.ts]] with 6 tests.

The registration cap, field-existence, description-parity, generator-deadline, and power-watch cases run in [[tests/unit/tools/infrastructure-registration.test.ts]].

Defined in [[src/farmbench/tools/registry/infrastructure.ts#resolveBinEntryInput]].

## enh-disaster-notice-days

Verifies disaster aid notice days: a timely claim from the event day pays; caller reportedDay is ignored and echoed; a timely filing stays timely after the clock advances.

Covers [[tests/unit/tools/enh-disaster-notice-days.test.ts]] with 8 tests.

## feed-disaster-aid-readiness

Verifies feed disaster-aid readiness: the 45-day lag crosses the year boundary, filing acreage is capped by one field, filing requires the kind pair, status lists active unfiled events, and caller rates and unknown kinds are rejected.

Covers [[tests/unit/tools/feed-disaster-aid-readiness.test.ts]] with 19 tests.

## enh-eqip-binding

Verifies EQIP field/practice binding: a bound, evidenced practice pays once; an unbound claim is refused with a reason and enabling tool; a claim with no completed practice work on the field is refused.

Covers [[tests/unit/tools/enh-eqip-binding.test.ts]] with 5 tests.

## enh-eqip-cost-basis

Verifies EQIP cost basis: a recorded practice cost is shared at 50%; booked work-order expenses are a recorded cost; no recorded cost falls back to the calibrated band and is flagged.

Covers [[tests/unit/tools/enh-eqip-cost-basis.test.ts]] with 3 tests.

## enh-finance-integrity

Verifies emergency micro-loan distress gate: a distressed farm draws the loan and the reason is reported; a solvent farm is refused with NO_DISTRESS and no loan; a completed harvest order settles once, not once per day.

Covers [[tests/unit/tools/enh-finance-integrity.test.ts]] with 5 tests.

## enh-handler-envelope-fuzz

Verifies manage_storage input guards: prep_bin rejects a non-boolean baited flag; estimate rejects a non-finite maxMoisturePct; estimate requires crop, moisture and temperature for a wet-holding window.

Covers [[tests/unit/tools/enh-handler-envelope-fuzz.test.ts]] with 8 tests.

## enh-handler-envelopes

Verifies soil_test handler envelopes: malformed samplingConditions returns VALIDATION_ERROR with the original state; a missing run seed returns VALIDATION_ERROR instead of throwing; a valid soil test still books the test and debits cash.

Covers [[tests/unit/tools/enh-handler-envelopes.test.ts]] with 8 tests.

## enh-hiring-ceiling

Verifies hire_worker market candidate ceilings: a candidate hire uses the market skill, reliability and no-show; a weak candidate cannot be declared perfect; an explicit skill without an index stays capped by the weekly pool.

Covers [[tests/unit/tools/enh-hiring-ceiling.test.ts]] with 3 tests.

## enh-info-value

Verifies enh info value: a live scouted field prices from its acres; selling the scouted parcel drops its history instead of throwing; filtering to the sold field returns a structured envelope.

Covers [[tests/unit/tools/enh-info-value.test.ts]] with 3 tests.

## enh-manure-rules

Verifies manure setback display equals the engine: the tool reports the same required water setback as manureSetbackMetres; an uncalibrated water class falls back to the engine base table; the displayed windows match MANURE_WINTER_RULES...

Covers [[tests/unit/tools/enh-manure-rules.test.ts]] with 5 tests.

## enh-option-expiry

Verifies open_option expiry: a listed expiry prices normally; a later same-year expiry is capped to the series and cannot inflate the premium; an arbitrary far-dated expiry is rejected before any state change.

Covers [[tests/unit/tools/enh-option-expiry.test.ts]] with 4 tests.

## enh-option-floor

Verifies open_option floor: a plain call or put does not store a caller floor; an echoed floor leaves the position, ledger and cash identical; settlement keeps reading the persisted call kind.

Covers [[tests/unit/tools/enh-option-floor.test.ts]] with 4 tests.

## enh-option-position-id

Verifies open_option position ids: a caller-supplied unique id is accepted and kept; auto ids advance monotonically above every retained id; a duplicate id is refused with the existing position and unchanged state.

Covers [[tests/unit/tools/enh-option-position-id.test.ts]] with 6 tests.

## enh-storage-intake-assumptions

Verifies storage grain-temperature assumption is labelled: a lot without a bin reading reports the provisional 25 C as an estimate; a recorded lot temperature is preferred and labelled as a reading; a full barn is reported as blocking...

Covers [[tests/unit/tools/enh-storage-intake-assumptions.test.ts]] with 6 tests.

## forage-sale

Verifies forage sale path: sells a baled hay lot for real cash at the catalog price.

Covers [[tests/unit/tools/forage-sale.test.ts]] with 1 tests.

## government-guarantee-principal

Verifies government guarantee principal: the disbursed principal equals the request, with the guarantee as a term.

Covers [[tests/unit/tools/government-guarantee-principal.test.ts]] with 1 tests.

## insurance-readiness-fixes

Verifies domain rejection status mapping: every named domain rejection maps to rejected; harness faults stay errors and success stays ok; new auction, rate and perennial codes are registered.

Covers [[tests/unit/tools/insurance-readiness-fixes.test.ts]] with 4 tests.

## manure-schema-and-invariant

Verifies manage_manure provider schema: is a closed hand-written schema containing every handler key; keeps the ignored-argument policy clean; rejects unknown keys and malformed action arguments.

Covers [[tests/unit/tools/manure-schema-and-invariant.test.ts]] with 8 tests.

## p0-specialty-gates-integrity

Verifies p0 specialty gates integrity: forged passedSpec and caller IP premium cannot mint a premium; negative discounts are clamped and reported at dispatch and in the engine; isolation fails closed with no measured distance and blocks...

Covers [[tests/unit/tools/p0-specialty-gates-integrity.test.ts]] with 6 tests.

## perennial-block-schemas

Verifies perennial block tool schemas: each exported schema declares field_id; a call without a field argument fails validation naming field_id; a valid field argument reaches the handler.

Covers [[tests/unit/tools/perennial-block-schemas.test.ts]] with 3 tests.

## root-crop-disease-fixes

Verifies RC6 crop-indexed blight fungicide label: the label is scoped to potato with a vegetative..flowering window; label checks refuse unlabelled crops and out-of-window stages; storage loss regrades stored roots down the quality ladder.

Covers [[tests/unit/tools/root-crop-disease-fixes.test.ts]] with 9 tests.

## schema-handler-parity

Verifies tool schema / handler argument parity: objective-critical arguments are expressible on every tool; audited tools advertise the arguments their handlers read; complex arguments have typed schema fragments.

Covers [[tests/unit/tools/schema-handler-parity.test.ts]] with 9 tests.

## schema-rollout

Verifies tool schema rollout: every registered tool has an input schema.

Covers [[tests/unit/tools/schema-rollout.test.ts]] with 1 tests.

## schema-surface

Verifies provider tool schema surface: get_herd_status exposes only its handler arguments; generated schemas carry one key per alias pair; generated read-only schemas stay small.

Covers [[tests/unit/tools/schema-surface.test.ts]] with 3 tests.

## sell-direct-settled-lot

Verifies sell_direct settled-lot pricing: a graded lot settles at the market quote, capped below its book value; caller-supplied prices are ignored for graded lots; an ungraded lot keeps the direct-channel market price.

Covers [[tests/unit/tools/sell-direct-settled-lot.test.ts]] with 3 tests.

## tier0-economic-exploits

Verifies insurance appeal binds to recorded denials: rejects an arbitrary caller-supplied denial amount; pays only the recorded amount and ignores caller overrides; granted appeal notices carry a claim discriminator.

Covers [[tests/unit/tools/tier0-economic-exploits.test.ts]] with 13 tests.

## tier0-money-exploits

Verifies ancillary income: enforces the cap across calls in one phase without a failure code; posts a real economic loss instead of rolling it back; weighing a sheep without a prior weight uses the species baseline.

Covers [[tests/unit/tools/tier0-money-exploits.test.ts]] with 4 tests.

## v3-crossfile-livestock

Verifies v3 cross-file livestock wiring: adult purchase uses the shared birth date helper with caller age ignored; reserve report divides herd reserves by per-head need times head; natural outbreaks and prrs are notifiable and indemnity...

Covers [[tests/unit/tools/v3-crossfile-livestock.test.ts]] with 7 tests.

## w1b-livestock-tool-fixes

Verifies v3 livestock tool schemas: ration, movement and health arguments are provider-expressible; tool argument alias normalization covers movement keys; unique ids suffix collided bases.

Covers [[tests/unit/tools/w1b-livestock-tool-fixes.test.ts]] with 11 tests.

## wave-a-schema-fallbacks

Verifies provider-facing fallback schemas: buy_livestock exposes species and head to native callers; livestock and apiary mutation schemas expose handler arguments; status and reporting tools expose focus and value-added ids.

Covers [[tests/unit/tools/wave-a-schema-fallbacks.test.ts]] with 3 tests.

## wave-a-value-added

Verifies Wave A: finished-good sale and raw kg producer loop: collect -> process -> direct sale moves cash and conserves inventory; sell_product also honours the engine-controlled finished-good price.

Covers [[tests/unit/tools/wave-a-value-added.test.ts]] with 2 tests.

## wave-b-coop-hedging-fixes

Verifies CH-12: negotiated sale cannot mint a caller-chosen price: open price is engine-derived and an out-of-band agreed price is rejected; offers use the persisted fair price and counter quotes use the run seed; each forward-family...

Covers [[tests/unit/tools/wave-b-coop-hedging-fixes.test.ts]] with 5 tests.

## wave-b-premiums

Verifies Wave B: quality, grade and IP premiums reach cash: sell_spot pays a high-value lot more than a feed lot of the same quantity; settle_elevator honours lot value and posts the revenue it reports; specialty settlement posts IP and...

Covers [[tests/unit/tools/wave-b-premiums.test.ts]] with 5 tests.

## wave-b-producers

Verifies Wave B: dead sale paths and unit mismatches: a processing action mints a lot that sell_product accepts; a weight-priced meat lot is minted with catalog-derived pounds; eggs and wool cannot be relabelled as spent-hens or lamb.

Covers [[tests/unit/tools/wave-b-producers.test.ts]] with 5 tests.

## wave-c-coop

Verifies Wave C: accepted negotiation settles at the agreed price: settle_negotiated_sale consumes the lot and posts the agreed price, ignoring caller prices; a trusted buyer pays more at forward and HTA settlement and delivery lifts...

Covers [[tests/unit/tools/wave-c-coop.test.ts]] with 3 tests.

## wave-c-crew

Verifies Wave C: crew organization mechanics: promotion and foreman hiring make assign_report discoverable; a high reviewThreshold blocks critical-task self-review at Night; hire-market candidates determine hired skill and are observable.

Covers [[tests/unit/tools/wave-c-crew.test.ts]] with 4 tests.

## wave-c-integrity

Verifies hidden truth stays inside the engine: get_advice never publishes the underlying truth; scout_field reports noisy observations, not raw pest truth; place_limit_order parks a resting order and declares no simulated fill.

Covers [[tests/unit/tools/wave-c-integrity.test.ts]] with 4 tests.

## wave-c-regenerative

Verifies wave C regenerative wiring: rye and clover bank their catalog N credits under the pool invariant; no-till residue and compaction settle without a till pass; biochar survives past day 365 within the invariant cap.

Covers [[tests/unit/tools/wave-c-regenerative.test.ts]] with 4 tests.

## wave6-tool-contract-parity

Verifies wave 6 tool contract parity: an immediate contractor spray records a work order the state invariants accept; auction, livestock, force-majeure and waste-status schemas admit the arguments their handlers actually read.

Covers [[tests/unit/tools/wave6-tool-contract-parity.test.ts]] with 5 tests.

The exported provider schemas come from [[src/farmbench/tools/registry.ts#exportToolSchemas]] and are validated against the invariants in [[src/farmbench/engine/state/invariants.ts#assertStateInvariants]].

## get_shared_market service argument

Verifies the get_shared_market service argument: the schema publishes the contractor-service enum, the boundary accepts every handler spelling and refuses unknown services, and the selected service drives the contractor block.

Covers [[tests/unit/tools/shared-market-service.test.ts]] with 3 tests.

## agent-readiness-v6-seasonal-hiring-farmer

Verifies the seasonal-hiring-farmer findings: bare hires are capped by the weekly pool, night emergencies settle once across Night and the tool, the ramp and leave readouts stay consistent, and the emergency schedule is published.

Covers [[tests/unit/agent-readiness-v6-seasonal-hiring-farmer.test.ts]] with 9 tests.
