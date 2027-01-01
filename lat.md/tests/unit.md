---
lat:
  require-code-mention: true
---
# Unit test suite

Top-level unit tests covering architecture boundaries and cross-cutting engine behavior.

## architecture boundaries

Verifies architecture boundaries: engine files do not import tools, providers, runner, observe, or persistence; node:.

Covers [[tests/unit/architecture.test.ts]] with 2 tests.

## models, season and play CLI entrypoints

Verifies models, season and play CLI entrypoints: describes the new entrypoints in help; prints command-specific help without running a season.

Covers [[tests/unit/cli-season-models.test.ts]] with 6 tests.

## CLI

Verifies CLI: prints help and version; runs a deterministic one-day smoke test.

Covers [[tests/unit/cli.test.ts]] with 11 tests.

## structured logger

Verifies structured logger: writes structured JSONL, filters by level, and redacts secrets; drops invalid day context without throwing into business logic.

Covers [[tests/unit/logging.test.ts]] with 2 tests.

## H determinism across worker counts

Verifies H determinism across worker counts: 0/1/2/4/8 workers agree (1 vs 2 vs 4 vs 8 + fallback); auto-LOD never silent + snapshot delta round-trips.

Covers [[tests/unit/parallel-determinism.test.ts]] with 2 tests.

## no wall-clock in engine paths

Verifies no wall-clock in engine paths: spatial/parallel + engine grid paths are clock/random free, with every scanned file reporting no match for the forbidden Date.now, new Date, Math.random or performance.now patterns.

Covers [[tests/unit/parallel-no-clock.test.ts]] with 2 tests.

## persistent pool determinism

Verifies persistent pool determinism: --workers=0 fallback is bit-identical to inline/sharded paths; persistent pool on/off agree across ticks (reused workers).

Covers [[tests/unit/parallel-pool-persistent.test.ts]] with 3 tests.

## roll-up cache (dirty-version)

Verifies roll-up cache (dirty-version): cached zone mean equals recompute, then hits without rescan; dirty bump forces exactly one recompute with the new value.

Covers [[tests/unit/parallel-rollup-cache.test.ts]] with 4 tests.

## LOD enforcement (briefing warning live)

Verifies LOD enforcement (briefing warning live): degraded decision always carries a briefing warning; fitting budget is silent (null warning).

Covers [[tests/unit/parallel-rollup-cache.test.ts]] with 2 tests.

## RNG isolation

Verifies RNG isolation: reserved realism streams are registered; new-stream draws do not perturb existing streams.

Covers [[tests/unit/rng-isolation.test.ts]] with 4 tests.

## settings

Verifies settings: loads defaults without requiring provider credentials; validates and normalizes configured values.

Covers [[tests/unit/settings.test.ts]] with 3 tests.

## todo v3 contracts

Verifies todo v3 contracts: every non-placeholder tool has a closed schema and one view; required mutation args and unknown fields fail at the boundary.

Covers [[tests/unit/zz-todo-v3-contracts.test.ts]] with 38 tests.

## Automation and energy readiness fixes

Verifies the rule-bound Night loop, enterprise-scoped purchases, duplicate rejection, labour and maintenance charges, durable export metering and the published energy tool contract.

Covers [[tests/unit/automation-fixes-rules.test.ts]] with 5 tests.

### Automation Night billing and published seams

Verifies that annual maintenance is stamped once per year, labour charges follow the published profile hours, rated draw has one authority, and condition/reserve alerts name their enabling tools.

Covers [[tests/unit/automation-fixes-rules.test.ts]] with 4 tests.

### Automation effect notices are honest about their seams

Verifies that milker, irrigation, camera and generator effects disclose their gated or indirect seams and that status tools publish the camera and generator readouts.

Covers [[tests/unit/automation-fixes-effects.test.ts]] with 4 tests.

### Generator auto-transfer readiness

Verifies carried-outage switch wear, blocker-specific power recovery, reserve-scaled alert thresholds, farm-wide link sanitization, resale disposal loss, and status recovery tools.

Covers [[tests/unit/engine/generator-auto-transfer-readiness.test.ts]] with 7 tests.

### Energy export meter durability and settlement gates

Verifies that outages preserve the meter, grid-down settlement is refused without cash movement, both export tool names settle one balance, and the technology argument is schema-visible.

Covers [[tests/unit/energy-fixes-export.test.ts]] with 5 tests.

### Energy weather and annual settlement readouts

Verifies that status publishes regime-adjusted weather, settlement uses a full annual horizon, and site status exposes condition, shares and due day.

Covers [[tests/unit/energy-fixes-weather.test.ts]] with 3 tests.

### Energy lifecycle once keys and decommission

Verifies that energy settlement and decommission each post exactly once.

A metered site settles once per site-year behind a ledger once key, the generation and export paths pay disjoint shares exactly once, the contracted floor prices the catalog contract monotonically, and decommission is booked, read by NAV and discharged exactly once at retirement.

Covers [[tests/unit/engine/enh-energy-lifecycle.test.ts]] with 5 tests.

### Power continuity and generator reserve

Verifies reserve hours divide fuel by the engine load, an outage pauses exactly the power-gated automation, a metered export is zero without a site settlement, and settlement replay posts once per year and meter sequence.

Covers [[tests/unit/engine/enh-power-continuity.test.ts]] with 5 tests.

### Power export meter entity readiness

Verifies the export meter loop: an outage keeps the NAV receivable, a replay reads ALREADY_SETTLED, the meter alerts and reaches status, the tools hide without a meter, and NOT_DUE names the clock.

Covers [[tests/unit/energy-fixes-export.test.ts]] with 5 tests.

## Final finance schema, aliases and deadlines

Verifies provider schema parity, registered enabling tools, collateral aliases, the signup gate, named finance deadlines and the derived program readout.

Covers [[tests/unit/final-finance-schema-deadlines.test.ts]] with 9 tests.

## Final finance math and standing terms

Verifies the cited constant aliases, re-exported settlement math, the anchor-normalized solar fallback and standing-derived option premium and futures margin.

Covers [[tests/unit/final-finance-math-standing.test.ts]] with 5 tests.

## Final energy guards and coproduct reporting

Verifies the lien gate on both export tools, digester status fields, separate flat and coproduct revenue, registered digestate guard codes, the byproduct sale gate and the calibrated CRP payment day.

Covers [[tests/unit/final-finance-energy.test.ts]] with 7 tests.

## Final certification and program settlement

Verifies the certification premium at specialty settlement, CRP eligibility disclosure, calibrated CRP terms and once-per-year rental settlement.

Covers [[tests/unit/final-finance-certification-programs.test.ts]] with 4 tests.

## admin-fixes-certification

Verifies C-01/C-02 — unreachable transitions never charge silently: a three-year organic application is refused before any fee posts; an explicit confirmation posts the fee but leaves the claim applying; a one-season claim with no...

Covers [[tests/unit/admin-fixes-certification.test.ts]] with 9 tests.

## admin-fixes-finance

Verifies F-02/F-13 — a loan default is remembered by rating and reputation: an unpaid term loan drops the rating and the lender score; the emergency micro helper caps at 500,000 cents in one loan; a corn policy does not satisfy a...

Covers [[tests/unit/admin-fixes-finance.test.ts]] with 7 tests.

## admin-fixes-programs

Verifies P-05 — acreage-report day 137 is enforced: a day-138 report is rejected with a specific reason; a day-137 report persists its filing day; a late filed report withholds the day-215 payment.

Covers [[tests/unit/admin-fixes-programs.test.ts]] with 9 tests.

## agent-readiness-crossfile

Verifies tenant night settlement: a legacy zero-rent lease survives Night without a ledger posting; the catalog covers the three forage operations; manage_forage status exposes bands, turnaround and cure advice.

Covers [[tests/unit/agent-readiness-crossfile.test.ts]] with 10 tests.

## agent-readiness-v2-crew-solo

Verifies crew CF-5 / NEW-1: morale band and resignation risk reach the worker performance report; coached hands earn better chore quality than identical uncoached hands; canonical delegation status uses the new payload field names.

Covers [[tests/unit/agent-readiness-v2-crew-solo.test.ts]] with 9 tests.

## agent-readiness-v2-crossfile

Verifies HF-5/HF-14 apiary observation: apiary slice, alerts and bees lever reach get_observation; production and reproduction fields are projected from herd state; send_to_processing enforces and persists daily slot capacity.

Covers [[tests/unit/agent-readiness-v2-crossfile.test.ts]] with 15 tests.

## agent-readiness-v2-p2-crossfile

Verifies cow F15/L1/F18/F20: cattle phase gain uses FEED_PHASES and reports the phase haircut; an undelivered parlor cannot gate milk collection; milk value is collected ledger-neutral and multiplied once at settlement.

Covers [[tests/unit/agent-readiness-v2-p2-crossfile.test.ts]] with 19 tests.

## agent-readiness-wave-c

Verifies wave-C agent-readiness fixes: buy_water_right commits a complete irrigation date and survives the next tick; irrigate_field survives completion and books pumped water; scripted grain sale dries, hauls and books crop revenue.

Covers [[tests/unit/agent-readiness-wave-c.test.ts]] with 6 tests.

## agent-readiness-wave-h

Verifies IE-2 night automation survives carry-over: an enabled irrigation timer yields its work order and notice; newly active apiary beats the static catalog prefix; bootstrap, risk, co-op and custom levers are published.

Covers [[tests/unit/agent-readiness-wave-h.test.ts]] with 14 tests.

## animal-fixes-critical

Verifies FP-01 — fish year profitability envelope: catalog-backed grade-A revenue clears stocking cost above 55% survival; assignment lowers protected-herd risk; a dead dog returns to baseline; a day-7 calf is refused without any head,...

Covers [[tests/unit/animal-fixes-critical.test.ts]] with 5 tests.

## animal-fixes-high

Verifies FP-02 — persisted fish grade reaches cash: grade A pays the premium and grade C pays the discount; a range flock earns 1.12 and a confined flock stays at 1; cattle mineral fails the sheep card but not the cattle card.

Covers [[tests/unit/animal-fixes-high.test.ts]] with 8 tests.

## anti-mint

Verifies anti-mint invariant: caller prices never change cash across sale and value paths.

Covers [[tests/unit/anti-mint.test.ts]] with 1 tests.

## asset-fixes-infrastructure

Verifies asset fixes: infrastructure construct and repair: F-01/SL-001 a construct work order restores a non-structure asset once; F-07 a second cash repair on a healthy asset is a no-op; F-02 storm damage reaches a targeted asset at...

Covers [[tests/unit/asset-fixes-infrastructure.test.ts]] with 7 tests.

## asset-fixes-machinery

Verifies asset fixes: loader attachment acquisition and fuel: SLB-001/SLB-006 a bought loader attachment gets the published tank and summer diesel; SLB-001 a loader attachment burns the loader 5 L/h on construct work; SLB-001 a leased...

Covers [[tests/unit/asset-fixes-machinery.test.ts]] with 4 tests.

## asset-fixes-perennial

Verifies asset fixes: perennial fruit settlement: P-01 an unquoted fruit lot settles for its recorded book value once; P-02 an advisory record does not consume the year’s harvest; P-03 a re-established block cannot duplicate a fruit lot id.

Covers [[tests/unit/asset-fixes-perennial.test.ts]] with 5 tests.

## biofixes-beneficials

Verifies biofixes: beneficial releases: retired releases stop consuming the six-release cap; six currently active releases still reject a seventh without charge; release ids are unique across fields on the same day.

Covers [[tests/unit/biofixes-beneficials.test.ts]] with 14 tests.

## biofixes-weeds

Verifies biofixes: weed economics and profile authority: under-dose and tank-mix increments reach standard resistance; prior-season sprays seed resistance in chronological order; each prior spray contributes its own under-dose flag.

Covers [[tests/unit/biofixes-weeds.test.ts]] with 6 tests.

## biofixes-wildlife

Verifies biofixes: wildlife model: the control catalogue is agent-discoverable; vulnerability and seasonal peak share the run-day coordinate; species are absent beyond their seasonal spread.

Covers [[tests/unit/biofixes-wildlife.test.ts]] with 9 tests.

## consequence-advisory-seams

Verifies wire-vs-document: header scope is exact and wired: covered crop passes, uncovered crop is refused; removed residue forfeits the credit; returned matches the live path; dry grain reads zero risk; warm wet holding reads positive...

Covers [[tests/unit/consequence-advisory-seams.test.ts]] with 8 tests.

## consequence-counterfactual-scaffolding

Verifies F-CE-04 frost-pocket delta scaffolding (pure, no providers): early advantage prices in integer cents; no advantage (or forfeited escape) prices zero, never negative; shares clamp explicitly and inputs validate.

Covers [[tests/unit/consequence-counterfactual-scaffolding.test.ts]] with 6 tests.

## consequence-economics-calibration

Verifies F-CORN-04/F-SOY-02/F-OATS-04 economic calibration tripwire: catalog spot bases and ceilings are the pinned provisional estimates; nitrogen references pin the fertilizer-need inputs, not total demand; provisional valuation rates...

Covers [[tests/unit/consequence-economics-calibration.test.ts]] with 4 tests.

## consequence-sorghum-hedge

Verifies F-SOR-03 sorghum hot-dry hedge tripwire: sorghum keeps its explicit shallow Ky entry, not a fallback; sorghum loss is flatter than corn on the same hot-dry deficit; irrigated stands read zero loss on both crops (no fallback...

Covers [[tests/unit/consequence-sorghum-hedge.test.ts]] with 4 tests.

## contractfixes-consultation

Verifies contractfixes: agronomist conflict and second opinion: a conflicted agronomist can give executable advice; second opinion clears the spray hold; apply_advice turns a resolved nutrition reply into ration/mineral state without...

Covers [[tests/unit/contractfixes-consultation.test.ts]] with 5 tests.

## contractfixes-contractors

Verifies contractfixes: contractor booking safety: fractional acres are rejected at the hire boundary with no booking; an immature booked harvest defers without charging the full cost; a booked spray with no matching spray_field applies...

Covers [[tests/unit/contractfixes-contractors.test.ts]] with 7 tests.

## contractfixes-info

Verifies contractfixes: paid weather forecast: topic=weather returns a seeded forecast, never a cash balance; purchased fidelity narrows the published forecast band; an unsupported topic is rejected before a fee is charged.

Covers [[tests/unit/contractfixes-info.test.ts]] with 6 tests.

## contractfixes-insurance

Verifies contractfixes: insurance notices and indemnities: a repeated crop-loss report is ALREADY_FILED and leaves one notice; a backdated report date is rejected before any claim state is written; a prevented-planting event can pay...

Covers [[tests/unit/contractfixes-insurance.test.ts]] with 4 tests.

## contractmarket-fixes-buyer-standing

Verifies EB-03 named buyer contact shares the elevator standing authority: the staff id resolves to the elevator standing key; a real elevator sale moves the named contact standing with it; a negotiation settled through the staff id...

Covers [[tests/unit/contractmarket-fixes-buyer-standing.test.ts]] with 5 tests.

## contractmarket-fixes-elevator-slots

Verifies EB-05 farm and NPC reservations share one elevator slot: NPC occupancy reduces the farm allowance and a booking is visible; an overbooked day returns SLOT_FULL with a next available day; a farm reservation survives the daily...

Covers [[tests/unit/contractmarket-fixes-elevator-slots.test.ts]] with 5 tests.

## contractmarket-fixes-settlement-ticket

Verifies EB-02 settlement ticket is reconciled, persisted and replay-guarded: posted cash equals the ticket net and the receipt is one persisted row; replaying the real ticket id credits nothing and keeps state unchanged; a fabricated...

Covers [[tests/unit/contractmarket-fixes-settlement-ticket.test.ts]] with 8 tests.

## counterfactual-harness

Verifies counterfactual lens harness: publishes one unique spec for every audit lens; falls back to the published seed when audited economics clear none; proves a positive priced delta for every lens on the fixed seed.

Covers [[tests/unit/counterfactual-harness.test.ts]] with 10 tests.

## crop-fixes-verification

Verifies CM-01 soil-service credit is posted once from the catalog: termination posts one balanced acres x 5000 entry and feeds scoring once; a grown cover supplies the 38 lb/ac credit; a fresh stand supplies none; the market Night pass...

Covers [[tests/unit/crop-fixes-verification.test.ts]] with 12 tests.

## crossfixes-codes-schema

Verifies crossfix result codes: codes emitted by other waves are registered as domain refusals; every literal code emitted by tools stays on the registered seam; water and beneficial tools publish the handler aliases.

Covers [[tests/unit/crossfixes-codes-schema.test.ts]] with 4 tests.

## crossfixes-invariants

Verifies crossfix drainage invariants: a published design and trafficability gain pass the full hub; unbounded drains and phantom gains are rejected at the boundary; bounded history and dated graded lots are accepted.

Covers [[tests/unit/crossfixes-invariants.test.ts]] with 4 tests.

## crossfixes-observation

Verifies crossfix static catalogues: wildlife and beneficial catalogues are published at the top level; solarMjToday matches the regime-adjusted settlement signal; field water budget publishes drought cut, tariff and remaining litres.

Covers [[tests/unit/crossfixes-observation.test.ts]] with 8 tests.

## crossfixes-scoring-scheduler

Verifies crossfix infrastructure NAV bucket: registration is valued once and a failure writes NAV down once; a farm without the seam stays exactly neutral; published net labour saving reduces the daily overhead reserve.

Covers [[tests/unit/crossfixes-scoring-scheduler.test.ts]] with 4 tests.

## enabling-tool-integrity

Verifies tool reference parsing: splits an embedded action from the tool name; validates a bare tool with a separate action hint; rejects empty and unregistered tools.

Covers [[tests/unit/enabling-tool-integrity.test.ts]] with 10 tests.

## equipfixes-dairy

Verifies equipfixes: milking is a machine-bound, wearing operation: collect refuses a dairy herd with no parlor; collect advances parlor hours, wear and resale; a grounded parlor cannot milk.

Covers [[tests/unit/equipfixes-dairy.test.ts]] with 6 tests.

## equipfixes-gates

Verifies equipfixes: free condition/NAV mint is closed: calibrate_equipment without a kind is rejected and changes no value; repeated no-kind calls across rounds cannot inflate NAV; till needs the plow and a 150 hp power unit.

Covers [[tests/unit/equipfixes-gates.test.ts]] with 9 tests.

## equipfixes-machinery

Verifies equipfixes: implement wear follows the working machine: a spray order wears the attached sprayer, not only the tractor; cold exposure stamps condition and resale through one canonical write; the advertised preview equals the...

Covers [[tests/unit/equipfixes-machinery.test.ts]] with 10 tests.

## equipfixes-settlement

Verifies equipfixes: overdue calibration changes the stand, not just a notice: an overdue planter lowers population and quality against a calibrated one; a second completion is a no-op with no duplicate lot, fee or ticket; a bare bale...

Covers [[tests/unit/equipfixes-settlement.test.ts]] with 3 tests.

## fail-closed-evidence

Verifies A10 fail-closed evidence gates: a failed-audit suspension is published and reinstatable in-season; a granted appeal clears the residual reputation violations; settle_elevator without a lot is preview-only and never posts cash.

Covers [[tests/unit/fail-closed-evidence.test.ts]] with 7 tests.

## final-assets-infrastructure

Verifies final assets: drainage service derate: a failed ditch persists a derate into the tile coefficient and repair restores it; culvert, lane and field-entrance failures also derate drainage; failed fence/gate raise realized theft...

Covers [[tests/unit/final-assets-infrastructure.test.ts]] with 7 tests.

## final-assets-land

Verifies final assets: land prompt notes match live source: no land prompt still calls pending renegotiations or notice helpers dead; the exported schema requires one id alias and rejects an empty call; the handler resolves the...

Covers [[tests/unit/final-assets-land.test.ts]] with 3 tests.

## final-assets-perennial

Verifies final assets: fast-bearing provisional provenance: the constant is registered in both provenance registers; a harvested FRUIT lot and its sale disclose the provisional basis; the factor is live for a block-only field and...

Covers [[tests/unit/final-assets-perennial.test.ts]] with 8 tests.

## final-assets-water

Verifies final assets: shared irrigation order gates: the sensor advice path refuses a field with no water right; the same gates reject a saturated field at order time; a home-yard domestic well matches the catalog baseline.

Covers [[tests/unit/final-assets-water.test.ts]] with 10 tests.

## final-bio-animals

Verifies final biofix: advisory mortality and reproduction authority: survivorsAfterDays uses the calibrated baseline and is documented advisory; advanceReproduction projects the sow curve but is not the live breeding path; every...

Covers [[tests/unit/final-bio-animals.test.ts]] with 3 tests.

## final-bio-crops

Verifies final biofix: crusting alias delegates to the live curve: stand survival is the complement of the calibrated emergence loss; published crop prompts label the helper a deprecated advisory alias; pod fill, pod-fill and pod_fill...

Covers [[tests/unit/final-bio-crops.test.ts]] with 5 tests.

## final-bio-weeds

Verifies final biofix: weed seedbank advisory surface: projection is advisory and get_field_status exposes the same trajectory without mutating state; seedbank, resistance and carryover produce enabling alerts in observation; no...

Covers [[tests/unit/final-bio-weeds.test.ts]] with 6 tests.

## final-cross-codes-schema

Verifies final-cross result codes: newly emitted codes are registered as domain refusals; every literal code emitted under tools is registered; finance, land, advice, community and perennial aliases are published.

Covers [[tests/unit/final-cross-codes-schema.test.ts]] with 5 tests.

## final-cross-dispatcher-lenses

Verifies final-cross reflection gating: only tools the registry marks read-only enter reflection; persona lenses are registered with priced seams; paid-weather, veterinarian and weed-care lenses produce priced deltas.

Covers [[tests/unit/final-cross-dispatcher-lenses.test.ts]] with 3 tests.

## final-cross-observation

Verifies final-cross field alerts: weed, carryover, pest and amendment alerts name an enabling tool; manure and waste notice codes resolve to registered tools; a field observation publishes the perennial block and next care tool.

Covers [[tests/unit/final-cross-observation.test.ts]] with 7 tests.

## final-equip-grain-truck

Verifies each buyer owns a receiving key and capacity: canonical destinations preserve distinct buyers; processor and elevator capacities come from distinct receiving bands; a booked elevator day leaves processor capacity untouched and...

Covers [[tests/unit/final-equip-grain-truck.test.ts]] with 6 tests.

## final-equip-mulcher-baler

Verifies standing cash crops cannot be silently terminated: a corn stand is refused with NOT_A_COVER and no work order; a cover stand is still terminable; sub-grounded condition returns 0, the grounded band keeps 0.8.

Covers [[tests/unit/final-equip-mulcher-baler.test.ts]] with 4 tests.

## final-equip-potato

Verifies partial potato fields can be booked: a 5-of-10-acre lift books only the requested acres and is marked partial; zero and over-field acres are refused without a work order; a posted offer with no machine work is refused with...

Covers [[tests/unit/final-equip-potato.test.ts]] with 4 tests.

## final-equip-skidloader

Verifies construct condition gain is engine-authoritative: a caller gain of 100 is echoed as ignored and the effect stores 10; no caller gain still stores the published 10-point gain; a bucket-scoped job refuses a bare skid loader.

Covers [[tests/unit/final-equip-skidloader.test.ts]] with 5 tests.

## final-pest-economy

Verifies final pest: one profile authority for scouting and settlement: entity-specific profiles resolve from state-derived crop and stage; provisional potato diseases stay out of settlement but remain scoutable; susceptible stages gate...

Covers [[tests/unit/final-pest-economy.test.ts]] with 8 tests.

## final-pest-inputs

Verifies final inputs: biochar keeps its authored duration: durationDays survives the capped expiry stamp; the same application on the same stamp is idempotent; stacking a third active application books the published waste penalty.

Covers [[tests/unit/final-pest-inputs.test.ts]] with 8 tests.

## final-pest-manure-waste

Verifies final manure: compost windrow identity and turn/cure labour: a windrow carries feedstock identity and books turn then cure hours; collection and containment debit the published waste duty costs; status discloses the next due...

Covers [[tests/unit/final-pest-manure-waste.test.ts]] with 4 tests.

## final-workers-advice

Verifies final-workers: captured fidelity survives Night delivery: delivered error band uses the captured fidelity, not the default 1; two concurrent reads resolve independently by signalRef; oldest delivered signals are evicted at the...

Covers [[tests/unit/final-workers-advice.test.ts]] with 6 tests.

## final-workers-workers

Verifies final-workers: input supplier standing is live on both sides: availability and unit price derive from the persisted supplier score; one settled order credits and one cancellation docks exactly once; the opening lease, resolver,...

Covers [[tests/unit/final-workers-workers.test.ts]] with 8 tests.

## helper-readout-wiring

Verifies cross-file helper readouts: record_ancillary_income reports remaining season headroom; get_imagery_status reports per-order days to expiry; observation exposes installed automation load and serviceable trucks.

Covers [[tests/unit/helper-readout-wiring.test.ts]] with 6 tests.

## land-fixes-zones-advisories

Verifies land fixes: zones and advisories: planned zones commit atomically with soils and histories; sampled zones build from catalog soil samples and reject bad acres; starting rent factor is published and matches the contracted total.

Covers [[tests/unit/land-fixes-zones-advisories.test.ts]] with 5 tests.

## microclimate-tails

Verifies microclimate catalog seeding: opening fields receive deterministic catalog profiles; a neutral profile keeps unprofiled weather behaviour; frost pocket and elevation shift field temperature in reachable bounds.

Covers [[tests/unit/microclimate-tails.test.ts]] with 10 tests.

## midfixes-bio-state

Verifies LH-13 — layer market weight reaches the published mature weight: a layer reaches 2.0 kg at day 126 and does not jump afterwards; engine housing caps and buy-side caps agree for every species.

Covers [[tests/unit/midfixes-bio-state.test.ts]] with 2 tests.

## midfixes-contract-advice

Verifies midfixes: advice request keys cover every topic: a repeated weather read is deduped and spends owner hours once; a different weather topic or day still books a fresh read; a 0c read succeeds on negative cash and still charges...

Covers [[tests/unit/midfixes-contract-advice.test.ts]] with 4 tests.

## midfixes-contract-capacity-programs

Verifies midfixes: contractor service discovery labels: every published service has a stable display label; a caller cannot self-attest a crop proof through the document tool; a recorded field event and filed acreage allow the crop proof.

Covers [[tests/unit/midfixes-contract-capacity-programs.test.ts]] with 3 tests.

## midfixes-contract-insurance

Verifies midfixes: crop policy status is a settlement gate: cancelling a crop policy blocks a later loss report without a charge; renewing restores coverage for the current crop year only; a duplicate crop policy id cannot be enrolled...

Covers [[tests/unit/midfixes-contract-insurance.test.ts]] with 3 tests.

## midfixes-cross-schema

Verifies cross-cutting required-argument alternatives: perform_species_chore requires a chore id at the schema boundary; manage_predation requires a control only for install, not for status; manage_consultation request requires...

Covers [[tests/unit/midfixes-cross-schema.test.ts]] with 7 tests.

## midfixes-equip-state

Verifies midfixes: lease machine ids come from the issued-id set: a caller-supplied machineId is ignored and disclosed; two leases with the same forged id still get distinct issued ids; a machine crossing below 40 condition pauses its...

Covers [[tests/unit/midfixes-equip-state.test.ts]] with 5 tests.

## midfixes-rest-beneficials

Verifies midfixes-rest: beneficial releases carry provisional provenance: every published organism maps to a registered provisional source; a released organism resolves its source row and stays observable.

Covers [[tests/unit/midfixes-rest-beneficials.test.ts]] with 2 tests.

## midfixes-rest-manure-power-waste

Verifies midfixes-rest: haul allowance resets with the crop year: the published cap applies per crop year, not to all retained hauls; capacity, cadence and compost alerts are actionable without decoding text; status publishes both the...

Covers [[tests/unit/midfixes-rest-manure-power-waste.test.ts]] with 6 tests.

## midfixes-wl-water

Verifies WF-13 — the canonical field water budget is published by status: get_field_status reports the state-backed water budget per field; a bare field is refused without a debit; a tender crop in forecast frost pays once and is...

Covers [[tests/unit/midfixes-wl-water.test.ts]] with 5 tests.

## midfixes-wl-workers-land

Verifies CF-04 — get_reputation publishes the applied neighbour terms multiplier: the published multiplier matches the neighbour standing actually used; the compliance schedule follow-up does not double-charge the score; a different...

Covers [[tests/unit/midfixes-wl-workers-land.test.ts]] with 4 tests.

## narrow-seams

Verifies processor payout uses the transport settlement multiplier: send_to_processing pays from the derived processor transport outcome; send_to_processing honors transport inputs and rejects unsafe journeys; a warm bin grades sample...

Covers [[tests/unit/narrow-seams.test.ts]] with 5 tests.

## observation-completeness-sales

Verifies sales observation completeness: saleable lots expose the authoritative spot quote and lot provenance; publishes forward-contract fee bands, default markers and appeal evidence; publishes a single buyer-terms accessor with...

Covers [[tests/unit/observation-completeness-sales.test.ts]] with 9 tests.

## observation-completeness

Verifies field observation completeness: publishes texture-derived water properties from the live soil profile; publishes daily nitrogen process flux from settled soil pools; publishes target population alongside emerged plants and...

Covers [[tests/unit/observation-completeness.test.ts]] with 10 tests.

## p2-environmental-observability

Verifies E03 named derived observation fields: publishes nectarWindow from the persisted forage cut day; reports no cut blackout when no forage cut is persisted; publishes vernalization hours and shortfall from stand state.

Covers [[tests/unit/p2-environmental-observability.test.ts]] with 10 tests.

## physiology-tails

Verifies livestock cold and water discipline: bedding dry window has one published basis; careful bedding beats a shortfall for a ruminant at the same weather; one heating authority honours herd, housing and water-ops levers.

Covers [[tests/unit/physiology-tails.test.ts]] with 12 tests.

## reachable-thresholds

Verifies reachable wired physics thresholds: hail swath placement diverges two seeded fields across the kill gate; grid swath centre follows the published wind direction; dynamic wetness fires denitrification and graded waterlogging.

Covers [[tests/unit/reachable-thresholds.test.ts]] with 10 tests.

## sales-readiness-certification-premium

Verifies certification-premium sales-readiness fixes: corroborated field work, observable certification status and channel gates, recorded audit passes, owed records on suspended claims, and suspension notices.

Covers [[tests/unit/sales-readiness-certification-premium.test.ts]] with 8 tests.

## sales-tails-contracts

Verifies sales tails: contract variants: moisture-rejected bushels are excused, not defaulted; settlement receipts expose priced fee bands; force-majeure relief posts a priced reconciliation.

Covers [[tests/unit/sales-tails-contracts.test.ts]] with 3 tests.

## sales-tails-coop

Verifies sales tails: co-op and direct standing: direct standing comes from real delivery outcomes; co-op delivery credits patronage and raises delivery standing; co-op delivery rejects oversized lots and missing membership.

Covers [[tests/unit/sales-tails-coop.test.ts]] with 4 tests.

## sales-tails-delivery

Verifies sales tails: delivery enforcement: a caller cannot opt out of the engine delivery mandate; an undelivered lot cannot be sold even with enforceDelivery:false; the same seeded lot settles once it is physically at the elevator.

Covers [[tests/unit/sales-tails-delivery.test.ts]] with 5 tests.

## sales-tails-energy

Verifies sales tails: energy and byproducts: a standalone surplus path is capacity-bound and grid-gated; export settlement uses catalog prices instead of caller marks; weather seed dependency is published from run config.

Covers [[tests/unit/sales-tails-energy.test.ts]] with 5 tests.

## sales-tails-ranking

Verifies sales tails: buyer ranking: catalog premium terms are derived from engine state; state-backed basis can flip the ranked winner; premium direct channels enter only when their gates pass.

Covers [[tests/unit/sales-tails-ranking.test.ts]] with 4 tests.

## sell-spot-unknown-lot

Verifies sell_spot lot identity: an unknown named lot is refused with unchanged cash and inventory; the real lot still sells by id.

Covers [[tests/unit/sell-spot-unknown-lot.test.ts]] with 2 tests.

## tool-discovery

Verifies tool discovery registry: all discovery tools are registered exactly once; discovery tools are read-only and phase-agnostic; read-only quote tools do not mutate state.

Covers [[tests/unit/tool-discovery.test.ts]] with 3 tests.

## tool-schema-parity

Verifies tool schema parity: generated schemas expose the audited arguments their handlers read; required audited arguments validate at dispatch; audited boolean and numeric arguments are typed.

Covers [[tests/unit/tool-schema-parity.test.ts]] with 7 tests.

## v6-counterfactual-docs

Verifies v6 fish catalog authority: publishes the fish price from the catalog, not the engine fallback; registers twenty-four distinct lanes outside the published 120-lens set; labels advisory-only lanes as priced proxies.

Covers [[tests/unit/v6-counterfactual-docs.test.ts]] with 5 tests.

## v6-crop-physics

Verifies V6 crop physics remediation: grows the weed seedbank per day rather than per tick; treats a weed pass as fresh only inside its completed-clock window; recomputes trafficability from live WFPS.

Covers [[tests/unit/v6-crop-physics.test.ts]] with 21 tests.

## v6-domain-night

Verifies v6 domain Night wiring: drainage and waste inspection effects run in the canonical Night pass; paired disposal clear and unique notice ids are single authorities; leased fields are rejected with FIELD_NOT_OWNED and buy_land.

Covers [[tests/unit/v6-domain-night.test.ts]] with 16 tests.

## v6-finance-lease-insurance

Verifies v6 finance/lease/insurance guards: crop-share settlement requires a real lot and ignores caller bushels/price; lease notice day comes from the clock, never the caller; crop-loss documents are derived from state filings.

Covers [[tests/unit/v6-finance-lease-insurance.test.ts]] with 10 tests.

## v6-livestock-physiology

Verifies dairy acquisition and cooler capacity: seeds a bounded lactation day only for lactating dairy purchases; serviced cooler reaches the ambient heat load a hot day demands; dystocia uses a catalog birth-weight default when no sire...

Covers [[tests/unit/v6-livestock-physiology.test.ts]] with 17 tests.

## v6-livestock-sales

Verifies one-writer herd value removal: writes value down proportionally and zero at zero head; updates batch and cohort counts with the remaining head; retains purchase identity beyond the ledger cap.

Covers [[tests/unit/v6-livestock-sales.test.ts]] with 21 tests.

## v6-markets-storage

Verifies food-safety residue replay: draw is stable across days and persisted outcomes replay unchanged; blends persisted delivery standing into one priced score; enforces the blacklist on the spot sale outlet.

Covers [[tests/unit/v6-markets-storage.test.ts]] with 13 tests.

## v6-night-scheduler

Verifies v6 night scheduler regressions: crop settlement failure is terminal-safe with one notice; shared machine gate refuses an incapable harvest header; night composer settles bookings, chores and the payroll notice.

Covers [[tests/unit/v6-night-scheduler.test.ts]] with 4 tests.

## v6-observation-schema

Verifies v6 NAV breakdown completeness: exposes both bases with named buckets that reconcile; installed registry names reject phantom references and keep canonical ones; notice enabling tools resolve to registered tools.

Covers [[tests/unit/v6-observation-schema.test.ts]] with 15 tests.

## v6-workforce-compliance

Verifies v6 delegation, capacity and conduct: re-delegation is idempotent and notice ids stay unique; foreman rejection names promote_worker for an existing hand; performance readouts carry conduct and coaching counters.

Covers [[tests/unit/v6-workforce-compliance.test.ts]] with 18 tests.

## w1-buy-livestock

Verifies w1 buy_livestock purchase defaults and starter reserves: an age-less adult cow carries no inferred age; 20 bought sheep retain at least 18 head after two days; the purchase birth-date clamp still holds at day one.

Covers [[tests/unit/w1-buy-livestock.test.ts]] with 3 tests.

## w1-harvest-logistics

Verifies bookCustomCrew input validation: invalid startDay and days are rejected without state corruption; a rejected booking leaves the run advancing cleanly; non-finite and sub-1 capacities are rejected without state corruption.

Covers [[tests/unit/w1-harvest-logistics.test.ts]] with 5 tests.

## w1-honey-pollination

Verifies W1 honey pollination settlement invariants: no delivery posts the booking fee and passes state invariants; a delivered contract settles with the fee factor and passes state invariants.

Covers [[tests/unit/w1-honey-pollination.test.ts]] with 2 tests.

## w1-input-market

Verifies get_input_market is state-grounded: caller-supplied price and stock arguments are ignored; a priced catalog product keeps its catalog price and supplier; indexed quotes disclose the applied macro terms.

Covers [[tests/unit/w1-input-market.test.ts]] with 8 tests.

## w1-inputs-validation

Verifies w1 input validation: invalid refuge bounds are rejected without throwing; neutral rationing short fill emits an ETA-revision notice naming no shock; a rationed order still emits an ETA revision naming the shock.

Covers [[tests/unit/w1-inputs-validation.test.ts]] with 3 tests.

## w1-routine-skill

Verifies routine procedure operator skill comes from state: a low-skill operator is refused; caller skill cannot override the operator skill gate; an unattended procedure uses the named owner skill.

Covers [[tests/unit/w1-routine-skill.test.ts]] with 5 tests.

## w1-run-config-detail

Verifies single mode run config: spatial defaults and cellM; livestock detail defaults to individual; resolveRunConfig always resolves the single realism mode; explicit default spatial flags are opening-hash neutral.

Covers [[tests/unit/w1-run-config-detail.test.ts]] with 10 tests.

## w2-finance

Verifies w2 finance: LE-03: an oversized commercial loan is capped by a finite maxCents; LM-8: the projected balance discloses a payables-only basis; LM-12: credit status is seeded from state, overrides only under whatIf.

Covers [[tests/unit/w2-finance.test.ts]] with 6 tests.

## w2-harvest

Verifies W2 harvest regressions: N-01 a header/crop mismatch docks the lot instead of rejecting it; N-02 a rock trap protects the machine and the ledger; D-02 calibrated corn drydown and soybean EMC drive field moisture.

Covers [[tests/unit/w2-harvest.test.ts]] with 4 tests.

## w2-health

Verifies livestock disease vaccination coverage: a matching live dose grants coverage scaled by efficacy; expired doses lapse only at the year boundary; irrelevant and expired records do not zero the infection risk.

Covers [[tests/unit/w2-health.test.ts]] with 9 tests.

## w2-nutrition

Verifies w2 nutrition regressions: low feed cover triggers a reserve alert; covered herds do not; frozen water and falling condition raise their own reserve alerts; copper risk is a provisional bounded band consistent with the poisoning...

Covers [[tests/unit/w2-nutrition.test.ts]] with 7 tests.

## w2-processing

Verifies DCR-08: shared cull settlement seam: auction sale publishes the same fee and spread as the seam; two outlets using the seam report identical fee and spread; capacity scales to herd scale instead of the fixed default.

Covers [[tests/unit/w2-processing.test.ts]] with 11 tests.

## w2-sale-gates

Verifies shared livestock sale gate: published codes and certificate lookup are deterministic; a clean herd clears the gate on every outlet; arrival standstill blocks cull, processing and product sale.

Covers [[tests/unit/w2-sale-gates.test.ts]] with 6 tests.

## w2-soil-timing

Verifies continuous-corn harvest ceiling: each consecutive corn season lowers harvested yield; non-corn crops and legacy callers keep the unpriced yield; an intervening crop resets the consecutive-corn count.

Covers [[tests/unit/w2-soil-timing.test.ts]] with 9 tests.

## w2-spray

Verifies w2 per-mode resistance gate: same-mode streak compounds while rotating modes stays clean; gate blocks the streak and admits the rotation; scouting advice mirrors the same resistance decision.

Covers [[tests/unit/w2-spray.test.ts]] with 6 tests.

## w2-tick

Verifies w2 live-tick wiring: a starved herd loses more head than a fed herd; healthPct changes tick mortality with feed and water held equal; death notices are neither duplicated nor missing.

Covers [[tests/unit/w2-tick.test.ts]] with 4 tests.

## w3-apiary

Verifies W3 apiary water reserve (HF-7): an empty reserve applies health/nectar stress; a full reserve does not; the daily system debits water, health and honey together; books the deterministic haul charge through the shared cash ledger.

Covers [[tests/unit/w3-apiary.test.ts]] with 12 tests.

## w3-fuel

Verifies one shared macro/shock-aware diesel quote: uses the catalog base instead of the hardcoded 120c/L fallback; applies the fuel supply-shock multiplier to the catalog base; applies the commodity macro leg through the diesel price...

Covers [[tests/unit/w3-fuel.test.ts]] with 12 tests.

## w3-land-water

Verifies CL-01/CL-04/CL-06/CL-07 land enterprises: status view publishes bands, valid kinds and a clawback preview; NAV bucket exposes a haircut key and the contract value; opportunity relevance is nonzero before any enrollment.

Covers [[tests/unit/w3-land-water.test.ts]] with 10 tests.

## w3-observation

Verifies notice enabling tools: FSA, climate, storage and lender codes name a next tool; unknown codes stay passive; program, ecosystem, transition, lender and auction deadlines carry daysUntil and tools.

Covers [[tests/unit/w3-observation.test.ts]] with 9 tests.

## w3-power

Verifies w3 power and automation: RP-10: a carried outage night posts generator fuel to utilities/cash; RP-10: no fuel cost is posted when the generator does not carry load; S4: autoResumeDecision and the night helper share one cancel...

Covers [[tests/unit/w3-power.test.ts]] with 6 tests.

## w3-read-tools

Verifies w3 read tools: all new read tools are registered; get_crop_protection_label publishes labels, stage ladder and REI modes; recommend_lime derives tons/acre from state pH without mutating.

Covers [[tests/unit/w3-read-tools.test.ts]] with 11 tests.

## w3-runner

Verifies W3 runner regressions: NEW-V3-2: three informational reflection reads do not close reflection; NEW-3: get_observation carries rounds from telemetry; NEW-4: disabled external labor returns a strategy-specific code.

Covers [[tests/unit/w3-runner.test.ts]] with 6 tests.

## w3-schema

Verifies v4 schema-arg cluster parity: required handler args are advertised by every touched tool; manage_livestock fallback keys exclude the caller skill override; structured and scalar args carry typed schema fragments.

Covers [[tests/unit/w3-schema.test.ts]] with 5 tests.

## w4-care

Verifies W4 herd-work completion gates: scheduled ordinal gates weigh, trim and drench completions; published hours are budgeted against phase capacity; a drench product is checked against species treatment rules.

Covers [[tests/unit/w4-care.test.ts]] with 11 tests.

## w4-genetics

Verifies BG-04 pedigree-backed mating recommendations: get_genetics builds candidates from the ledger and uses pedigree inbreeding; a caller-supplied inbreedingPct cannot override ledger pedigree; calveAnimals expresses ledger parent...

Covers [[tests/unit/w4-genetics.test.ts]] with 9 tests.

## w4-inputs

Verifies w4 real seed inventory gates plant orders: an active plant order with no real seed is refused with an enabling tool; a matching lot is consumed once and cannot be consumed twice; a refuge requirement with no persisted acres is...

Covers [[tests/unit/w4-inputs.test.ts]] with 13 tests.

## w4-marketing

Verifies wave 4 force-majeure and cancellation accounting: a granted claim writes relieved without a fictional delivery; cancelling writes cancelled instead of an unmarker default; supply shocks are published as input-cost context only.

Covers [[tests/unit/w4-marketing.test.ts]] with 10 tests.

## w4-poultry

Verifies CF-18: registering a mature flock seeds a laying batch: a registered opening flock keeps a live laying batch and lay multiplier; registration remains single-shot; a collection books accrued dozens without minting egg units.

Covers [[tests/unit/w4-poultry.test.ts]] with 12 tests.

## w4-records

Verifies wave 4 auto-recorded work orders: completion files one machine entry carrying the work-order id; completed recordable work closes its own gap without an agent filing; an empty log is a priced missing-record finding.

Covers [[tests/unit/w4-records.test.ts]] with 8 tests.

## w4-scoring

Verifies capital gains ledger account: has a stable id and is present in a fresh ledger; posts a balanced gain that flows into profit; land-enterprise payment is exposed once, through cash only.

Covers [[tests/unit/w4-scoring.test.ts]] with 8 tests.

## w4-storage-tools

Verifies D-03/D-08: storage status read publishes mycotoxin risk: a warm wet lot is published as heating with sample-grade suspicion; an unknown lot id is a validation result, not a harness fault; storing a wet lot starts the...

Covers [[tests/unit/w4-storage-tools.test.ts]] with 8 tests.

## w4-workorders

Verifies W4 work-order planning seams: planting windows expose canonical run days and actionable deadlines; plant orders stamp quality and intended day, and block zero quality for any crop; settlement consumes the booked seed quality...

Covers [[tests/unit/w4-workorders.test.ts]] with 13 tests.

## water-fixes-drought-acquisition

Verifies WF-01 drought acquisition: a high-severity drought rejects the surface right without touching state; with no drought the surface right buys at catalog capacity 315 LPM; the engine refuses to persist a zero-capacity well.

Covers [[tests/unit/water-fixes-drought-acquisition.test.ts]] with 6 tests.

## water-fixes-setback-tile

Verifies WF-02 setback visibility: missing distances surface a setback_unknown warning; a measured ditch distance still breaches and routes the warning; an unbounded coefficient is rejected before any cash or drainage write.

Covers [[tests/unit/water-fixes-setback-tile.test.ts]] with 6 tests.

## water-fixes-tariff-observation

Verifies WF-06 one tariff authority: the purchase persists the catalog tariff and settlement posts it; an over-limit pass is refused at order time under drought; a completion clamp is disclosed with a named notice.

Covers [[tests/unit/water-fixes-tariff-observation.test.ts]] with 5 tests.

## water-fixes-winterisation

Verifies WF-04 priced winterisation: the published fee posts once and the field stands down; a second call cannot charge a field already winterised by the scheduler; manage_water_ops winterise delegates to the priced authority.

Covers [[tests/unit/water-fixes-winterisation.test.ts]] with 5 tests.

## wire-canonical-helpers

Verifies canonical helper wiring: grade discount helper is the one canonical table authority; metered drying fuel flows through the single calibrated accessor; scouting truth reads persisted infection pressure.

Covers [[tests/unit/wire-canonical-helpers.test.ts]] with 10 tests.

## workerfixes-community

Verifies deduped equipment share (NF-01 / NF-04): a caller fee cannot mint cash and a machine loan is persisted and closed; fractional quantities are rejected before any write; an over-cap donation names the next window and leaves state...

Covers [[tests/unit/workerfixes-community.test.ts]] with 7 tests.

## workerfixes-fatigue-specialty

Verifies deduped fatigue cycle (FW-02 field, FW-07, FW-09): chore fatigue uses the published 8-hour threshold; an idle rested night sheds the published fatigue points; a night chore charges the worker, not the owner capability seam.

Covers [[tests/unit/workerfixes-fatigue-specialty.test.ts]] with 10 tests.

## workerfixes-hire-delegation

Verifies deduped role wage bands (FW-01 field, LW-01, LOG-003, EO-01): each role is bounded by its own catalog band; exam credentials cannot be declared at hire; a caller CDL radius is ignored rather than persisted.

Covers [[tests/unit/workerfixes-hire-delegation.test.ts]] with 10 tests.

## upkeep-accrual-cap

Verifies deferred-upkeep accrual keeps its annual cap as a non-shrinking high-water mark: the stored cap keeps accruing after the debt load falls, while a constant debt load stops exactly at the cap.

Covers [[tests/unit/upkeep-accrual-cap.test.ts]] with 2 tests.

## waste-collection-year-aware

Verifies waste collection due/missed reads stay year-aware across a rollover: comparisons use absolute run days, a pre-rollover miss raises one deduplicated notice, the due day is not a miss, and a fresh pickup clears the clock.

Covers [[tests/unit/waste-collection-year-aware.test.ts]] with 5 tests.

## waste-spill-liability-accrual

Verifies spill liability accrues its capped remainder across Nights without re-charging past the liability, and that containment stops accrual while keeping prior postings.

Covers [[tests/unit/waste-spill-liability-accrual.test.ts]] with 2 tests.

## wave2-scheduler-rotation

Verifies wave-2 scheduler and rotation regressions: parlor hours apportion to the phase window, a paused follower stays held by an open plow obligation, the sales preview shares one grain temperature, and rotation penalties reach stand quality once.

Covers [[tests/unit/wave2-scheduler-rotation.test.ts]] with 5 tests.

## agent-readiness-v6-perennial-orchard-farmer

Verifies the v6 perennial orchard/vineyard regressions: block affordability and partial acres, care-window alerts, live disease and skipped-year writers, horizon arithmetic and the nine-tool registry surface.

Covers [[tests/unit/agent-readiness-v6-perennial-orchard-farmer.test.ts]] with 12 tests.

## agent-readiness-v6-three-enterprise-shared-capacity-farmer

Verifies the v6 three-enterprise shared-capacity regressions: one state-derived crew authority, per-enterprise ledger cost allocation, a single phase crew pool across work orders and musters, direct dairy/apiary chores in that pool, publicly addressable enterprise fairness buckets, and greenhouse/cooler energy gated by the shared power budget.

Covers [[tests/unit/agent-readiness-v6-three-enterprise-shared-capacity-farmer.test.ts]] with 12 tests.
