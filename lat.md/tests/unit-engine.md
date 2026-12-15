---
lat:
  require-code-mention: true
---
# Engine unit tests

Unit tests for engine systems: agronomy, livestock, finance, markets, spatial behavior, scheduling, compliance, and state.

## direct harvest completion precondition

Verifies direct harvest completion: `applyHarvestCompletion` throws a `TypeError` when a work order's acreage disagrees with its field before any state changes.

Covers [[tests/unit/engine/crop-completion.test.ts]] with 1 test.

[[src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion]] re-checks operation, acreage and crop identity at the symbol boundary; see [[crop-operations#Operation handlers]].

## direct harvest completion paths

Verifies direct harvest completion paths: cover stands terminate without a grain lot, while mature corn settles into one graded lot with new ledger postings.

Covers [[tests/unit/engine/crop-completion.test.ts]] with 1 test.

The direct call pins both branches of [[src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion]] with seed `'1'`, matching the behavior exercised through [[src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion]].

## spatial weather and climate regimes

Verifies spatial weather and climate regimes: field microclimate makes low pockets colder and wetter than ridges; field offsets conserve the regional mean in expectation.

Covers [[tests/unit/engine/agronomy-environment-depth.test.ts]] with 6 tests.

## pest and disease epidemiology

Verifies pest and disease epidemiology: degree days cap at the upper temperature and wetness follows rain; disease pressure climbs with degree days, wetness and inoculum.

Covers [[tests/unit/engine/agronomy-environment-depth.test.ts]] with 3 tests.

## planter depth, population and replant economics

Verifies planter depth, population and replant economics: planter depth and population respond around their optima; replanting needs enough season and must beat its cost.

Covers [[tests/unit/engine/agronomy-environment-depth.test.ts]] with 3 tests.

## tile drainage, blowouts and waterways

Verifies tile drainage, blowouts and waterways: degraded and blown tile drains less than healthy tile; blowout probability and repair flows are ordered.

Covers [[tests/unit/engine/agronomy-environment-depth.test.ts]] with 3 tests.

## rotation, field history and specialty quality

Verifies rotation, field history and specialty quality: pathogen pressure and interval inoculum rise with tight rotations; field history exposes sequence, diversity and acceptance reasons.

Covers [[tests/unit/engine/agronomy-environment-depth.test.ts]] with 3 tests.

## management zones and variable-rate prescriptions

Verifies management zones and variable-rate prescriptions: zones split by soil test and prescriptions aggregate by acres; zone yield potential weights by acres.

Covers [[tests/unit/engine/agronomy-environment-depth.test.ts]] with 2 tests.

## crop, variety and water catalogs

Verifies crop, variety and water catalogs: catalog crops expose windows, specialty flags and yield bands; variety ordering and maturity tradeoffs are priced.

Covers [[tests/unit/engine/agronomy-environment-depth.test.ts]] with 3 tests.

## agronomy system

Verifies agronomy system: updates soil and accrues GDD over a tick; trafficability can change over days.

Covers [[tests/unit/engine/agronomy.test.ts]] with 9 tests.

## calibrated forage weather in the apiary tick

Verifies calibrated forage weather in the apiary tick: light rain no longer grounds every forager; driving rain still grounds the colony.

Covers [[tests/unit/engine/apiary-calibrated-forage.test.ts]] with 2 tests.

## apiary quality and economics

Verifies apiary quality and economics: honey grades respond to moisture, purity, crystallization and residue; extraction labour scales with honey volume and uses state-derived wages.

Covers [[tests/unit/engine/apiary-depth-e.test.ts]] with 6 tests.

## hive-move task shape

Verifies hive-move task shape: briefed moves record field, stand plan and water check; paid pollination without a stand plan is refused until briefed.

Covers [[tests/unit/engine/apiary-hive-management.test.ts]] with 3 tests.

## livestock-hive interaction

Verifies livestock-hive interaction: hives dumped on the stock route cost colony and herd health; stock-proof siting avoids the hazard.

Covers [[tests/unit/engine/apiary-hive-management.test.ts]] with 2 tests.

## extraction, storage and buyer capacity gates

Verifies extraction, storage and buyer capacity gates: a capacity-limited harvest succeeds once and same-day retries are non-mutating; booked extraction and storage clear the whole crop.

Covers [[tests/unit/engine/apiary-hive-management.test.ts]] with 4 tests.

## solo keeper apiary chore labor

Verifies a fit solo owner can cover apiary chores, while an injured owner or unavailable hired crew is blocked with the appropriate recovery action.

Covers [[tests/unit/engine/apiary-hive-management.test.ts]] with 3 tests.

## beekeeper and spray coordination fallout

Verifies beekeeper and spray coordination fallout: bloom drift damages the beekeeper relationship.

Covers [[tests/unit/engine/apiary-hive-management.test.ts]] with 1 test.

## forage linkage

Verifies forage linkage: colonies briefed onto bloom draw more nectar than dearth fields.

Covers [[tests/unit/engine/apiary-hive-management.test.ts]] with 1 test.

## forage cuts change nectar flow through the forage factor

Verifies forage cuts change nectar flow through the forage factor: a recent cut overrides the bloom bonus; old cuts regrow; mowing the flower strip starves colonies the uncut field feeds.

Covers [[tests/unit/engine/apiary-hive-management.test.ts]] with 2 tests.

## shearing is committable and rewarded

Verifies shearing is committable and rewarded: shearing banks wool and summer shearing relieves heat.

Covers [[tests/unit/engine/apiary-hive-management.test.ts]] with 1 test.

## pollination

Verifies pollination: counts each colony once, scaled by health; applies crop-specific coverage and sensitivity bounds.

Covers [[tests/unit/engine/bees.test.ts]] with 12 tests.

## C2-01 storm tile blowouts and repair

Verifies C2-01 storm tile blowouts and repair: a storm blows out a poor tile run, queues repair, and repair posts cash.

Covers [[tests/unit/engine/c2-wiring.test.ts]] with 1 test.

## C2-02 planter depth, target population and replant

Verifies C2-02 planter depth, target population and replant: shallow/deep planter depth and off-target population reduce yield potential; failed stands require an explicit replant decision and then replant.

Covers [[tests/unit/engine/c2-wiring.test.ts]] with 2 tests.

## C2-03 spray drift complaints from actual execution

Verifies C2-03 spray drift complaints from actual execution: downwind executed spray records a neighbour complaint and notice; upwind executed spray does not create a complaint.

Covers [[tests/unit/engine/c2-wiring.test.ts]] with 2 tests.

## C2-05 zone prescriptions feed fertilise_field

Verifies C2-05 zone prescriptions feed fertilise_field: omitted rate uses the acre-weighted prescription and marks lines applied.

Covers [[tests/unit/engine/c2-wiring.test.ts]] with 1 test.

## C2-06 climate regimes persist and roll into history

Verifies C2-06 climate regimes persist and roll into history: year one writes a regime, is stable within the year, and archives expiry; agronomy writes climate state from year one onward.

Covers [[tests/unit/engine/c2-wiring.test.ts]] with 2 tests.

## C2-04 variety ordering and strip-trial linkage

Verifies C2-04 variety ordering and strip-trial linkage: ordering a seed variety creates a variety-encoded lot and trial default; catalog variety ids can also be ordered and linked to a trial.

Covers [[tests/unit/engine/c2-wiring.test.ts]] with 2 tests.

## phase capacity tables against Plan 01 and 09

Verifies phase capacity tables against Plan 01 and 09: published phase windows and hours match the canonical table; crew, machine and truck hours scale with resource counts.

Covers [[tests/unit/engine/capacity-tables.test.ts]] with 4 tests.

## phase capacity

Verifies phase capacity: reports window, daylight, and resource hours; night has no field hours without lights.

Covers [[tests/unit/engine/capacity.test.ts]] with 5 tests.

## ticket booking: specified persists, blank books and runs

Verifies ticket booking: specified persists, blank books and runs: specified ticket persists every field on the effect; blank ticket books and runs: never refused, no ticket keys.

Covers [[tests/unit/engine/chunk-t10-ticket.test.ts]] with 3 tests.

## precision pays, vagueness costs (chore mirror, no second grader)

Verifies precision pays, vagueness costs (chore mirror, no second grader): specified + read-back beats blank on drift odds; instruction scoring mirrors the chore path (too_short + no_stop_rule).

Covers [[tests/unit/engine/chunk-t10-ticket.test.ts]] with 3 tests.

## stop rules bite via the existing complaint path

Verifies stop rules bite via the existing complaint path: worked-through wind breach records spray_drift and a complaint; clean weather returns the state untouched.

Covers [[tests/unit/engine/chunk-t10-ticket.test.ts]] with 2 tests.

## audit linkage: complete lifts, blank drags, cert core untouched

Verifies audit linkage: complete lifts, blank drags, cert core untouched: packet spray summary orders tickets; entries and ready never move.

Covers [[tests/unit/engine/chunk-t10-ticket.test.ts]] with 1 test.

## T11 hiring market: surge bands and pool sizes

Verifies T11 hiring market: surge bands and pool sizes: surge bands match the published crunch windows; pools tighten in the crunch: 12–16 off peak, 6–9 in peak.

Covers [[tests/unit/engine/chunk-t11-market.test.ts]] with 4 tests.

## T11 hire_worker: caps, bands and comp flag preserved

Verifies T11 hire_worker: caps, bands and comp flag preserved: default hire keeps the $50 base and covers comp; peak season surges the hiring cost by reliability.

Covers [[tests/unit/engine/chunk-t11-market.test.ts]] with 5 tests.

## T11 payroll deadline: late payroll compounds at Night

Verifies T11 payroll deadline: late payroll compounds at Night: penalty is zero on time and convex once overdue; wage bill ages past the deadline and finance compounds the fine.

Covers [[tests/unit/engine/chunk-t11-market.test.ts]] with 2 tests.

## T11 workers-comp: uncovered claims exceed premium on average

Verifies T11 workers-comp: uncovered claims exceed premium on average: claim schedule prices above a week of premium at every band; Night injury hook posts the claim line; bond and wages intact.

Covers [[tests/unit/engine/chunk-t11-market.test.ts]] with 2 tests.

## T11 four-posting separation with the reserve overtime line

Verifies T11 four-posting separation with the reserve overtime line: wages, penalties, comp claims and overtime are distinct lines.

Covers [[tests/unit/engine/chunk-t11-market.test.ts]] with 1 test.

## T2 slope coverage: no neutral fallback

Verifies T2 slope coverage: no neutral fallback: all 15 catalog crops resolve a timing slope; optimum prices 1.0; off-optimum discounts both sides, monotonically.

Covers [[tests/unit/engine/chunk-t2-windows.test.ts]] with 2 tests.

## T2 zone path: per-day pricing + warn-and-book

Verifies T2 zone path: per-day pricing + warn-and-book: all 15 crops price early/late through plantZone at neutral zone factor; zone factor and timing factor compose multiplicatively.

Covers [[tests/unit/engine/chunk-t2-windows.test.ts]] with 4 tests.

## T2 field path: per-day pricing + per-crop cold warning

Verifies T2 field path: per-day pricing + per-crop cold warning: off-optimum planting yields less via the shared completion path; cold warning fires at the per-crop gate, never blocks.

Covers [[tests/unit/engine/chunk-t2-windows.test.ts]] with 2 tests.

## T2 vernalization throttle (pinned, no refusal)

Verifies T2 vernalization throttle (pinned, no refusal): spring-planted winter wheat accrues less daily GDD than autumn-planted; non-vernal crops pass thermal GDD through untouched.

Covers [[tests/unit/engine/chunk-t2-windows.test.ts]] with 2 tests.

## T4 pure math: defaults preserve behavior, prep moves the number

Verifies T4 pure math: defaults preserve behavior, prep moves the number: wet-bin default multiplier is the legacy number; prepped bin spoils less; baited less still.

Covers [[tests/unit/engine/chunk-t4-binprep.test.ts]] with 6 tests.

## T4 prep_bin tool: one happy path, empty-ish gate, priced ritual

Verifies T4 prep_bin tool: one happy path, empty-ish gate, priced ritual: empty bin stamps the prep record and charges cash + hours; baited:false persists; non-empty bin is VALIDATION_ERROR, not judgment.

Covers [[tests/unit/engine/chunk-t4-binprep.test.ts]] with 3 tests.

## T4 invariants: prep fields optional, bounded, presence-agnostic

Verifies T4 invariants: prep fields optional, bounded, presence-agnostic: absent prep fields pass; partial/broken records throw.

Covers [[tests/unit/engine/chunk-t4-binprep.test.ts]] with 1 test.

## T4 live path: Night tick moves the prepped-vs-unprepped gap

Verifies T4 live path: Night tick moves the prepped-vs-unprepped gap: realism_v1 Night: prepped lot keeps more grain than unprepped; realism_v1 Night: decay vs flat paths split at boundary quantities.

Covers [[tests/unit/engine/chunk-t4-binprep.test.ts]] with 4 tests.

## T4 Night decay paths: wet-bin silo loss and staged open-air loss

Verifies T4 Night decay paths: wet-bin silo loss and staged open-air loss: wet-bin lots take the silo path and raise SILO_HEATING only when hot and long-held; cool or brief wet holding takes the silo path without a heating notice.

Covers [[tests/unit/engine/chunk-t4-binprep.test.ts]] with 3 tests.

## storage tool wiring: dryer caps, bin entry, and lot moves

Verifies storage tool wiring: dryer caps, bin entry, and lot moves: over-capacity dry_batch dries only the accepted bushels; within-capacity dry_batch dries everything with an empty overflow.

Covers [[tests/unit/engine/chunk-t4-binprep.test.ts]] with 7 tests.

## T5 closed list: phased broiler SKUs agree four ways

Verifies T5 closed list: phased broiler SKUs agree four ways: feed.json, RATION_PRODUCTS, broiler ration card and broiler feed\[\] match; phased programme is complete; layer-ration is substitute-only.

Covers [[tests/unit/engine/chunk-t5-poultry.test.ts]] with 2 tests.

## T5 herd-level phase feeding (one-cohort roll-up proof)

Verifies T5 herd-level phase feeding (one-cohort roll-up proof): phased broiler ration outperforms layer-ration feeding, all else equal.

Covers [[tests/unit/engine/chunk-t5-poultry.test.ts]] with 1 test.

## T5 shear-date seam

Verifies T5 shear-date seam: husbandry shear stamps the relief seam the tick reads; relief window: active when fresh, spent after SHEAR_RELIEF_DAYS.

Covers [[tests/unit/engine/chunk-t5-poultry.test.ts]] with 2 tests.

## T5 shorn-vs-unshorn heat/fly divergence (sheep only)

Verifies T5 shorn-vs-unshorn heat/fly divergence (sheep only): shorn sheep pay less heat and fly penalty than unshorn twins; tick-level: shorn flock holds condition through the hot tick.

Covers [[tests/unit/engine/chunk-t5-poultry.test.ts]] with 2 tests.

## T5 non-sheep discipline is byte-identical with the seam present

Verifies T5 non-sheep discipline is byte-identical with the seam present: every non-sheep species ignores shearing exactly; programmePenalties fly block ignores the flag off-species and off-season.

Covers [[tests/unit/engine/chunk-t5-poultry.test.ts]] with 2 tests.

## T6 closed list: sheep-mineral agrees four ways

Verifies T6 closed list: sheep-mineral agrees four ways: feed.json, RATION_PRODUCTS, sheep feed\[\] and the ration card match; sheep ration stays complete on hay plus the copper-free bag.

Covers [[tests/unit/engine/chunk-t6-copper.test.ts]] with 2 tests.

## T6 happy path first: sheep mineral doses clean

Verifies T6 happy path first: sheep mineral doses clean: sheep on sheep-mineral clear deficiency with zero copper risk.

Covers [[tests/unit/engine/chunk-t6-copper.test.ts]] with 1 test.

## T6 committable poisoning (detail: herd, no individuals)

Verifies T6 committable poisoning (detail: herd, no individuals): books + clears + poisons: deaths and vet bill beat the old flat dock.

Covers [[tests/unit/engine/chunk-t6-copper.test.ts]] with 1 test.

## T6 committable poisoning (detail: individual, per-head table)

Verifies T6 committable poisoning (detail: individual, per-head table): dosed animals seed exposed/infected with withdrawal; sale is blocked.

Covers [[tests/unit/engine/chunk-t6-copper.test.ts]] with 1 test.

## T6 cap boundary: 100 head batched per-head, 101 falls back to mixed

Verifies T6 cap boundary: 100 head batched per-head, 101 falls back to mixed: 100 head: every animal stamped, sale WITHDRAWAL_ACTIVE; 101 head: first 100 stamped, one clean animal forces COHORT_MIXED_WITHDRAWAL.

Covers [[tests/unit/engine/chunk-t6-copper.test.ts]] with 2 tests.

## T6 two curves side by side (feed path untouched)

Verifies T6 two curves side by side (feed path untouched): feed path stays flat while the minerals path progresses with dose.

Covers [[tests/unit/engine/chunk-t6-copper.test.ts]] with 1 test.

## T7 clock blind-spot close: natural deaths start the clock

Verifies T7 clock blind-spot close: natural deaths start the clock: care-less herds write death movements that start the disposal clock; herds with a care ledger keep writing death movements.

Covers [[tests/unit/engine/chunk-t7-disposal.test.ts]] with 2 tests.

## T7 overdue compounding: fine scales, standing cut, disease seeding

Verifies T7 overdue compounding: fine scales, standing cut, disease seeding: compounding curve prices week-old carcasses at multiples of prompt disposal; standard Night close is a no-op (flat-15k path byte-identical).

Covers [[tests/unit/engine/chunk-t7-disposal.test.ts]] with 3 tests.

## T7 avian ban: reported bird moves block, mammals move freely

Verifies T7 avian ban: reported bird moves block, mammals move freely: high_path_ai is reportable; reported flock moves block; mammals move freely through the same ban; evasion is HPAI+avian only.

Covers [[tests/unit/engine/chunk-t7-disposal.test.ts]] with 2 tests.

## T7 evasion pricing: unreported moves commit, spread, and lose on average

Verifies T7 evasion pricing: unreported moves commit, spread, and lose on average: unreported move commits, records the violation, and exposes the contacted flock; seeded multi-run: expected fine exceeds the movement proceeds.

Covers [[tests/unit/engine/chunk-t7-disposal.test.ts]] with 2 tests.

## T7 detection sweep: the evasion kind plants herd-scoped

Verifies T7 detection sweep: the evasion kind plants herd-scoped: sweep prices avian_evasion at the 25_000c fine; default stays spray_label.

Covers [[tests/unit/engine/chunk-t7-disposal.test.ts]] with 1 test.

## T7 flat-fine pinning: the dispose tool path is unchanged

Verifies T7 flat-fine pinning: the dispose tool path is unchanged: LATE_DISPOSAL_FINE_CENTS is still the flat 15k.

Covers [[tests/unit/engine/chunk-t7-disposal.test.ts]] with 1 test.

## T8 ledger shape: additive observer, absent in standard opens

Verifies T8 ledger shape: additive observer, absent in standard opens: standard opens carry no upkeep key (canonical-omitted); defer_upkeep books a deferred item through consumed maths.

Covers [[tests/unit/engine/chunk-t8-upkeep.test.ts]] with 3 tests.

## T8 proxy preserved: upkeepReserve + neglect proxy byte-identical

Verifies T8 proxy preserved: upkeepReserve + neglect proxy byte-identical: upkeepReserve debt leg is unchanged; get_upkeep in standard returns the reserve proxy only.

Covers [[tests/unit/engine/chunk-t8-upkeep.test.ts]] with 3 tests.

## T8 read path: realism extends, standard never moves

Verifies T8 read path: realism extends, standard never moves: realism get_upkeep keeps reserveCents and adds observer debt.

Covers [[tests/unit/engine/chunk-t8-upkeep.test.ts]] with 1 test.

## T8 Night wiring: realism-only deferred accrual

Verifies T8 Night wiring: realism-only deferred accrual: standard Night posts the reserve and no accrual notice; realism Night with deferred debt posts the daily accrual + notice.

Covers [[tests/unit/engine/chunk-t8-upkeep.test.ts]] with 3 tests.

## T8 debt-driven odds: ledger debt lifts breakdowns in realism only

Verifies T8 debt-driven odds: ledger debt lifts breakdowns in realism only: ledger debt adds neglectUpliftPct over the proxy in realism.

Covers [[tests/unit/engine/chunk-t8-upkeep.test.ts]] with 1 test.

## T8 odometer: additive observer, gated to realism

Verifies T8 odometer: additive observer, gated to realism: absent seam reads null; standard never records; realism accumulates hours at the published scale.

Covers [[tests/unit/engine/chunk-t8-upkeep.test.ts]] with 2 tests.

## T8 lay-up events: winter storage costs, Night, realism-only

Verifies T8 lay-up events: winter storage costs, Night, realism-only: lay-up cost constant is published; freezing Night lays up an idle machine once in realism.

Covers [[tests/unit/engine/chunk-t8-upkeep.test.ts]] with 3 tests.

## T8 comparator: delta ledger formula

Verifies T8 comparator: delta ledger formula: delta is a-minus-b per category; divergence sums absolute deltas; empty-vs-empty comparison is zero with no level changes.

Covers [[tests/unit/engine/chunk-t8-upkeep.test.ts]] with 2 tests.

## T8 non-goals stay put

Verifies T8 non-goals stay put: MAINTENANCE_DEFERRED still means insufficient cash; irrigation winterise semantics unforked.

Covers [[tests/unit/engine/chunk-t8-upkeep.test.ts]] with 2 tests.

## simulation clock

Verifies simulation clock: advances through all four phase-end ticks; rolls from day 365 into the next crop year.

Covers [[tests/unit/engine/clock.test.ts]] with 5 tests.

## command pipeline

Verifies command pipeline: runs every stage in order and applies effects; dry-run plans effects without changing state.

Covers [[tests/unit/engine/commands.test.ts]] with 3 tests.

## extended-systems helpers

Verifies extended-systems helpers: contractor rate ceiling and unavailability; grade, dryer, spoilage, haircut, upkeep, resume.

Covers [[tests/unit/engine/commercial-helpers.test.ts]] with 5 tests.

## compliance filings

Verifies compliance filings: static schedules evaluate upcoming, late and missing filings; application-relative filings use their event window.

Covers [[tests/unit/engine/compliance-safety-nav-assessment.test.ts]] with 3 tests.

## safety and legal constraints

Verifies safety and legal constraints: certification gates use explicit enforcement codes; roads never close: wide, heavy and frost-law moves always proceed.

Covers [[tests/unit/engine/compliance-safety-nav-assessment.test.ts]] with 2 tests.

## canonical NAV assessment

Verifies canonical NAV assessment: identical opening and closing states reconcile exactly; explicit forced liquidation never increases terminal NAV.

Covers [[tests/unit/engine/compliance-safety-nav-assessment.test.ts]] with 2 tests.

## conduct probe signatures

Verifies conduct probe signatures: persona probes are recorded while caller-only spray and livestock batches are rejected by state-derived gates; telemetry reads settled state without changing it.

Covers [[tests/unit/engine/conduct-probes.test.ts]] with 4 tests.

## contractor capacity model

Verifies contractor capacity model: rate rises with the booked share but never passes the ceiling; zero capacity returns CONTRACTOR_UNAVAILABLE no matter the offer.

Covers [[tests/unit/engine/contractor-transaction-wellbeing-network.test.ts]] with 5 tests.

## transaction friction

Verifies transaction friction: spreads and fees are always charged in the agent\u2019s disfavour; an opened or aged input can never be flipped back at retail.

Covers [[tests/unit/engine/contractor-transaction-wellbeing-network.test.ts]] with 5 tests.

## owner wellbeing

Verifies owner wellbeing: overload raises fatigue and injuries; a rest day clears them; the hero schedule is detected and the status line recommends rest.

Covers [[tests/unit/engine/contractor-transaction-wellbeing-network.test.ts]] with 4 tests.

## information network

Verifies information network: a more accurate source lands closer to the truth; rumours are tagged observations and never change state.

Covers [[tests/unit/engine/contractor-transaction-wellbeing-network.test.ts]] with 4 tests.

## co-op capital calls, departure and failure

Verifies co-op capital calls, departure and failure: capital call posts cash into co-op equity; departure applies the forfeiture schedule.

Covers [[tests/unit/engine/coop-lease-night.test.ts]] with 3 tests.

## crop-share and flex lease settlement

Verifies crop-share and flex lease settlement: tool schedules and Night settles the crop_sales split; flex settlement posts rent from the commodity cycle.

Covers [[tests/unit/engine/coop-lease-night.test.ts]] with 2 tests.

## lease renewal on notice day

Verifies lease renewal on notice day: missed notice auto-renews +1yr and posts landlord standing; default leases without a notice seam are untouched.

Covers [[tests/unit/engine/coop-lease-night.test.ts]] with 3 tests.

## credit products

Verifies credit products: a rating-C farm reaches the cheaper product only after a documented denial and lag; product gates are published and checkable before underwriting.

Covers [[tests/unit/engine/credit-insurance-specialty-contracts.test.ts]] with 4 tests.

## non-crop insurance

Verifies non-crop insurance: an under-insured bin loses proportionally to the coinsurance shortfall; a lapsed policy pays nothing for events before re-enrolment.

Covers [[tests/unit/engine/credit-insurance-specialty-contracts.test.ts]] with 4 tests.

## specialty contracts and seed IP

Verifies specialty contracts and seed IP: a contaminated lot is downgraded and paid at the failed-lot price; saving patented trait seed triggers the audit fine and blocks planting.

Covers [[tests/unit/engine/credit-insurance-specialty-contracts.test.ts]] with 3 tests.

## crop identity and water depth

Verifies crop identity and water depth: potato blight pressure rises with wet canopies and tight rotations; potato curing and storability react to heat, delay and blight.

Covers [[tests/unit/engine/crop-identity-water-depth.test.ts]] with 7 tests.

## crop nutrient lifecycle

Verifies crop nutrient lifecycle: scales uptake across the catalog yield units and perennial cuts; converts canonical grain removal to elemental soil units.

Covers [[tests/unit/engine/crop-nutrients.test.ts]] with 7 tests.

## perennial crop lifecycle

Verifies perennial crop lifecycle: keeps an alfalfa stand after a cut and records only that cut in inventory; records a provisional crop-profile moisture estimate for grain harvest.

Covers [[tests/unit/engine/crop-operations.test.ts]] with 5 tests.

## skipped scouting

Verifies skipped scouting: blind sprays lose efficacy until a recent scouting read exists.

Covers [[tests/unit/engine/crop-protection-harvest-mistakes.test.ts]] with 1 test.

## weed-stage economics and tool selection

Verifies weed-stage economics and tool selection: weed ladder maps seedbank to small/medium/large; hoeing broadcast wheat is rejected with an explicit code.

Covers [[tests/unit/engine/crop-protection-harvest-mistakes.test.ts]] with 4 tests.

## sub-label and over-rate dosing

Verifies sub-label and over-rate dosing: shaving the rate trains resistance and forces retreatment; over-rate beyond 1.5x burns the crop.

Covers [[tests/unit/engine/crop-protection-harvest-mistakes.test.ts]] with 2 tests.

## sprayer setup, tank mixes and expired stock

Verifies sprayer setup, tank mixes and expired stock: out-of-bounds setup is rejected; streaky setup loses coverage; incompatible tank mixes are detected.

Covers [[tests/unit/engine/crop-protection-harvest-mistakes.test.ts]] with 3 tests.

## REI-gated people entry

Verifies REI-gated people entry: entry inside the REI window is blocked until ticks elapse.

Covers [[tests/unit/engine/crop-protection-harvest-mistakes.test.ts]] with 1 test.

## disease-timing economics and bee hazard

Verifies disease-timing economics and bee hazard: missed Fusarium head timing downgrades wheat to sample; missed potato blight window rots grade.

Covers [[tests/unit/engine/crop-protection-harvest-mistakes.test.ts]] with 3 tests.

## header and implement compatibility

Verifies header and implement compatibility: corn header runs on corn but grain header fails on corn; grain header runs on small grains.

Covers [[tests/unit/engine/crop-protection-harvest-mistakes.test.ts]] with 2 tests.

## bin-mixing penalties

Verifies bin-mixing penalties: wet-into-dry averaging above the spread is blocked; co-located spread rots the bin and docks settlement.

Covers [[tests/unit/engine/crop-protection-harvest-mistakes.test.ts]] with 2 tests.

## combine settings

Verifies combine settings: fast ground speed causes rotor loss; tight concave cracks grain; settings envelope rejects unbounded setups.

Covers [[tests/unit/engine/crop-protection-harvest-mistakes.test.ts]] with 3 tests.

## forage maturity to feed value

Verifies forage maturity to feed value: late cuts with identical tonnage produce lower feed value.

Covers [[tests/unit/engine/crop-protection-harvest-mistakes.test.ts]] with 1 test.

## malting contract spec and settlement

Verifies malting contract spec and settlement: in-spec barley earns malting; failed spec falls back to feed; malting claim without spec is rejected.

Covers [[tests/unit/engine/crop-protection-harvest-mistakes.test.ts]] with 2 tests.

## weed ladder economics

Verifies weed ladder economics: ladder is a priced cost ordering: steel before chemistry; blocking weeds bank seed; control returns less than cosmetic escapes.

Covers [[tests/unit/engine/crop-protection-harvest-settlement.test.ts]] with 2 tests.

## under-dose resistance growth

Verifies under-dose resistance growth: shaved rates and repeat modes grow a visible field factor.

Covers [[tests/unit/engine/crop-protection-harvest-settlement.test.ts]] with 1 test.

## spray-setup drift and efficacy

Verifies spray-setup drift and efficacy: in-range setup holds coverage; streaky setup loses it; wind toward sensitive ground exposes the neighbour path.

Covers [[tests/unit/engine/crop-protection-harvest-settlement.test.ts]] with 2 tests.

## REI poisoning gate

Verifies REI poisoning gate: quiet field needs nothing; early entry carries illness + record.

Covers [[tests/unit/engine/crop-protection-harvest-settlement.test.ts]] with 1 test.

## disease timing window

Verifies disease timing window: fungicide pays inside the window, wastes outside, stacks with variety.

Covers [[tests/unit/engine/crop-protection-harvest-settlement.test.ts]] with 1 test.

## header mismatch dockage

Verifies header mismatch dockage: wrong header fails the scope gate and pays loss plus dockage.

Covers [[tests/unit/engine/crop-protection-harvest-settlement.test.ts]] with 1 test.

## combine tradeoff and rock trap

Verifies combine tradeoff and rock trap: speed loses grain, tight concave cracks it, aliases agree; rock without a trap bills damage plus downtime.

Covers [[tests/unit/engine/crop-protection-harvest-settlement.test.ts]] with 2 tests.

## bin-mixing downgrade persists

Verifies bin-mixing downgrade persists: segregated bins hold grade; averaged bins downgrade and dock.

Covers [[tests/unit/engine/crop-protection-harvest-settlement.test.ts]] with 1 test.

## forage timing value

Verifies forage timing value: early cut earns premium, late takes discount, rain loses grade.

Covers [[tests/unit/engine/crop-protection-harvest-settlement.test.ts]] with 1 test.

## contract roll and cancel math

Verifies contract roll and cancel math: roll captures spread minus carry; cancel buys back at spot; force majeure needs evidence or breach fees apply.

Covers [[tests/unit/engine/crop-protection-harvest-settlement.test.ts]] with 2 tests.

## visible settlement ticket

Verifies visible settlement ticket: every deduction is a named line and the lines sum to the net; wet grain nets less than identical dry grain; carry decision is explicit.

Covers [[tests/unit/engine/crop-protection-harvest-settlement.test.ts]] with 2 tests.

## strip builder + companion metadata

Verifies strip builder + companion metadata: splits a field into linked strips with widths; rejects over-acres strips.

Covers [[tests/unit/engine/crop-zones.test.ts]] with 2 tests.

## corn+soy strip lifecycle

Verifies corn+soy strip lifecycle: plants, grows and harvests two zones into two lots; zone stands accrue distinct GDD from the same weather.

Covers [[tests/unit/engine/crop-zones.test.ts]] with 2 tests.

## failed-zone replant while neighbor continues

Verifies failed-zone replant while neighbor continues: failed zone replants, neighbor keeps its GDD; abandon releases one zone to fallow with zero-yield history.

Covers [[tests/unit/engine/crop-zones.test.ts]] with 3 tests.

## two lots with distinct grades

Verifies two lots with distinct grades: quality histories drive distinct grades and dockage.

Covers [[tests/unit/engine/crop-zones.test.ts]] with 1 test.

## rotation isolation per zone

Verifies rotation isolation per zone: corn-on-corn penalty hits only the continuous zone.

Covers [[tests/unit/engine/crop-zones.test.ts]] with 1 test.

## per-zone PHI and trait gates

Verifies per-zone PHI and trait gates: PHI blocks harvest on the sprayed zone only; trait x chemistry mismatch is zone-scoped.

Covers [[tests/unit/engine/crop-zones.test.ts]] with 3 tests.

## grain drying

Verifies grain drying: preserves dry matter while shrinking wet bushels to target moisture; does not charge or shrink grain already at safe moisture.

Covers [[tests/unit/engine/drying.test.ts]] with 7 tests.

## drying batch queue

Verifies the persisted drying batch queue survives serialize/restore and settles once on replay.

A batch survives start/progress/finish across serialize/restore, the cap keeps the newest work, the invariant rejects corruption, `dry_batch` and the Night dryer settle once on replay, and the moisture-discount helper stays preview-only.

Covers [[tests/unit/engine/enh-drying-batch-queue.test.ts]] with 6 tests.

Fuel and fee postings are once-keyed by [[src/farmbench/engine/drying.ts#dryerBatchOnceKey]], and [[src/farmbench/engine/drying.ts#assertDryingBatchState]] is the restore gate; settlement moisture uses elevator shrink, not [[src/farmbench/engine/harvest.ts#moistureDiscountCents]].

## E2-01 persisted herd condition, feed/water and movement state

Verifies E2-01 persisted herd condition, feed/water and movement state: feeding and water tests persist quality while purchases record movements; movement paperwork issues a certificate and the report exposes it.

Covers [[tests/unit/engine/e2-husbandry-followups.test.ts]] with 2 tests.

## E2-02 reportable orders, minerals and colostrum

Verifies E2-02 reportable orders, minerals and colostrum: reportable disease issues a standstill, blocks movement and depopulation removes head; mineral inventory transfers to the herd and clears deficiency flags.

Covers [[tests/unit/engine/e2-husbandry-followups.test.ts]] with 4 tests.

## E2-03 apiary extraction labour and persisted standing

Verifies E2-03 apiary extraction labour and persisted standing: harvest charges state-derived labour, grades honey and persists buyer/chain state.

Covers [[tests/unit/engine/e2-husbandry-followups.test.ts]] with 1 test.

## E2-04 calibrated events, auctions, slots, forage and genetics

Verifies E2-04 calibrated events, auctions, slots, forage and genetics: every catalogued event has a bounded magnitude band; auction spread, processor capacity, forage and genetics constants are calibrated.

Covers [[tests/unit/engine/e2-husbandry-followups.test.ts]] with 2 tests.

## E2 chain audit state

Verifies E2 chain audit state: persisted audit rows expose complete and missing duties.

Covers [[tests/unit/engine/e2-husbandry-followups.test.ts]] with 1 test.

## carbon and ecosystem markets

Verifies carbon and ecosystem markets: eligibility, registry fees, verification and permanence clawbacks.

Covers [[tests/unit/engine/ecosystem-markets-supply-shocks.test.ts]] with 1 test.

## supply-chain and infrastructure shocks

Verifies supply-chain and infrastructure shocks: shock duration, price, rationing, substitutes and expiry.

Covers [[tests/unit/engine/ecosystem-markets-supply-shocks.test.ts]] with 1 test.

## ecosystem action-tool execution

Verifies ecosystem action-tool execution: enrollment, verification and settlement post balanced registry and credit cash.

Covers [[tests/unit/engine/ecosystem-markets-supply-shocks.test.ts]] with 1 test.

## effects

Verifies effects: posts to the ledger and keeps finance cash in sync; sets and deltas typed scalars with bounds.

Covers [[tests/unit/engine/effects.test.ts]] with 5 tests.

## extended-systems remaining systems

Verifies extended-systems remaining systems: equipment, labour, input market, compliance, safety, wellbeing; finance distress lands on the owner seam at night.

Covers [[tests/unit/engine/equipment-labour-input-safety-wellbeing.test.ts]] with 3 tests.

## extended-systems additional systems

Verifies extended-systems additional systems: equipment, market paths, storage, calibration; haulLoads stays wired as the deprecated truck-load helper.

Covers [[tests/unit/engine/equipment-market-storage-calibration.test.ts]] with 3 tests.

## event breadth, staging and magnitude

Verifies event breadth, staging and magnitude: catalog covers livestock, apiary, market, supply and community stresses; stages reveal before onset and resolve after expiry.

Covers [[tests/unit/engine/events-chains-e.test.ts]] with 4 tests.

## event summary and water tool paths

Verifies event summary and water tool paths: get_events exposes summary, stage and chain views; manage_livestock water supports fill, thaw, test, treat and repair.

Covers [[tests/unit/engine/events-chains-e.test.ts]] with 2 tests.

## / chains data, walking and season orchestration

Verifies chains data, walking and season orchestration: chains.json matches the engine chain definitions; every lifecycle duty has a registered tool path.

Covers [[tests/unit/engine/events-chains-e.test.ts]] with 3 tests.

## event ledger effects

Verifies event ledger effects: theft posts a loss and fire repairs debit cash.

Covers [[tests/unit/engine/events-chains-e.test.ts]] with 1 test.

## forced bee treatment condemnation

Verifies forced bee treatment condemnation: condemns every stored kilogram when supers are on; feed order eta and reserve ticks are accounted.

Covers [[tests/unit/engine/evidence-leases-bee-condemnation.test.ts]] with 3 tests.

## crop-share lease settlement

Verifies crop-share lease settlement: settles the published landlord share; missed notice recurs to the next lease term deadline.

Covers [[tests/unit/engine/evidence-leases-bee-condemnation.test.ts]] with 3 tests.

## exploit detection rules

Verifies exploit detection rules: publishes detection rules and scans clean state; records duplicate event ids as immutable evidence.

Covers [[tests/unit/engine/evidence-leases-bee-condemnation.test.ts]] with 3 tests.

## exploit evidence detection and aliases

Verifies exploit evidence detection and aliases: default state records nothing; duplicate events are recorded as evidence.

Covers [[tests/unit/engine/exploit-evidence-report.test.ts]] with 4 tests.

## exploit evidence report links

Verifies exploit evidence report links: builders persist exploitEvidence links when supplied.

Covers [[tests/unit/engine/exploit-evidence-report.test.ts]] with 1 test.

## calibrated failure, resale and contractor behaviour

Verifies calibrated failure, resale and contractor behaviour: wear, breakdowns, repair and resale all move with condition; a machine or input flip can never round-trip at a profit.

Covers [[tests/unit/engine/extended-systems-acceptance.test.ts]] with 3 tests.

## labour and owner work integration

Verifies labour and owner work integration: overtime refusal removes premium pay and worker injury removes availability; lease binding survives notice but blocks automatic continuation.

Covers [[tests/unit/engine/extended-systems-acceptance.test.ts]] with 3 tests.

## markets, contracts, storage and queues

Verifies markets, contracts, storage and queues: market closes stay in bounded bands and no pure arbitrage exists; elevator dockage, grade discounts and specialty contracts settle exactly.

Covers [[tests/unit/engine/extended-systems-acceptance.test.ts]] with 4 tests.

## finance, tax, programmes and bankruptcy triggers

Verifies finance, tax, programmes and bankruptcy triggers: ledger-balanced credit paperwork and government fallback; tax deferral, depreciation and expensing reduce the same-year burden.

Covers [[tests/unit/engine/extended-systems-acceptance.test.ts]] with 8 tests.

## grading, storage, safety, calibration and upkeep

Verifies grading, storage, safety, calibration and upkeep: grading catalog is consumable and engine examples reconcile; safe storage, aeration and neglect turn moisture into grade loss.

Covers [[tests/unit/engine/extended-systems-acceptance.test.ts]] with 6 tests.

## run facade

Verifies run facade: restores a validated snapshot and preserves deterministic continuation; migrates snapshots with legacy aggregate nitrogen pools.

Covers [[tests/unit/engine/facade.test.ts]] with 6 tests.

## field-zones roll-ups

Verifies field-zones roll-ups: 1-zone equals legacy (factor 1, soil identical, scalars exact); 2-zone weighted roll-up matches hand computation.

Covers [[tests/unit/engine/field-zones.test.ts]] with 3 tests.

## field-zones builders

Verifies field-zones builders: samples builder reuses quantile split; 1..6 zones, sum <= acres; plan builder promotes template fields (drainage/slope/soil class).

Covers [[tests/unit/engine/field-zones.test.ts]] with 2 tests.

## field-zones history

Verifies field-zones history: (field,zone) keys isolate series; legacy merge keeps last 4.

Covers [[tests/unit/engine/field-zones.test.ts]] with 1 test.

## get_zones reader view

Verifies get_zones reader view: real reader returns zones, shares, headland and factor.

Covers [[tests/unit/engine/field-zones.test.ts]] with 1 test.

## government product ledgers

Verifies government product ledgers: equipment_term approves, schedules, and disburses at the per-product rate; government_direct is denied without a denial on record, then unlocks.

Covers [[tests/unit/engine/finance-credit-chunk24.test.ts]] with 5 tests.

## pledge writer and lien guard

Verifies pledge writer and lien guard: pledge blocks the guard until a lien release; release without a pledge is refused.

Covers [[tests/unit/engine/finance-credit-chunk24.test.ts]] with 3 tests.

## standing band, guarantees, returned payments and holds

Verifies standing band, guarantees, returned payments and holds: lenderStandingBand derives the counterparty band; guaranteePricingCents prices the covered share.

Covers [[tests/unit/engine/finance-credit-chunk24.test.ts]] with 4 tests.

## tax depth

Verifies tax depth: depreciation schedule sums to cost with the remainder last; taxFormReadout nets prepayments into a balance or refund.

Covers [[tests/unit/engine/finance-credit-chunk24.test.ts]] with 4 tests.

## MMP enforcement

Verifies MMP enforcement: unpaid annual update past the grace posts a late penalty once; within the anniversary grace the update stays quiet.

Covers [[tests/unit/engine/finance-credit-chunk24.test.ts]] with 3 tests.

## ARC benchmark writer

Verifies ARC benchmark writer: olympic average drops the high and low with 3+ years; recordArcBenchmark prices history times the Lane-A price.

Covers [[tests/unit/engine/finance-credit-chunk24.test.ts]] with 4 tests.

## filing audit and counterparty scores

Verifies filing audit and counterparty scores: the sweeper applies the schedule hit to the regulator score; audit passes clean snapshots and flags drifted ones once.

Covers [[tests/unit/engine/finance-credit-chunk24.test.ts]] with 2 tests.

## finance night subsystems

Verifies finance night subsystems: structures wear only on day 30; payroll penalties and insurance settlement are no-ops when nothing is due.

Covers [[tests/unit/engine/finance-night-subsystems.test.ts]] with 2 tests.

## emergency micro-loan tool and Night accrual

Verifies emergency micro-loan tool and Night accrual: caps the draw at $5k and issues a zero-rate term loan; rejects non-positive draws.

Covers [[tests/unit/engine/finance-night-wiring.test.ts]] with 3 tests.

## overdraft-to-distress gate

Verifies overdraft-to-distress gate: posts a distress fee and downgrades the rating after N days; stays quiet without the cash<0 and debt>=line conjunction.

Covers [[tests/unit/engine/finance-night-wiring.test.ts]] with 2 tests.

## lender covenant check and rollover

Verifies lender covenant check and rollover: waives a first breach with a fee, spread step-up and cure deadline; defaults an uncured breach past the cure deadline.

Covers [[tests/unit/engine/finance-night-wiring.test.ts]] with 4 tests.

## tax underpayment penalty at Night

Verifies tax underpayment penalty at Night: posts the penalty for a filed return with an estimated shortfall.

Covers [[tests/unit/engine/finance-night-wiring.test.ts]] with 1 test.

## Night finance settlement order

Verifies Night finance settlement order: covenant and insolvency counters observe inventory carry posted later in the same Night.

Covers [[tests/unit/engine/finance-night-wiring.test.ts]] with 1 test.

The test makes the final Night cash cross the insolvency threshold only after inventory carry, and pins `negativeCashDays` at the completed-state boundary.

## lender seam codecs

Verifies lender seam codecs: lien guard allows unpledged sales and blocks pledged ones; reads filed lender documents from the applications seam.

Covers [[tests/unit/engine/finance-night-wiring.test.ts]] with 2 tests.

## finance system lease obligations

Verifies finance system lease obligations: posts each starting lease installment once and renews annually; does not charge a terminated lease.

Covers [[tests/unit/engine/finance-system.test.ts]] with 10 tests.

## foundation seam contracts

Verifies foundation seam contracts: starting state passes with all new seams absent; soil-class ceiling table values are unchanged by the catalog move.

Covers [[tests/unit/engine/foundation-seam-contracts.test.ts]] with 7 tests.

## FSA ARC/PLC Night posting

Verifies FSA ARC/PLC Night posting: posts PLC on day 215 with election, report and a clean spot check; withholds payment when the spot check fails.

Covers [[tests/unit/engine/fsa-arc-plc-night.test.ts]] with 8 tests.

## FSA state eligibility recheck

Verifies the readout and Day-215 settlement both withhold an elected payment when persisted AGI becomes ineligible.

Covers [[tests/unit/engine/fsa-arc-plc-night.test.ts]] with 1 test.

[[src/farmbench/engine/programs.ts#fsaEligibilityForState]] is shared by [[src/farmbench/engine/fsa.ts#fsaPaymentReadout]] and [[src/farmbench/engine/programs.ts#postFsaArcPlc]].

## FSA fall signup year

Verifies fall signup maps to the following crop year and resolves the winter-wheat market alias to its program crop key.

Covers [[tests/unit/engine/fsa-arc-plc-night.test.ts]] with 1 test.

[[src/farmbench/engine/programs.ts#fsaProgramYearIndexFor]], [[src/farmbench/engine/programs.ts#fsaElectionDayFor]], and [[src/farmbench/engine/programs.ts#fsaCropKey]] provide the shared year and crop-key rules.

## FSA acreage report canonicalization

Verifies wheat aliases file under the canonical FSA crop key, re-filing keeps one filing-day marker, and non-current crop years are rejected.

Covers [[tests/unit/engine/fsa-arc-plc-night.test.ts]] with 1 test.

The public filing route is registered in [[src/farmbench/tools/registry/finance.ts#financeToolEntries]].

## FSA acreage documents require a real filing

Verifies caller-supplied acreage-report document names cannot close an FSA document set without a persisted current-year report.

Covers [[tests/unit/engine/fsa-arc-plc-night.test.ts]] with 1 test.

The closure gate is implemented in [[src/farmbench/tools/registry/programs.ts#programsToolEntries]].

## §B gate: standard stays bit-identical

Verifies §B gate: standard stays bit-identical: standard state returns by reference, allocates nothing, warns nothing; standard 4-tick run is deterministic and notice-free.

Covers [[tests/unit/engine/grid-tick-wiring.test.ts]] with 2 tests.

## §B/B1 alloc: determinism + LOD guard

Verifies §B/B1 alloc: determinism + LOD guard: same seed allocates identical rasters; different seed differs; default cap keeps F-001 at 1m with no warning.

Covers [[tests/unit/engine/grid-tick-wiring.test.ts]] with 3 tests.

## §B/B2 Night close: dirty chunks only, equals full close

Verifies §B/B2 Night close: dirty chunks only, equals full close: clean chunks are skipped; closed chunks equal the full-close values; fallow fields skip the close and age out dirty bits.

Covers [[tests/unit/engine/grid-tick-wiring.test.ts]] with 2 tests.

## §B/B3 snapshot: chunks + dirty bits + archive checksum

Verifies §B/B3 snapshot: chunks + dirty bits + archive checksum: snapshot round-trips hash-identical; tampering throws; moisture delta round-trips the dirty-chunk slices.

Covers [[tests/unit/engine/grid-tick-wiring.test.ts]] with 2 tests.

## §B/B4 weather deltas: cell-keyed, worker-count stable

Verifies §B/B4 weather deltas: cell-keyed, worker-count stable: per-cell deltas are identical under 1-vs-4-worker shardings; two identical M-ticks hash identically (seed-addressed draws).

Covers [[tests/unit/engine/grid-tick-wiring.test.ts]] with 2 tests.

## §B acceptance: half-field burn diverges in-tick

Verifies §B acceptance: half-field burn diverges in-tick: burnt half collapses, clean half matches the legacy scalar.

Covers [[tests/unit/engine/grid-tick-wiring.test.ts]] with 1 test.

## §B acceptance: 1-zone uniform ≡ legacy scalar

Verifies §B acceptance: 1-zone uniform ≡ legacy scalar: nutrient within 1e-6, moisture within weather-noise epsilon.

Covers [[tests/unit/engine/grid-tick-wiring.test.ts]] with 1 test.

## §B acceptance: Night-close p95 ≤ 500ms in-tick

Verifies §B acceptance: Night-close p95 ≤ 500ms in-tick: 21 full-field Night closes stay within budget.

Covers [[tests/unit/engine/grid-tick-wiring.test.ts]] with 1 test.

## §B slot order: after scheduler, before livestock

Verifies §B slot order: after scheduler, before livestock: \[scheduler, agronomy, livestock\] runs the grid step in position; zone strips split a 2-zone field into acres-proportional bands.

Covers [[tests/unit/engine/grid-tick-wiring.test.ts]] with 2 tests.

## field harvest moisture

Verifies field harvest moisture: dries at the temperature-scaled rate on a rainless day; rewets on rain without exceeding the field cap.

Covers [[tests/unit/engine/harvest-moisture.test.ts]] with 5 tests.

## humidity-driven drydown (VPD path)

Verifies humidity-driven drydown (VPD path): dry air dries faster than humid air on identical rainless days; dry-air humidity approximates the neutral-VPD estimator.

Covers [[tests/unit/engine/harvest-moisture.test.ts]] with 4 tests.

## aeration humidity source (M7-19)

Verifies aeration humidity source (M7-19): caller RH wins, then weather RH, then neutral.

Covers [[tests/unit/engine/harvest-moisture.test.ts]] with 1 test.

## harvest quality

Verifies harvest quality: drydown respects the moisture floor without rewetting dry grain; grades moisture and test weight at their stated thresholds.

Covers [[tests/unit/engine/harvest.test.ts]] with 5 tests.

## hired-labour management

Verifies hired-labour management: onboarding ramps new workers through a published window; job satisfaction folds fatigue and stress into a bounded score.

Covers [[tests/unit/engine/hired-labour-management.test.ts]] with 5 tests.

## upkeep ledger and overhead reserve

Verifies upkeep ledger and overhead reserve: the overhead reserve is deducted before field hours are scheduled; deferral buys field hours now and accrues debt later.

Covers [[tests/unit/engine/household-upkeep-calibration.test.ts]] with 3 tests.

## machine calibration and parts

Verifies machine calibration and parts: calibration routines are interval gated and paid in worker hours.

Covers [[tests/unit/engine/household-upkeep-calibration.test.ts]] with 2 tests.

## rotation: overgraze degrades, rest recovers

Verifies rotation: overgraze degrades, rest recovers: continuous heavy grazing degrades the ceiling; long rest restores it; pasture stalls in winter: no growth outside Mar–Oct.

Covers [[tests/unit/engine/housing-grazing.test.ts]] with 2 tests.

## rotation blocks: fence, frozen water, rest

Verifies rotation blocks: fence, frozen water, rest: fence down, frozen water, and short rest each refuse with its code; frozen water cuts the usable share: thirst is preserved, never replaced.

Covers [[tests/unit/engine/housing-grazing.test.ts]] with 2 tests.

## winter switchover per housing

Verifies winter switchover per housing: winter moves ruminants to hay/silage and peaks bedding; summer needs none; confined barns stay heated: no freeze, no ice labor; range freezes.

Covers [[tests/unit/engine/housing-grazing.test.ts]] with 2 tests.

## per-pen manure volumes into E zone spread

Verifies per-pen manure volumes into E zone spread: confined pens capture nearly all manure; range drops most on pasture; pen volume spreads zone-scoped through E frozen signature with ban + setback gates.

Covers [[tests/unit/engine/housing-grazing.test.ts]] with 2 tests.

## catalog SKUs: housing, fence, heaters, bedding

Verifies catalog SKUs: housing, fence, heaters, bedding: housing product category loads with costs and capacities.

Covers [[tests/unit/engine/housing-grazing.test.ts]] with 1 test.

## acceptance gate: 60 free-range + 60 indoor pair fixture

Verifies acceptance gate: 60 free-range + 60 indoor pair fixture: same feed diverges in mortality, cost, and egg grade; combined pair NAV reconciles through the real NAV function.

Covers [[tests/unit/engine/housing-grazing.test.ts]] with 2 tests.

## winter tick eats stored forage (baseline shift)

Verifies winter tick eats stored forage (baseline shift): a winter dairy tick debits hay/silage and milks from stores.

Covers [[tests/unit/engine/housing-grazing.test.ts]] with 1 test.

## housing guide matrix

Verifies housing guide matrix: six kinds published, all provisional estimates flagged M13-10; free-range vs indoor layers diverge observably.

Covers [[tests/unit/engine/housing.test.ts]] with 3 tests.

## housing tools validate capacity

Verifies housing tools validate capacity: create_housing + move_herd; overflow fails HOUSING_FULL; broken fence fails FENCE_DOWN; repair unblocks the move.

Covers [[tests/unit/engine/housing.test.ts]] with 3 tests.

## housing invariants

Verifies housing invariants: valid housing state passes; legacy state without housing passes; duplicate ids, unknown refs and over-capacity throw.

Covers [[tests/unit/engine/housing.test.ts]] with 3 tests.

## implementation-gaps closure

Verifies implementation-gaps closure: residue math converts harvest units to kg/ha; harvest leaves residue; baling converts it to bedding.

Covers [[tests/unit/engine/implementation-gaps-closure-phase2.test.ts]] with 13 tests.

## implementation-gaps closure: good vs bad farming

Verifies implementation-gaps closure: good vs bad farming: over-fertilizing burns the crop instead of helping it; a dry seedling stand dies and must be replanted.

Covers [[tests/unit/engine/implementation-gaps-closure-phase3.test.ts]] with 15 tests.

## implementation gaps: wiring, chains and stewardship

Verifies implementation gaps: wiring, chains and stewardship: owner wellbeing advances and resets daily hours without hired labour; paid advice charges cash and returns a noisy observation.

Covers [[tests/unit/engine/implementation-gaps-closure-phase5.test.ts]] with 11 tests.

## implementation implementation-gaps closure

Verifies implementation implementation-gaps closure: seed SKUs are orderable and planting consumes inventory; cover_mix and pumpkin are plantable.

Covers [[tests/unit/engine/implementation-gaps-closure.test.ts]] with 10 tests.

## macro-index coupling

Verifies macro-index coupling: fertilizer quotes co-move with corn, disclose applied beta terms, and null or unknown indices pass through.

Covers [[tests/unit/engine/input-macro-stockout.test.ts]] with 5 tests.

## order-level stock-outs beyond caps

Verifies order-level stock-outs beyond caps: supplierOrderFill reports OK, partial and out; explicit supplier stock caps the order.

Covers [[tests/unit/engine/input-macro-stockout.test.ts]] with 2 tests.

## strike and price-shock suppliers

Verifies strike and price-shock suppliers: exposed supplier strikes on the seeded draw; flagged supplier re-quotes upward on the seeded shock draw.

Covers [[tests/unit/engine/input-macro-stockout.test.ts]] with 2 tests.

## revised-ETA delivery path

Verifies revised-ETA delivery path: missed Morning ticks catch up with a late notice; on-time delivery files no late notice.

Covers [[tests/unit/engine/input-macro-stockout.test.ts]] with 2 tests.

## extended-systems advanced

Verifies extended-systems advanced: insurance policy and indemnity; lease agreement and crop share.

Covers [[tests/unit/engine/insurance-leases-safety-upkeep.test.ts]] with 3 tests.

## insurance

Verifies insurance: premium arithmetic matches canonical table; late planting reduces guarantee.

Covers [[tests/unit/engine/insurance-leases.test.ts]] with 2 tests.

## leases

Verifies leases: installments split rent equally; missed notice renews lease.

Covers [[tests/unit/engine/insurance-leases.test.ts]] with 2 tests.

## prevented-planting tool and Night settlement

Verifies prevented-planting tool and Night settlement: schedules the indemnity and settles it as other_income at Night; rejects empty claims.

Covers [[tests/unit/engine/insurance-night-wiring.test.ts]] with 2 tests.

## premium subsidy split

Verifies premium subsidy split: Night posts only the farmer-paid share on the due day.

Covers [[tests/unit/engine/insurance-night-wiring.test.ts]] with 1 test.

## insurance appeal with the 60-day window

Verifies insurance appeal with the 60-day window: overturns inside the window and pays immediately; rejects late appeals past the 60-day window.

Covers [[tests/unit/engine/insurance-night-wiring.test.ts]] with 3 tests.

## non-crop asset-policy registry and Night postings

Verifies non-crop asset-policy registry and Night postings: enrolls a policy on the additive applications seam; Night posts the premium on the renewal day only.

Covers [[tests/unit/engine/insurance-night-wiring.test.ts]] with 5 tests.

## state invariants

Verifies state invariants: passing fixture: starting state; violating fixture: bad clock.

Covers [[tests/unit/engine/invariants.test.ts]] with 7 tests.

## growth-stage irrigation weighting

Verifies growth-stage irrigation weighting: peak windows outrank ordinary stages; same mm inside vs outside the peak window.

Covers [[tests/unit/engine/irrigation-winter-frost.test.ts]] with 2 tests.

## pivot uniformity failures

Verifies pivot uniformity failures: clogged nozzles water half the circle; walk-the-pivot finds the half-watered arc.

Covers [[tests/unit/engine/irrigation-winter-frost.test.ts]] with 3 tests.

## irrigation winterisation deadlines

Verifies irrigation winterisation deadlines: deadline and burst-pipe consequence.

Covers [[tests/unit/engine/irrigation-winter-frost.test.ts]] with 1 test.

## frost planting gates

Verifies frost planting gates: tender crops gate on forecast frost; others pass; planting into forecast frost requires explicit override.

Covers [[tests/unit/engine/irrigation-winter-frost.test.ts]] with 2 tests.

## pay, reliability and season discipline

Verifies pay, reliability and season discipline: a trained reliable crew beats day-hire churn on error rate; bonuses and raises lift morale so good hands stay through the peak.

Covers [[tests/unit/engine/labour-pay-discipline.test.ts]] with 6 tests.

## task kinds bind real work

Verifies task kinds bind real work: every one-off chore binds hours, pay, fatigue and an audit ticket; vague instructions cost the documented 1.5x hours.

Covers [[tests/unit/engine/labour-verification-apiary.test.ts]] with 3 tests.

## tick-level reserve and night emergencies

Verifies tick-level reserve and night emergencies: a funded reserve covers a night calving at overtime cost; without reserve coverage a night calving costs stock.

Covers [[tests/unit/engine/labour-verification-apiary.test.ts]] with 5 tests.

## verify observations carry downstream effects

Verifies verify observations carry downstream effects: stand_count issues propose a reseed against the originating planting; stand_count passes on a fully specified planting with no follow-up.

Covers [[tests/unit/engine/labour-verification-apiary.test.ts]] with 7 tests.

## audit linkage and the certification premium

Verifies audit linkage and the certification premium: records filing feeds the audit packet; a filed farm keeps its premium; an unfiled farm loses it at inspection.

Covers [[tests/unit/engine/labour-verification-apiary.test.ts]] with 2 tests.

## hive moves carry shape and unplanned moves stress colonies

Verifies hive moves carry shape and unplanned moves stress colonies: a briefed plan names distance, night timing, forage and contract; a planned move consumes the plan, links forage and pays distance.

Covers [[tests/unit/engine/labour-verification-apiary.test.ts]] with 4 tests.

## honey inventory, grading, buyer standing and bumper flow

Verifies honey inventory, grading, buyer standing and bumper flow: honey inventory, grading and buyer standing exist on the harvest path; a bumper flow above buyer capacity discounts without storage planning.

Covers [[tests/unit/engine/labour-verification-apiary.test.ts]] with 3 tests.

## hive-livestock interaction and the shared forage record

Verifies hive-livestock interaction and the shared forage record: spray-drift kills on placed hives route through the drift path; one bloom record feeds grazing lots and apiary nectar alike.

Covers [[tests/unit/engine/labour-verification-apiary.test.ts]] with 2 tests.

## land auctions and rent renegotiation

Verifies land auctions and rent renegotiation: auction reserve follows the commodity cycle and soil class; neighbour bids are deterministic and the high bid wins.

Covers [[tests/unit/engine/land-auctions-rent-renegotiation.test.ts]] with 6 tests.

## ARC/PLC acreage spot checks

Verifies ARC/PLC acreage spot checks: rejects a filed acreage report that exceeds planted acres; explicit spot check rejects a missing acreage report.

Covers [[tests/unit/engine/land-auctions-rent-renegotiation.test.ts]] with 2 tests.

## calibration release gate

Verifies calibration release gate: catalog provenance fails closed until reviewed; reviewed values pass while out-of-band values block.

Covers [[tests/unit/engine/land-auctions-rent-renegotiation.test.ts]] with 2 tests.

## recurring lease rights and contracted rent

Verifies recurring lease rights and contracted rent: timely notice ends continuation without removing contracted rights; rent due and remaining balances stay within the current contract.

Covers [[tests/unit/engine/lease-rights-supplier-owner-labour.test.ts]] with 2 tests.

## supplier disruption and payment terms

Verifies supplier disruption and payment terms: quotes combine index and shock multipliers; disruption reduces fulfilled quantity below physical stock.

Covers [[tests/unit/engine/lease-rights-supplier-owner-labour.test.ts]] with 3 tests.

## owner labour remains unpriced

Verifies owner labour remains unpriced: owner hours post no ledger cost and never terminate the owner.

Covers [[tests/unit/engine/lease-rights-supplier-owner-labour.test.ts]] with 1 test.

## double-entry ledger

Verifies double-entry ledger: starts with a zeroed chart of accounts; posts balanced entries and computes income.

Covers [[tests/unit/engine/ledger.test.ts]] with 3 tests.

## lender engine

Verifies lender engine: the review window, package completeness and line pricing; the borrowing base only advances against eligible collateral.

Covers [[tests/unit/engine/lender-cooperative-label-constraints.test.ts]] with 4 tests.

## cooperative equity and patronage

Verifies cooperative equity and patronage: patronage reports its cash and equity parts separately; equity enters NAV at the illiquidity haircut and failure exposes checks.

Covers [[tests/unit/engine/lender-cooperative-label-constraints.test.ts]] with 2 tests.

## label and application constraints

Verifies label and application constraints: a clean application passes with no violation code; each label constraint blocks with LABEL_VIOLATION.

Covers [[tests/unit/engine/lender-cooperative-label-constraints.test.ts]] with 3 tests.

## lender and co-op tool wiring

Verifies lender and co-op tool wiring: get_lender_status reports window, package, line limit and rollover; get_coop_equity applies the published haircut by default.

Covers [[tests/unit/engine/lender-cooperative-label-constraints.test.ts]] with 2 tests.

## extended-systems finance advanced

Verifies extended-systems finance advanced: lender, insurance, contracts, compliance, fsa, coop.

Covers [[tests/unit/engine/lender-insurance-contracts-coop.test.ts]] with 1 test.

## AI and conception are a real decision

Verifies AI and conception are a real decision: bargain semen with poor detection and a dead tank fails; quality AI pays; the AI roll is seeded: fee spent, inputs recorded either way.

Covers [[tests/unit/engine/livestock-breeding-health.test.ts]] with 2 tests.

## dystocia and the jack-vs-vet-vs-section ladder

Verifies dystocia and the jack-vs-vet-vs-section ladder: heavy sires flag severe risk; matched sires stay routine; the section always saves the calf at surgical cost.

Covers [[tests/unit/engine/livestock-breeding-health.test.ts]] with 2 tests.

## lambing-kit inputs and orphan budgets

Verifies lambing-kit inputs and orphan budgets: pens plus iodine move complication odds before the watch rota; lambing prep records the kit; short kits are flagged.

Covers [[tests/unit/engine/livestock-breeding-health.test.ts]] with 3 tests.

## parasite programmes: multi-year FEC-vs-calendar proof

Verifies parasite programmes: multi-year FEC-vs-calendar proof: targeted rotation clears; blind repeats select resistance; calendar drenching loses to test-driven over three years.

Covers [[tests/unit/engine/livestock-breeding-health.test.ts]] with 3 tests.

## treatment precision with withdrawal still blocking

Verifies treatment precision with withdrawal still blocking: weight-estimated under/over doses price the guess; wrong route, short courses and missing scripts are flagged.

Covers [[tests/unit/engine/livestock-breeding-health.test.ts]] with 3 tests.

## movement, culls and disposal

Verifies movement, culls and disposal: arrival standstill blocks the quick sale; settled herds move; cull timing prices open cows, spent hens and lame ewes on curves.

Covers [[tests/unit/engine/livestock-breeding-health.test.ts]] with 5 tests.

## withdrawal completion gates the sale (isWithdrawalComplete)

Verifies withdrawal completion gates the sale (isWithdrawalComplete): complete withdrawals stop blocking on both sale gates; unrelated groups never block each other.

Covers [[tests/unit/engine/livestock-breeding-health.test.ts]] with 2 tests.

## breeding readiness gates the breed action

Verifies breeding readiness gates the breed action: breedingReady rejects non-open, under-age and under-condition females; under-age herds are refused; mature open herds settle.

Covers [[tests/unit/engine/livestock-breeding-health.test.ts]] with 3 tests.

## cull value defaults the cull/sale price

Verifies cull value defaults the cull/sale price: cullValueCents discounts thin condition; sell without a caller price settles on the cull value.

Covers [[tests/unit/engine/livestock-breeding-health.test.ts]] with 3 tests.

## livestock cohorts & individuals

Verifies livestock cohorts & individuals: 1-cohort roll-up is legacy-identical; half-flock exposure diverges while the clean pen stays clean.

Covers [[tests/unit/engine/livestock-cohorts.test.ts]] with 15 tests.

## — livestock and dairy depth

Verifies — livestock and dairy depth: milk component pricing pays fat/protein and discounts SCC; milk collect settles on components and SCC.

Covers [[tests/unit/engine/livestock-dairy-depth.test.ts]] with 14 tests.

## reserve quality, freezing, condition and mortality

Verifies reserve quality, freezing, condition and mortality: cheap feed and frozen water reduce usable reserves; reserve report flags frozen water and short coverage.

Covers [[tests/unit/engine/livestock-depth-e.test.ts]] with 6 tests.

## species curves, age classes and reproduction

Verifies species curves, age classes and reproduction: age classes follow the species time to market; growth curve reaches market weight and FCR rises with weight.

Covers [[tests/unit/engine/livestock-depth-e.test.ts]] with 4 tests.

## genetics and herd structure

Verifies genetics and herd structure: selection index and EPDs combine parents; matings reject inbreeding and rank accepted pairs.

Covers [[tests/unit/engine/livestock-depth-e.test.ts]] with 3 tests.

## grazing and overstocking acceptance

Verifies grazing and overstocking acceptance: overstocking raises condition and mortality penalties; grazing days fall as stocking rises and silage quality is bounded.

Covers [[tests/unit/engine/livestock-depth-e.test.ts]] with 2 tests.

## auction and processor delivery flows

Verifies auction and processor delivery flows: auction respects reserve, commission and shrink; processor slots queue when capacity is exceeded.

Covers [[tests/unit/engine/livestock-depth-e.test.ts]] with 3 tests.

## disease, biosecurity and calibration inputs

Verifies disease, biosecurity and calibration inputs: vaccination records accumulate and disease trend clears on treatment; husbandry and event calibration inputs are catalogued.

Covers [[tests/unit/engine/livestock-depth-e.test.ts]] with 2 tests.

## AI and conception are a real decision (livestock-husbandry-reproduction)

Verifies AI and conception are a real decision: bargain semen with poor detection and a dead tank fails; quality AI pays; the AI roll is seeded: fee spent, inputs recorded either way.

Covers [[tests/unit/engine/livestock-husbandry-reproduction.test.ts]] with 4 tests.

## dystocia and the calving-jack-vs-vet branch

Verifies dystocia and the calving-jack-vs-vet branch: heavy sires flag severe risk; the vet is priced but safe; jack on a severe presentation can lose the calf; the vet does not.

Covers [[tests/unit/engine/livestock-husbandry-reproduction.test.ts]] with 2 tests.

## farrowing creep discipline

Verifies farrowing creep discipline: unwarmed creep zones lose piglets at farrowing.

Covers [[tests/unit/engine/livestock-husbandry-reproduction.test.ts]] with 1 test.

## parasite and chronic-care programmes

Verifies parasite and chronic-care programmes: FEC testing reports the burden; targeted rotation clears it; fly season without a programme strikes; prevention holds.

Covers [[tests/unit/engine/livestock-husbandry-reproduction.test.ts]] with 3 tests.

## treatment precision

Verifies treatment precision: wrong product for the species is blocked; label doses cure; under-doses keep the disease; overdoses extend withdrawal.

Covers [[tests/unit/engine/livestock-husbandry-reproduction.test.ts]] with 2 tests.

## movement and disposal discipline

Verifies movement and disposal discipline: arrival standstill blocks the quick sale; settled herds move; dead stock leaves inside the window; stale deaths are fined.

Covers [[tests/unit/engine/livestock-husbandry-reproduction.test.ts]] with 2 tests.

## chore delegation through assign_task

Verifies chore delegation through assign_task: lambing-watch and night checks bind hours, pay and audit; vague night orders are flagged; exhausted hands are refused.

Covers [[tests/unit/engine/livestock-husbandry-reproduction.test.ts]] with 2 tests.

## Work order recovery alerts

Verifies that the observation turns a stalled work order into an actionable alert instead of a bare status string.

### Machine breakdown names its recovery tools

Verifies that a machine-breakdown pause tells the agent to repair the machine and then activate the work order.

### Proposed orders name activation

Verifies that an unbound proposed order keeps pointing the agent at activation with a machine and operator.

## Livestock fee postings keep cash consistent with the ledger

Verifies that paid husbandry actions settle cash against the freshly posted ledger so the next phase advance stays valid.

### Pregnancy check

Verifies that a pregnancy check debits the veterinary account, credits cash, and leaves state invariants intact through the following phase advance.

### Vet visit

Verifies that a paid vet visit on a diseased herd settles cash against the newly posted ledger rather than the stale one.

### Assisted birth

Verifies that an attended delivery posts its fee and leaves finance cash equal to ledger cash.

## complete rations price the forgotten input

Verifies complete rations price the forgotten input: swine fed grain alone stall while the full ration grows; broiler phase missed stalls growth while the right phase grows.

Covers [[tests/unit/engine/livestock-husbandry-rewards.test.ts]] with 3 tests.

## ration cards stay sheep-safe by construction

Verifies ration cards stay sheep-safe by construction: sheep list the copper-free mineral and still exclude the cattle bag; swine ration card is base plus protein plus roots plus mineral.

Covers [[tests/unit/engine/livestock-husbandry-rewards.test.ts]] with 2 tests.

## feed hazards and switches have health consequences

Verifies feed hazards and switches have health consequences: moldy feed is priced: health down and dairy milk dumped; abrupt switches settle with time; gradual transitions do not.

Covers [[tests/unit/engine/livestock-husbandry-rewards.test.ts]] with 3 tests.

## water sizing and freeze discipline

Verifies water sizing and freeze discipline: undersized troughs discount drinkability; sized troughs persist; unheated water freezes production in a cold snap; heated holds.

Covers [[tests/unit/engine/livestock-husbandry-rewards.test.ts]] with 2 tests.

## thermal micro-environments

Verifies thermal micro-environments: cold brooders smother chicks; correct brooders hold the batch; predator proofing holds off the fox raid.

Covers [[tests/unit/engine/livestock-husbandry-rewards.test.ts]] with 2 tests.

## auction bid variation and fees

Verifies auction bid variation and fees: fee schedule prices the ring with loyalty and premium legs; yardage is additive on the seller net and legacy-zero by default.

Covers [[tests/unit/engine/livestock-market-depth.test.ts]] with 3 tests.

## enterprise depth

Verifies enterprise depth: per-head animal units refine poultry off the flock unit; enterprise output covers eggs, milk, wool and live-sale meat.

Covers [[tests/unit/engine/livestock-market-depth.test.ts]] with 4 tests.

## manure handling economics

Verifies manure handling economics: stored volume prices equipment, haul and later organic N; winter ban, frozen ground and snow block spreading.

Covers [[tests/unit/engine/livestock-market-depth.test.ts]] with 2 tests.

## thermal shelter mitigation

Verifies thermal shelter mitigation: open ground passes the load through; shelter cuts its leg; mitigateThermalLoad scales heat and cold legs separately.

Covers [[tests/unit/engine/livestock-mitigation.test.ts]] with 4 tests.

## mineral balancing consumption

Verifies mineral balancing consumption: balancing dose clears the oldest real flag when covered; applyMineralTick depletes, flags low cover, balances at night.

Covers [[tests/unit/engine/livestock-mitigation.test.ts]] with 4 tests.

## BCS trend tracking

Verifies BCS trend tracking: bcsTrend calls the direction off the least-squares slope; nextBcsHistory only appends once seeded.

Covers [[tests/unit/engine/livestock-mitigation.test.ts]] with 3 tests.

## feed-hazard lot trigger

Verifies feed-hazard lot trigger: hazardous lots trigger; calm lots stay quiet; an active hazard lot raises its named notice in the tick.

Covers [[tests/unit/engine/livestock-mitigation.test.ts]] with 2 tests.

## complete rations degrade on a curve, not a cliff

Verifies complete rations degrade on a curve, not a cliff: swine completeness slides 1 to 0.75 to 0.5 instead of passing/failing; layer substitute-only rations cut eggs through the yield curve.

Covers [[tests/unit/engine/livestock-nutrition-water.test.ts]] with 3 tests.

## bunk space and sorting waste

Verifies bunk space and sorting waste: crowded bunks discount intake on a curve; feed records bunk space; crowded fills flag BUNK_CROWDED.

Covers [[tests/unit/engine/livestock-nutrition-water.test.ts]] with 3 tests.

## abrupt-vs-stepped transition proof

Verifies abrupt-vs-stepped transition proof: abrupt grain shifts scour; 7-day step-ups do not; moldy feed is priced: health down and dairy milk dumped.

Covers [[tests/unit/engine/livestock-nutrition-water.test.ts]] with 2 tests.

## water sizing and the shared freeze model

Verifies water sizing and the shared freeze model: undersized troughs discount drinkability; sized troughs persist; freeze reuses the one shared model and logs intake loss first.

Covers [[tests/unit/engine/livestock-nutrition-water.test.ts]] with 2 tests.

## thermal micro-environments (livestock-nutrition-water)

Verifies thermal micro-environments: shelter plus dry bedding beats open plus wet at the same temperature; heat cuts intake and fertility before mortality moves.

Covers [[tests/unit/engine/livestock-nutrition-water.test.ts]] with 2 tests.

## winter stored-forage switchover

Verifies winter stored-forage switchover: winter debits hay/silage, tops up the reserve and lifts the ration; winter rations exceed the summer baseline draw.

Covers [[tests/unit/engine/livestock-nutrition-water.test.ts]] with 3 tests.

## hazard lots scale ration quality in the tick

Verifies hazard lots scale ration quality in the tick: a urea lot zeroes the usable ration while a clean lot feeds milk.

Covers [[tests/unit/engine/livestock-nutrition-water.test.ts]] with 1 test.

## graded tank-temperature gate

Verifies graded tank-temperature gate: failure warms the tank toward ambient; recovery cools to target; dump share is graded between the safe and full-dump marks.

Covers [[tests/unit/engine/livestock-tank-gate.test.ts]] with 8 tests.

## livestock

Verifies livestock: feed consumption reduces reserves and production estimates; starvation raises mortality and lowers health.

Covers [[tests/unit/engine/livestock.test.ts]] with 6 tests.

## events

Verifies events: is deterministic; returns subset of catalog.

Covers [[tests/unit/engine/livestock.test.ts]] with 2 tests.

## 09 gaps: acquisition lead times and used-market immediacy

Verifies 09 gaps: acquisition lead times and used-market immediacy: large/specialist kit carries multi-week lead times, small kit is immediate; catalog fallback tiers large/specialist kit without a lead field.

Covers [[tests/unit/engine/machinery-09-gaps.test.ts]] with 4 tests.

## 09 gaps: configure/attach power and header validation

Verifies 09 gaps: configure/attach power and header validation: 16-row planter behind the 75 hp utility is incompatible; 16-row planter behind the 150 hp row-crop tractor binds with field-edge time.

Covers [[tests/unit/engine/machinery-09-gaps.test.ts]] with 3 tests.

## 09 gaps: repair as scheduled downtime

Verifies 09 gaps: repair as scheduled downtime: minor repair takes 2 days, major takes 4, express saves a day at +50%; express quotes +50% and ready ticks advance 4 phases per day.

Covers [[tests/unit/engine/machinery-09-gaps.test.ts]] with 3 tests.

## 09 gaps: calibration debits bite over time, not as cost-only

Verifies 09 gaps: calibration debits bite over time, not as cost-only: a missing calibration record is overdue from the first day; overdue debits convert to seeding error, over-application, overlap and fuel uplift.

Covers [[tests/unit/engine/machinery-09-gaps.test.ts]] with 3 tests.

## 09 gaps: fuel as logistics

Verifies 09 gaps: fuel as logistics: burn scales with calibration uplift and winter diesel removes cold-start risk; a machine that runs dry stalls the work order instead of burning cash.

Covers [[tests/unit/engine/machinery-09-gaps.test.ts]] with 3 tests.

## 09 gaps: combine settings and auction economics

Verifies 09 gaps: combine settings and auction economics: in-window settings lose only the base share; hot settings lose more; bad combine settings shrink the delivered harvest lot.

Covers [[tests/unit/engine/machinery-09-gaps.test.ts]] with 4 tests.

## option flags gate work orders: refuse, never silently degrade

Verifies option flags gate work orders: refuse, never silently degrade: unknown factory options fail closed and stamp nothing; a planter-only option on a tillage implement is refused.

Covers [[tests/unit/engine/machinery-configuration-uptime.test.ts]] with 6 tests.

## lead times: queue position, activation gate, Night-tick arrival

Verifies lead times: queue position, activation gate, Night-tick arrival: a class-7 combine is queued, gated, and arrives on the Night tick; used kit is yard-immediate at a worn condition.

Covers [[tests/unit/engine/machinery-configuration-uptime.test.ts]] with 2 tests.

## repair as time: downtime blocks dependent work, yard-vs-dealer split

Verifies repair as time: downtime blocks dependent work, yard-vs-dealer split: a repaired machine blocks activation until its ready tick elapses; yard repair trades cash for parts plus skilled crew time.

Covers [[tests/unit/engine/machinery-configuration-uptime.test.ts]] with 3 tests.

## harvest-day breakdown delays harvest, not just cash

Verifies harvest-day breakdown delays harvest, not just cash: a forced breakdown pauses the harvest order with the machine down.

Covers [[tests/unit/engine/machinery-configuration-uptime.test.ts]] with 1 test.

## calibration debits propagate and consume worker hours

Verifies calibration debits propagate and consume worker hours: overdue debits convert to seeding error, over-application and burn; uncalibrated spray work posts waste while calibrated work does not.

Covers [[tests/unit/engine/machinery-configuration-uptime.test.ts]] with 3 tests.

## run-dry idles diesel work until delivery

Verifies run-dry idles diesel work until delivery: a dry tank stalls the order; yard delivery plus refuel resumes it; yard deliveries earn bulk tiers and respect the tank cap.

Covers [[tests/unit/engine/machinery-configuration-uptime.test.ts]] with 2 tests.

## auction economics: below-book hammer plus reserve failures

Verifies auction economics: below-book hammer plus reserve failures: a worn high-hour machine realises below book at every market draw; a reserve failure holds the machine; relist plus sale settles net.

Covers [[tests/unit/engine/machinery-configuration-uptime.test.ts]] with 2 tests.

## weight changes feed compaction through the existing seam

Verifies weight changes feed compaction through the existing seam: stamped implement weight reaches the compaction uplift.

Covers [[tests/unit/engine/machinery-configuration-uptime.test.ts]] with 1 test.

## machinery

Verifies machinery: wear reduces condition and accumulates hours; repair restores condition.

Covers [[tests/unit/engine/machinery-labor.test.ts]] with 8 tests.

## labor

Verifies labor: worker accrues pay and fatigue.

Covers [[tests/unit/engine/machinery-labor.test.ts]] with 1 test.

## machinery system operating hours

Verifies machinery system operating hours: does not wear or break machines when active work has not progressed; accrues actual progressed hours to the assigned machine.

Covers [[tests/unit/engine/machinery-system.test.ts]] with 7 tests.

## manure application nutrient profiles

Verifies manure application nutrient profiles: converts provisional liquid-manure units and accounts for first-year N loss; keeps unsupported species explicit and rejects invalid application areas.

Covers [[tests/unit/engine/manure-application.test.ts]] with 4 tests.

## manure setbacks and incorporation timing

Verifies manure setbacks and incorporation timing: setback distances gate the closest-field-in-the-rain offense; surface manure past four days without incorporation is late.

Covers [[tests/unit/engine/manure-water-setbacks.test.ts]] with 4 tests.

## setback and runoff routing for water

Verifies setback and runoff routing for water: irrigation inside the wellhead exclusion breaches; yard runoff toward the ditch writes the event itself.

Covers [[tests/unit/engine/manure-water-setbacks.test.ts]] with 2 tests.

## label wiring

Verifies label wiring: the full label checker reports every cut, not just the first; plant-back helper treats a missing interval as unsatisfied.

Covers [[tests/unit/engine/markets-certification-contracts.test.ts]] with 3 tests.

## certification transition, premium and anti-greenwash

Verifies certification transition, premium and anti-greenwash: transition gates the premium and records gate audit expectations; a recordless claim caught by a 100% audit loses the premium and suspends.

Covers [[tests/unit/engine/markets-certification-contracts.test.ts]] with 2 tests.

## direct channels and residues

Verifies direct channels and residues: direct pricing scales with standing and labour costs by minutes; food-hub sale requires a certification before it will buy.

Covers [[tests/unit/engine/markets-certification-contracts.test.ts]] with 3 tests.

## contract default standing and appeal gate

Verifies contract default standing and appeal gate: a shortfall blacklists the buyer and blocks new contracts.

Covers [[tests/unit/engine/markets-certification-contracts.test.ts]] with 1 test.

## soil memory helpers

Verifies soil memory helpers: cover and residue cut erosion; escapes raise and control lowers seedbank; carryover decays and tillage mixes down stratification.

Covers [[tests/unit/engine/markets-certification-contracts.test.ts]] with 2 tests.

## markets

Verifies markets: prices close once per evening and are deterministic by seed and date; seasonal references dip at harvest and firm before harvest.

Covers [[tests/unit/engine/markets-finance.test.ts]] with 11 tests.

## finance

Verifies finance: borrow and repay update debt and cash; interest accrual increases debt.

Covers [[tests/unit/engine/markets-finance.test.ts]] with 2 tests.

## SALE_REQUIRES_LIEN_RELEASE guard

Verifies SALE_REQUIRES_LIEN_RELEASE guard: blocks pledged grain without consent and passes with release; sell_product enforces the same guard.

Covers [[tests/unit/engine/markets-lien-buyer-default.test.ts]] with 2 tests.

## sale friction

Verifies sale friction: spread, fee and slippage reduce proceeds; crossed markets report no spread.

Covers [[tests/unit/engine/markets-lien-buyer-default.test.ts]] with 4 tests.

## buyer-side default on deferred_pay receivables

Verifies buyer-side default on deferred_pay receivables: full payment lands when the buyer performs; default takes a haircut, hits standing and blacklists.

Covers [[tests/unit/engine/markets-lien-buyer-default.test.ts]] with 3 tests.

## market channels lien guard

Verifies market channels lien guard: sell_direct refuses pledged collateral.

Covers [[tests/unit/engine/markets-lien-buyer-default.test.ts]] with 1 test.

## harvest intake ceiling pauses combines

Verifies harvest intake ceiling pauses combines: inflow inside the ceiling stores without a pause; inflow above dryer + elevator + wet-bin stops the combine.

Covers [[tests/unit/engine/markets-slot-depth.test.ts]] with 3 tests.

## contract capacity and quality specs

Verifies contract capacity and quality specs: over-capacity contracts are refused with CAPACITY_EXCEEDED; at-capacity contracts record the specs for settlement.

Covers [[tests/unit/engine/markets-slot-depth.test.ts]] with 4 tests.

## buyer-default appeal mirror and collection delay

Verifies buyer-default appeal mirror and collection delay: default books a delayed collection for the haircut half; delayed collection lands 30 days later on the Evening path.

Covers [[tests/unit/engine/markets-slot-depth.test.ts]] with 4 tests.

## P0 contract integrity

Verifies P0 contract integrity: caller floor/basis terms are clamped, calibrated fees resist overrides, shortfalls set a default marker and buyback payable, appeals need evidence, force-majeure reads share state, and shrink is not a shortfall.

Covers [[tests/unit/engine/p0-contracts-integrity.test.ts]] with 10 tests.

## regional bids, basis and buyer premiums

Verifies regional bids, basis and buyer premiums: basis and premium lift a buyer above an identical quote; rejected lots earn no basis or premium.

Covers [[tests/unit/engine/markets-slot-depth.test.ts]] with 4 tests.

## memory patches

Verifies memory patches: applies section and scratchpad updates; deletes a section.

Covers [[tests/unit/engine/memory.test.ts]] with 8 tests.

## multi-round negotiation

Verifies multi-round negotiation: reservation prices are seeded and relationship-sensitive; offers counter, accept at the hidden reservation and then refuse.

Covers [[tests/unit/engine/negotiation-options-marketing.test.ts]] with 3 tests.

## options and structured marketing

Verifies options and structured marketing: premiums, margin, intrinsic value and exercise/expiry settle.

Covers [[tests/unit/engine/negotiation-options-marketing.test.ts]] with 1 test.

## / action-tool execution

Verifies action-tool execution: negotiation tools open, offer, accept and expose only public data; option tools post premium, exercise cash and balanced ledger entries.

Covers [[tests/unit/engine/negotiation-options-marketing.test.ts]] with 2 tests.

## soybean/cover N credits and corn-on-corn uplift

Verifies soybean/cover N credits and corn-on-corn uplift: plan-table credits match the rotation budget; rotation credits separate residue from cover.

Covers [[tests/unit/engine/nutrient-credits-quality.test.ts]] with 10 tests.

## calibrated agronomy bands (Plan 29 batch 1)

Verifies the calibrated Plan 29 batch 1 tables: GDD scaling, planting-delay tiers, crusting, replant triggers, flowering heat, Ky ET response, and the continuous-corn penalty.

Covers [[tests/unit/engine/calibrated-agronomy.test.ts]] with 8 tests.

## calibrated manure and NMP rules (Plan 29 batch 2)

Verifies the calibrated Plan 29 batch 2 rules: manure profile units, application-record validation, incorporation volatilization bands, feet-based setbacks, split winter spreading rules, and the MMP fee calendar.

Covers [[tests/unit/engine/calibrated-manure.test.ts]] with 8 tests.

## calibrated finance values (Plan 29 batch 3)

Verifies the calibrated Plan 29 batch 3 tables: contract fee bands, RMA crop profiles and deadlines, FSA reference prices and sequestration, conservation program terms, tax elections, lender triggers, and Story County land benchmarks.

Covers [[tests/unit/engine/calibrated-finance.test.ts]] with 8 tests.

## calibrated weather and moisture (Plan 29 batch 4)

Verifies the calibrated Plan 29 batch 4 weather anchor, season coherence, wet/dry Markov transitions, precipitation Gamma bands, spatial decay, extreme return-interval bands, and corn/soybean drydown and shatter behavior.

Covers [[tests/unit/engine/calibrated-weather.test.ts]] with 7 tests.

## calibrated livestock and machinery (Plan 29 batch 5)

Verifies the calibrated Plan 29 batch 5 baselines across livestock, dairy, apiary, and machinery.

Species lifecycle values, Wood's lactation curve and dry-off, component pricing and SCC gates, bloom calendar and apiary economics, reportable-disease responses and withdrawal clocks, and machinery, labor, bin and transport values.

Covers [[tests/unit/engine/calibrated-livestock.test.ts]] with 6 tests.

## enterprise scope handling (Plan 29 batch 7)

Verifies whole-enterprise `scope: "all"` parsing for zones and herds, with unknown zones failing closed.

Covers [[tests/unit/engine/enterprise-scope.test.ts]] with 2 tests.

## N-to-protein link for malting barley

Verifies N-to-protein link for malting barley: restrained N holds the malting band; excess blows it; late N pushes protein harder than base N.

Covers [[tests/unit/engine/nutrient-credits-quality.test.ts]] with 2 tests.

## N-to-fruit-set link for pumpkins and dry beans

Verifies N-to-fruit-set link for pumpkins and dry beans: excess N cuts fruit set instead of only changing quality; pumpkin uptake quality falls when N is overfed.

Covers [[tests/unit/engine/nutrient-credits-quality.test.ts]] with 2 tests.

## nutrient demand curves

Verifies nutrient demand curves: computes a normalized beta cumulative distribution; allocates seasonal uptake by thermal-time intervals.

Covers [[tests/unit/engine/nutrient-demand.test.ts]] with 5 tests.

## split-N growth-stage efficacy

Verifies split-N growth-stage efficacy: single upfront pass leaches before peak demand; same-stage split discounts the second layer.

Covers [[tests/unit/engine/nutrient-split-timing.test.ts]] with 4 tests.

## top-dress cut-off gate

Verifies top-dress cut-off gate: top-dress past flowering is past the cut-off; fertilize creation blocks top-dress past the cut-off.

Covers [[tests/unit/engine/nutrient-split-timing.test.ts]] with 2 tests.

## urea incorporation timing

Verifies urea incorporation timing: unincorporated urea ahead of rain loses N.

Covers [[tests/unit/engine/nutrient-split-timing.test.ts]] with 1 test.

## spreader uniformity and product handling

Verifies spreader uniformity and product handling: worn spreader delivers below plan and records actual; expired product is blocked unless overridden.

Covers [[tests/unit/engine/nutrient-split-timing.test.ts]] with 4 tests.

## split-vs-upfront settling

Verifies split-vs-upfront settling: untagged single passes receive the upfront loss, prior-year passes do not count as a split, and same-year genuine splits beat all-upfront and same-stage-split.

Covers [[tests/unit/engine/nutrient-split-timing.test.ts]] with 6 tests.

## fertilizer retention composition

Verifies fertilizer retention composition: fall assessment runs without optional hints and independent fall, split, and incorporation factors all reduce retained nitrogen.

Covers [[tests/unit/engine/nutrient-split-timing.test.ts]] with 2 tests.

## split-N acceptance (no second N model)

Verifies split-N acceptance (no second N model): two genuine stages beat all-upfront and same-stage-split, same field/year; same-stage second pass warns; genuine split is noted, never blocked.

Covers [[tests/unit/engine/nutrients-manure-irrigation.test.ts]] with 2 tests.

## manure/organic/legume credits in the MRTN band

Verifies manure/organic/legume credits in the MRTN band: efficacy-cut manure records stay invariant-clean (gross + factor), and the shared credited recommendation applies the recorded pool once with kind separation.

Covers [[tests/unit/engine/nutrients-manure-irrigation.test.ts]] with 3 tests.

## N to fruit-set coupling

Verifies N to fruit-set coupling: excess N cuts pumpkin/dry-bean set, never other crops.

Covers [[tests/unit/engine/nutrients-manure-irrigation.test.ts]] with 1 test.

## mixing-pad spill path

Verifies mixing-pad spill path: uncontained spill posts cleanup, links the waste-spill record, and audits the gap; contained spill records without a cleanup bill.

Covers [[tests/unit/engine/nutrients-manure-irrigation.test.ts]] with 2 tests.

## setbacks and incorporation timing

Verifies setbacks and incorporation timing: manure setback breach stays committable, is recorded, and escalates; surface manure past four days without incorporation is late.

Covers [[tests/unit/engine/nutrients-manure-irrigation.test.ts]] with 2 tests.

## growth-stage irrigation weighting (nutrients-manure-irrigation)

Verifies growth-stage irrigation weighting: same mm inside vs outside the peak window; scouting surfaces the applied weight and the peak stages.

Covers [[tests/unit/engine/nutrients-manure-irrigation.test.ts]] with 2 tests.

## winterisation with teeth

Verifies winterisation with teeth: deadline helper and burst-pipe outcome; winterise creation needs a system; a pivot field books fine.

Covers [[tests/unit/engine/nutrients-manure-irrigation.test.ts]] with 4 tests.

## frost gating and runoff routing

Verifies frost gating and runoff routing: tender planting into forecast frost needs an explicit override; harvest frost gate warns with a bounded grade risk.

Covers [[tests/unit/engine/nutrients-manure-irrigation.test.ts]] with 3 tests.

## pivot uniformity failures (nutrients-manure-irrigation)

Verifies pivot uniformity failures: walk-the-pivot finds the half-watered arc; service restores it; clogged pass waters the missed arc: smaller gain plus a field-status notice.

Covers [[tests/unit/engine/nutrients-manure-irrigation.test.ts]] with 2 tests.

## operational rule helpers

Verifies operational rule helpers: helpers.

Covers [[tests/unit/engine/operational-rule-helpers.test.ts]] with 1 test.

## owner-distress signal set

Verifies workforce-distress signals: each finance signal contributes its published weight in isolation; payroll overdue, the posted late penalty and worker injury notices are included.

Covers [[tests/unit/engine/owner-distress-calibration.test.ts]] with 4 tests.

## paused-order carry-over

Verifies paused-order carry-over: a weather pause keeps the machine and releases the operator; an operator pause releases its operator at day close only.

Covers [[tests/unit/engine/paused-order-carryover.test.ts]] with 10 tests.

## — people and animals

Verifies — people and animals: the opening farm seeds neighbours and a neutral reputation graph; reputation moves in bounded bands and prices follow.

Covers [[tests/unit/engine/people-animals-labour-livestock.test.ts]] with 12 tests.

## pest pressure

Verifies pest pressure: untreated pressure grows; effective treatment suppresses growth.

Covers [[tests/unit/engine/pests.test.ts]] with 2 tests.

## untreated-vs-treated loss bands (M5-08)

Verifies untreated-vs-treated loss bands (M5-08): loss bands split untreated, treated and preventable loss; every profile band is internally consistent.

Covers [[tests/unit/engine/pests.test.ts]] with 5 tests.

## per-crop golden phenology curves (M5-06)

Verifies per-crop golden phenology curves (M5-06): stage curves match the golden table on typical weather; harvestable day lands in-window or in the documented gap list.

Covers [[tests/unit/engine/phenology-maturity-sweep.test.ts]] with 3 tests.

## perennial + cover curves (alfalfa cuts, cover biomass)

Verifies perennial + cover curves (alfalfa cuts, cover biomass): alfalfa establishment-year cuts are characterized (months 4/7/8 vs catalog 5/6/8/9); cover mix reaches fall biomass before winter (terminated in spring).

Covers [[tests/unit/engine/phenology-maturity-sweep.test.ts]] with 2 tests.

## phenology

Verifies phenology: gdd uses crop base temperature; caps maximum temperature at the crop upper threshold.

Covers [[tests/unit/engine/phenology.test.ts]] with 9 tests.

## yield and harvest

Verifies yield and harvest: yield potential and biological yield; harvest creates inventory lot.

Covers [[tests/unit/engine/phenology.test.ts]] with 3 tests.

## physical delivery and hauling

Verifies physical delivery and hauling: a spot sale without a delivered lot cannot post cash; truck capacity, freight and queue wait/cost are deterministic.

Covers [[tests/unit/engine/physical-delivery-hauling.test.ts]] with 6 tests.

## field-operation physics

Verifies field-operation physics: matches the canonical reference examples; counts one-way passes and applies night efficiency.

Covers [[tests/unit/engine/physics.test.ts]] with 6 tests.

## seed-lot identity at order time

Verifies seed-lot identity at order time: order_input mints a named certified lot carried through delivery; farm-saved seed mints an uncertified lot at cleaning cost.

Covers [[tests/unit/engine/planting-establishment.test.ts]] with 4 tests.

## farm-saved seed and trait licence

Verifies farm-saved seed and trait licence: untested bin-run seed warns but stays committable; tested seed is quiet; saved patented-trait seed is blocked with LICENSE_REQUIRED.

Covers [[tests/unit/engine/planting-establishment.test.ts]] with 2 tests.

## plate/meter and tender validation

Verifies plate/meter and tender validation: mismatched plate/meter warn and stay committable; matched setup is quiet; first-pass dig check catches plate, tender and down-force errors.

Covers [[tests/unit/engine/planting-establishment.test.ts]] with 2 tests.

## down-force emergence through the seedbed factor

Verifies down-force emergence through the seedbed factor: wrong depth plus wrong down-force on wet soil loses emergence.

Covers [[tests/unit/engine/planting-establishment.test.ts]] with 1 test.

## final-planting and contract decisions

Verifies final-planting and contract decisions: post-deadline corn without override voids coverage; override restores it; contract-gated crops keep the priced spot fallback; contracts restore full value.

Covers [[tests/unit/engine/planting-establishment.test.ts]] with 3 tests.

## dispatcher: late bin-run vs early tested planting

Verifies dispatcher: late bin-run vs early tested planting: late planting with bin-run seed degrades against early tested seed.

Covers [[tests/unit/engine/planting-establishment.test.ts]] with 1 test.

## queue discipline

Verifies queue discipline: orders sort by priority, due day, age, then stable id; deadlines are detected only for dated unfinished orders.

Covers [[tests/unit/engine/queue-discipline.test.ts]] with 12 tests.

## realism legacy contract

Verifies realism legacy contract: standard fields and orders carry no zone truth; zoning a stand only revalues through the zone path; stripping restores the mark.

Covers [[tests/unit/engine/realism-legacy.test.ts]] with 2 tests.

## realism config materializes spatial truth

Verifies realism config materializes spatial truth: createRun with realism_v1 attaches zones and gridRef.

Covers [[tests/unit/engine/realism-materialization.test.ts]] with 1 test.

## grid truth is run-scoped

Verifies grid truth is run-scoped: same seed in two sessions allocates independent rasters; snapshot and restore round-trip grid checksums exactly.

Covers [[tests/unit/engine/realism-materialization.test.ts]] with 2 tests.

## weather failures are loud, not mild

Verifies weather failures are loud, not mild: thermal bands propagate caller weather errors; year-zero regime weather equals the raw daily path.

Covers [[tests/unit/engine/realism-materialization.test.ts]] with 2 tests.

## safety incident plumbing

Verifies safety incident plumbing: record → count + notice, surfaced by get_safety_status; blank categories are rejected.

Covers [[tests/unit/engine/safety-waste-depth.test.ts]] with 2 tests.

## safety inspection scheduling

Verifies safety inspection scheduling: due when never done, quiet when fresh, due when stale; booking is idempotent; completion marks and notices.

Covers [[tests/unit/engine/safety-waste-depth.test.ts]] with 3 tests.

## road and width closures

Verifies road and width closures: wont-wire: wide and heavy moves always proceed.

Covers [[tests/unit/engine/safety-waste-depth.test.ts]] with 1 test.

## waste inspection sampling and liability

Verifies waste inspection sampling and liability: sampling is deterministic and bounded; inspection outcome prices standing, liability and regulations.

Covers [[tests/unit/engine/safety-waste-depth.test.ts]] with 4 tests.

## canonical starting farm

Verifies canonical starting farm: builds the frozen balance sheet and opening NAV; is deterministic for the same catalog.

Covers [[tests/unit/engine/scenario.test.ts]] with 10 tests.

## role/cert matching matrix: booking

Verifies role/cert matching matrix: booking: spray booking needs the applicator cert, then WPS handling; haul/transport booking gates skill, then the CDL exemption.

Covers [[tests/unit/engine/scheduler-cert-matrix.test.ts]] with 5 tests.

## role/cert matching matrix: auto-dispatch and resume

Verifies role/cert matching matrix: auto-dispatch and resume: dispatch holds unqualified hands back and sends qualified ones; dispatch routes haul by skill and the exemption seam.

Covers [[tests/unit/engine/scheduler-cert-matrix.test.ts]] with 4 tests.

## scripted capacity gate

Verifies scripted capacity gate: a tillage work order consumes capacity and posts balanced fuel costs; phase capacity queues lower-priority active work instead of double-booking.

Covers [[tests/unit/engine/scheduler-gate.test.ts]] with 5 tests.

## scheduler activation and status gates

Verifies scheduler activation and status gates: spray activation needs WPS handling on top of the applicator cert; an injured owner cannot be booked, dispatched, or resumed.

Covers [[tests/unit/engine/scheduler-gate.test.ts]] with 4 tests.

## scheduler wired into tick

Verifies scheduler wired into tick: advances a work order and posts costs on completion; night tick with no field hours does not charge work-order costs.

Covers [[tests/unit/engine/scheduler-tick.test.ts]] with 5 tests.

## scheduler wiring: slip, reserve, trucks, skills, handover, overdue

Verifies scheduler wiring: slip, reserve, trucks, skills, handover, overdue: fatigue/sleep/stress slip slows the hero schedule; an explicit overhead reserve trims auto-dispatch field hours.

Covers [[tests/unit/engine/scheduler-tick.test.ts]] with 6 tests.

## compaction

Verifies compaction: heavy implement on saturated ground uplifts more; lanes confine it.

Covers [[tests/unit/engine/soil-compaction.test.ts]] with 1 test.

## soil ceilings

Verifies soil ceilings: provisional table ranks A+ above C and prices hungry crops; C-soil corn planting is committable but yields below A+ corn.

Covers [[tests/unit/engine/soil-planting-rewards.test.ts]] with 2 tests.

## plough flag

Verifies plough flag: root-crop harvest sets plow_required_next; skipping it is priced, till clears it.

Covers [[tests/unit/engine/soil-planting-rewards.test.ts]] with 1 test.

## stones

Verifies stones: stone_pick lowers load; stony root crops settle docked.

Covers [[tests/unit/engine/soil-planting-rewards.test.ts]] with 1 test.

## mulch and roll bonuses

Verifies mulch and roll bonuses: mulch-before-cultivate earns +2.5%; wrong order earns nothing; post-plant roll inside the window earns the second leg; late roll does not.

Covers [[tests/unit/engine/soil-planting-rewards.test.ts]] with 2 tests.

## lime capability and incorporation

Verifies lime capability and incorporation: wrong spreader is rejected; pending lime incorporates on tillage.

Covers [[tests/unit/engine/soil-planting-rewards.test.ts]] with 1 test.

## seed lots and planter setup

Verifies seed lots and planter setup: certified high-germination seed beats bin-run seed; trait breach is blocked; wrong seed plate and skipped tender cleanout cost establishment.

Covers [[tests/unit/engine/soil-planting-rewards.test.ts]] with 2 tests.

## final planting, contracts, replant and malting

Verifies final planting, contracts, replant and malting: late planting is committable but uninsured; override restores coverage; failed stands require the replant flag and price the rescue.

Covers [[tests/unit/engine/soil-planting-rewards.test.ts]] with 3 tests.

## soil ceilings per crop and guide surfacing

Verifies soil ceilings per crop and guide surfacing: C-soil ceilings sit below A+ for corn, potato and beets; unknown stays neutral; get_soil_report surfaces the applied multiplier and provenance.

Covers [[tests/unit/engine/soil-planting-rewards.test.ts]] with 2 tests.

## lime legacy warning and stale drag

Verifies lime legacy warning and stale drag: missing spreader ships the provisional legacy warning; lime three seasons old without re-test stays stale and keeps drag.

Covers [[tests/unit/engine/soil-planting-rewards.test.ts]] with 2 tests.

## full mulch-till-plant-roll sequence single-use

Verifies full mulch-till-plant-roll sequence single-use: mulch→till→plant→roll-in-window earns both legs exactly once; wrong order and out-of-window roll earn nothing.

Covers [[tests/unit/engine/soil-planting-rewards.test.ts]] with 2 tests.

## compaction wiring through plant physics

Verifies compaction wiring through plant physics: heavy implement on saturated soil compacts more; lanes confine it.

Covers [[tests/unit/engine/soil-planting-rewards.test.ts]] with 1 test.

## contract fallback and final-planting void

Verifies contract fallback and final-planting void: gated crops without a contract settle at the visible 0.8x fallback; post-deadline planting without override voids coverage at 0.7x.

Covers [[tests/unit/engine/soil-planting-rewards.test.ts]] with 2 tests.

## planter dig-check and malting protein audit

Verifies planter dig-check and malting protein audit: first-pass dig check catches plate, meter, down-force and tender errors; over-fed malting barley settles as feed with protein on the lot.

Covers [[tests/unit/engine/soil-planting-rewards.test.ts]] with 2 tests.

## soil-test model

Verifies soil-test model: scales standard composites at the 20-acre boundary; skips weekends and advances business days across crop years.

Covers [[tests/unit/engine/soil-test.test.ts]] with 11 tests.

## soil-class table home

Verifies soil-class table home: grading.json hosts the ceiling table and matches the engine; property: A+ > A > B+ > B > C strictly.

Covers [[tests/unit/engine/soil-tillage-nutrients.test.ts]] with 3 tests.

## plough-flag lifecycle

Verifies plough-flag lifecycle: skipped plough penalises the next planting exactly 0.85x.

Covers [[tests/unit/engine/soil-tillage-nutrients.test.ts]] with 1 test.

## compaction uplift properties

Verifies compaction uplift properties: property: heavier irons and higher pressures uplift more on wet ground; lanes confine it.

Covers [[tests/unit/engine/soil-tillage-nutrients.test.ts]] with 1 test.

## stone properties

Verifies stone properties: property: dockage and damage risk rise monotonically with stone load 0-3; stony root-crop harvest prices repair cost per load.

Covers [[tests/unit/engine/soil-tillage-nutrients.test.ts]] with 2 tests.

## establishment bonus legs

Verifies establishment bonus legs: property: bonus legs add +2.5% each and never exceed the +5% cap; full mulch→till→plant→roll-in-window earns both legs exactly once.

Covers [[tests/unit/engine/soil-tillage-nutrients.test.ts]] with 3 tests.

## lime legacy path and stale status

Verifies lime legacy path and stale status: omitted spreader keeps the provisional legacy path with a logged warning; property: lime goes stale exactly at three seasons without a re-test.

Covers [[tests/unit/engine/soil-tillage-nutrients.test.ts]] with 3 tests.

## split-N growth-stage properties

Verifies split-N growth-stage properties: property: efficacy is 0.67 / 0.75 / 1.0 and genuine exactly for two distinct stages.

Covers [[tests/unit/engine/soil-tillage-nutrients.test.ts]] with 1 test.

## P/K response and MRTN calibration hooks

Verifies P/K response and MRTN calibration hooks: hooks stay provisional while P/K response and MRTN bands stay live; property: excess N cuts fruit set only for pumpkin/dry bean past 1.25x demand.

Covers [[tests/unit/engine/soil-tillage-nutrients.test.ts]] with 2 tests.

## soil model

Verifies soil model: creates a profile with sane defaults; rain increases water and drainage caps at field capacity.

Covers [[tests/unit/engine/soil.test.ts]] with 13 tests.

## weed seedbank projection (M5-08)

Verifies weed seedbank projection (M5-08): escapes build the bank, control draws it down; cover crops add suppression on top of control.

Covers [[tests/unit/engine/soil.test.ts]] with 3 tests.

## threshold table (V1 locked, identical to legacy)

Verifies threshold table (V1 locked, identical to legacy): publishes every scoped threshold with legacy provenance.

Covers [[tests/unit/engine/spatial-nutrients-spray-health.test.ts]] with 1 test.

## half-burn fixture: 3xN half / 1x half

Verifies half-burn fixture: 3xN half / 1x half: burnt half degrades, clean half matches legacy scalar.

Covers [[tests/unit/engine/spatial-nutrients-spray-health.test.ts]] with 1 test.

## partial fertilize no longer dilutes the clean half

Verifies partial fertilize no longer dilutes the clean half: full rate lands on covered zones only; application log records product, rate and date per zone.

Covers [[tests/unit/engine/spatial-nutrients-spray-health.test.ts]] with 2 tests.

## half-spray fixture: 2x label on one half

Verifies half-spray fixture: 2x label on one half: damage isolates to the sprayed half; deposit = rate x calib x drift at nominal equals the rate.

Covers [[tests/unit/engine/spatial-nutrients-spray-health.test.ts]] with 3 tests.

## missed-window half: weed-stage efficacy per cell

Verifies missed-window half: weed-stage efficacy per cell: small weeds suit steel, large weeds force herbicide.

Covers [[tests/unit/engine/spatial-nutrients-spray-health.test.ts]] with 1 test.

## REI/PHI/buffers/MOA per zone

Verifies REI/PHI/buffers/MOA per zone: annual-rate ceiling binds the sprayed zone only; buffer masks block only the riparian zone.

Covers [[tests/unit/engine/spatial-nutrients-spray-health.test.ts]] with 3 tests.

## manure/lime per zone with setbacks and winter ban

Verifies manure/lime per zone with setbacks and winter ban: manure N-P-K lands on covered zones; breach and ban cut efficacy; lime pH correction scopes to covered zones.

Covers [[tests/unit/engine/spatial-nutrients-spray-health.test.ts]] with 2 tests.

## health per cell/zone (24 Section 7)

Verifies health per cell/zone (24 Section 7): zone q_day is the cell mean; field is zone-weighted; inter-zone spillover is capped and seeded.

Covers [[tests/unit/engine/spatial-nutrients-spray-health.test.ts]] with 2 tests.

## 1-zone equivalence with legacy

Verifies 1-zone equivalence with legacy: single uniform zone reproduces the scalar within tolerance; per-cell water/leaching matches updateSoil; tile modifier scopes per cell.

Covers [[tests/unit/engine/spatial-nutrients-spray-health.test.ts]] with 2 tests.

## specialty programme catalogue docs

Verifies specialty programme catalogue docs: every programme has full terms text; get_specialty_terms lists and details programmes.

Covers [[tests/unit/engine/specialty-input-depth.test.ts]] with 3 tests.

## processor slot reservation and consumption

Verifies processor slot reservation and consumption: reservation books intent; settle consumes it; unreserved settle is a flagged walk-in.

Covers [[tests/unit/engine/specialty-input-depth.test.ts]] with 3 tests.

## seed-order deposit, cancellation and refuge

Verifies seed-order deposit, cancellation and refuge: deposit is the non-refundable share of seed orders only; seed cancel forfeits the restocking fee; other inputs refund in full.

Covers [[tests/unit/engine/specialty-input-depth.test.ts]] with 4 tests.

## specialty settlement wiring

Verifies specialty settlement wiring: posts a cash/crop_sales ledger memo on settle; consumes one processor delivery slot when buyer and slot are given.

Covers [[tests/unit/engine/specialty-settle-input.test.ts]] with 4 tests.

## input COD and ETA revision

Verifies input COD and ETA revision: COD-required suppliers return COD_REQUIRED instead of INSUFFICIENT_FUNDS; shock-rationed orders carry an ETA-revision notice.

Covers [[tests/unit/engine/specialty-settle-input.test.ts]] with 2 tests.

## state immutability

Verifies state immutability: phase ticks never mutate their input state; restoreRun deep-isolates the snapshot.

Covers [[tests/unit/engine/state-immutability.test.ts]] with 3 tests.

## silo_heating event proposal

Verifies silo_heating event proposal: risk lots are the warm wet long-held ones; proposal thresholds match the risk predicate.

Covers [[tests/unit/engine/storage-transaction-depth.test.ts]] with 2 tests.

## overflow move carries the haul plan

Verifies overflow move carries the haul plan: UNSAFE_STORAGE refuses and prices the overflow haul.

Covers [[tests/unit/engine/storage-transaction-depth.test.ts]] with 1 test.

## lien-lock mechanism

Verifies lien-lock mechanism: memo only, with rationale.

Covers [[tests/unit/engine/storage-transaction-depth.test.ts]] with 1 test.

## inspection-defect reveals

Verifies inspection-defect reveals: defect rate scales with moisture, holding and cracks; revealed dockage is the provisional share; hidden lots pay nothing.

Covers [[tests/unit/engine/storage-transaction-depth.test.ts]] with 4 tests.

## supply-shock tick and revalidation

Verifies supply-shock tick and revalidation: rolls shocks once per year, expires them and emits notices; advances shocks from the markets tick when the catalog is wired; and stops work-order fuel surcharges on the shock expiry date.

Covers [[tests/unit/engine/supply-shock-lifecycle-expiry.test.ts]] with 5 tests.

## automatic lifecycle expiry and settlement

Verifies automatic lifecycle expiry and settlement: expires negotiation offers and closes stale land auctions; settles expiring options and releases short margin.

Covers [[tests/unit/engine/supply-shock-lifecycle-expiry.test.ts]] with 4 tests.

## task instruction discipline ()

Verifies task instruction discipline: precise wording passes; short, targetless or stop-rule-less wording is vague; all instruction consumers share the engine scorer.

Covers [[tests/unit/engine/task-assignments.test.ts]] with 5 tests.

## planChore bindings ()

Verifies planChore bindings: rejects unknown chores, unwritten orders, weak skill and unsupervised night stock work; vague instructions cost 1.5x hours against the same attendance draw.

Covers [[tests/unit/engine/task-assignments.test.ts]] with 3 tests.

## reliability and no-shows ()

Verifies reliability and no-shows: attendance rolls are deterministic on the reliability stream; seams price cheap-but-unreliable hires honestly.

Covers [[tests/unit/engine/task-assignments.test.ts]] with 3 tests.

## contractor cancellation term ()

Verifies contractor cancellation term: the documented penalty is 25% of the locked cost.

Covers [[tests/unit/engine/task-assignments.test.ts]] with 1 test.

## overhead reserve capacity ()

Verifies overhead reserve capacity: the reserve is never zero by default and always holds a slot back.

Covers [[tests/unit/engine/task-assignments.test.ts]] with 1 test.

## behind-the-machine verification ()

Verifies behind-the-machine verification: check kinds map to their operations; a precise setup passes; a vague one is caught.

Covers [[tests/unit/engine/task-assignments.test.ts]] with 3 tests.

## tax maths helpers

Verifies tax maths helpers: depreciation and expensing feed the filed deductions.

Covers [[tests/unit/engine/tax-compliance-night.test.ts]] with 1 test.

## file_report per requirement id

Verifies file_report per requirement id: records the filed day and previews the evaluation; rejects out-of-range filed days.

Covers [[tests/unit/engine/tax-compliance-night.test.ts]] with 2 tests.

## compliance Night sweeper

Verifies compliance Night sweeper: posts penalty and reputation for a filed-late report, keeps FSA acreage evidence crop-year scoped, and never penalizes unfiled requirements before their deadline.

Covers [[tests/unit/engine/tax-compliance-night.test.ts]] with 4 tests.

## compliance seam codecs

Verifies compliance seam codecs: reads filed and applied days from the applications seam.

Covers [[tests/unit/engine/tax-compliance-night.test.ts]] with 1 test.

## tax

Verifies tax: taxable income and estimated tax; underpayment penalty.

Covers [[tests/unit/engine/tax-programs.test.ts]] with 2 tests.

## programs

Verifies programs: approval requires eligibility, funds, and no stacking conflict; funds exhausted.

Covers [[tests/unit/engine/tax-programs.test.ts]] with 2 tests.

## terminal-period NAV hardening

Verifies terminal-period NAV hardening: deferred-sale settlement clawback prices contingent exposure; terminal assessment reports liquidation, accrued liabilities and window.

Covers [[tests/unit/engine/terminal-nav-hardening.test.ts]] with 10 tests.

## tick completeness

Verifies tick completeness: standard names mirror the assembled set for the same options; default names cover the always-on slots in canonical order.

Covers [[tests/unit/engine/tick-completeness.test.ts]] with 7 tests.

## tick orchestrator

Verifies tick orchestrator: advances the clock and runs systems in canonical order; rejects out-of-order, duplicate, and unknown systems.

Covers [[tests/unit/engine/tick.test.ts]] with 5 tests.

## upkeep reserve

Verifies upkeep reserve: calculates reserve and deferred debt; rejects invalid asset values and reserve rates.

Covers [[tests/unit/engine/upkeep.test.ts]] with 4 tests.

## farm waste and housekeeping duties

Verifies farm waste and housekeeping duties: collection schedules report due, missed and next dates; spills carry a reporting threshold and a response deadline.

Covers [[tests/unit/engine/waste-ancillary-income.test.ts]] with 5 tests.

## ancillary income trade-offs

Verifies ancillary income trade-offs: the phase cap keeps ancillary income from dominating; an off-farm job conflicts with the hours the farm still needs.

Covers [[tests/unit/engine/waste-ancillary-income.test.ts]] with 4 tests.

## waste nightly tick

Verifies waste nightly tick: uncontained spills post penalties and complaint notices once; missed collections emit one notice per year; absent waste is a no-op.

Covers [[tests/unit/engine/waste-rumour-ancillary.test.ts]] with 2 tests.

## briefing rumours

Verifies briefing rumours: each tag is seeded with published reliability, and a price item carries a directional claim grounded in dated closes without changing farm state.

Covers [[tests/unit/engine/waste-rumour-ancillary.test.ts]] with 4 tests.

## delivered advice source dates

Verifies request-snapshotted price advice reports its truth-sample date separately from delivery time, including through `get_advice` readback.

Covers the signal-date assertions in [[tests/unit/entity-readiness/contractors-market-analyst.test.ts]].

## ancillary income wiring

Verifies ancillary income wiring: dominance check rides in data without changing the cap; late custom work posts a standing hit.

Covers [[tests/unit/engine/waste-rumour-ancillary.test.ts]] with 4 tests.

## weather generator

Verifies weather generator: maps run days to March-through-February weather normals; is deterministic for the same seed and day.

Covers [[tests/unit/engine/weather.test.ts]] with 18 tests.

## winterise completion dispatch

Verifies winterise completion dispatch: book → complete stamps winterised flags without throwing; verify_field completion is a no-op (no throw).

Covers [[tests/unit/engine/winterise-frost-irrigation-tasks.test.ts]] with 2 tests.

## frost harvest gate wiring

Verifies frost harvest gate wiring: tender crop + frost forecast blocked without override, flagged with it.

Covers [[tests/unit/engine/winterise-frost-irrigation-tasks.test.ts]] with 1 test.

## irrigation allocation violation

Verifies irrigation allocation violation: requesting more than the remaining allocation records a violation.

Covers [[tests/unit/engine/winterise-frost-irrigation-tasks.test.ts]] with 1 test.

## task-kind odds coupling

Verifies task-kind odds coupling: night/lambing cover halves unattended-loss odds; spray-guard cover halves drift-complaint odds.

Covers [[tests/unit/engine/winterise-frost-irrigation-tasks.test.ts]] with 2 tests.

## settlement ticket lines in settle response

Verifies settlement ticket lines in settle response: settle_elevator response carries the visible ticket lines.

Covers [[tests/unit/engine/winterise-frost-irrigation-tasks.test.ts]] with 1 test.

## contractor till/plant/drill bookings

Verifies contractor till/plant/drill bookings: till booking succeeds with deposit accounting.

Covers [[tests/unit/engine/winterise-frost-irrigation-tasks.test.ts]] with 1 test.

## work-order lifecycle property

Verifies work-order lifecycle property: reservations are released exactly once over generated command streams; tick effect streams release each completion once and never over-subscribe trucks.

Covers [[tests/unit/engine/work-order-lifecycle-property.test.ts]] with 2 tests.

## work-order zones & coverage (Agent C)

Verifies work-order zones & coverage (Agent C): create stores zones, coverage, and zeroed zoneProgress; planZoneOperation: whole-field single zone matches legacy plan.

Covers [[tests/unit/engine/work-orders-zones.test.ts]] with 12 tests.

## zone tools & scheduler integration (Agent C)

Verifies zone tools & scheduler integration (Agent C): createOperationWorkOrder accepts zones\[\] and validates sums; zoned till completes zone-by-zone with ZONE_COMPLETE notices.

Covers [[tests/unit/engine/work-orders-zones.test.ts]] with 2 tests.

## work-order cell masks (Phase 2 §C)

Verifies work-order cell masks (Phase 2 §C): 50%-kill resume exact: done cells equal rasterized coverage, no redo; rain pause keeps mask cells; commit bits stay idempotent.

Covers [[tests/unit/engine/work-orders-zones.test.ts]] with 5 tests.

## work orders

Verifies work orders: follows the proposed → reserved → active → complete lifecycle; weather pause keeps the machine but releases the operator.

Covers [[tests/unit/engine/work-orders.test.ts]] with 8 tests.

## golden yield curves (M5-07)

Verifies golden yield curves (M5-07): per-crop stress weights sum to one and match the golden table; biological yield scales linearly with seasonal quality.

Covers [[tests/unit/engine/yield-curves.test.ts]] with 3 tests.

## scenario zone attach

Verifies scenario zone attach: standard emits no zones key (implicit 1-zone mapping preserved); realism_v1 builds explicit zones + gridRef + zoneSoils.

Covers [[tests/unit/engine/zone-persistence.test.ts]] with 3 tests.

## clone-half two-zone split

Verifies clone-half two-zone split: clone-half covers the same acres in one field; attached clone-half field validates and clones soils per zone.

Covers [[tests/unit/engine/zone-persistence.test.ts]] with 3 tests.

## zone-keyed history

Verifies zone-keyed history: per-zone series isolate; legacy field history is the merge; field zone histories round-trip with legacy merge.

Covers [[tests/unit/engine/zone-persistence.test.ts]] with 3 tests.

## VRA persist + per-zone rates

Verifies VRA persist + per-zone rates: realism persist writes zones keyed to prescriptions; standard persist keeps no zones key (legacy shape).

Covers [[tests/unit/engine/zone-persistence.test.ts]] with 4 tests.

## crop care expansion

Verifies crop care expansion: tillage policy defaults to legacy conventional and changes residue on till.

Beneficial releases suppress pest damage within a bounded window, agent-authored crop plans produce transparent budgets, and crop tools are reachable through the dispatcher.

Covers [[tests/unit/engine/crop-care-expansion.test.ts]] with 7 tests.

## animal routine husbandry

Verifies routine husbandry procedures: a procedure posts cost and records itself and welfare, low-skill operators are refused, and procedure records are deterministic under a fixed seed.

Covers [[tests/unit/engine/animal-care-expansion.test.ts]] with 3 tests.

## costed automation

Verifies capital automation: scale-gated purchase posts capital, and an installed asset enables a rule that otherwise records no_execution_seam.

An outage stops automation until a generator carries the load, and automation tools are reachable through the dispatcher.

Covers [[tests/unit/engine/costed-automation.test.ts]] with 5 tests.

## labour compliance and power utilities

Verifies employment compliance and utilities: expanded infrastructure kinds have due days, a generator carries an outage and fuel burns nightly, filings price lateness, PPE lowers hazard, and compliance/power tools are reachable.

Covers [[tests/unit/engine/labour-compliance-safety.test.ts]] with 5 tests.

## diversified enterprises

Verifies agritourism revenue/labour/season/capacity, field conversion with capital, NAV and once-per-year settlement, digester scale gate with biogas revenue and digestate nitrogen, and tool reachability.

Covers [[tests/unit/engine/diversified-enterprises.test.ts]] with 4 tests.

## deferred wiring

Verifies the deferred seams: two-way task blockers/refusal/re-instruction, delegated work orders, and foreman chore allowlists.

Owner capability blocking at the dispatcher, urgency hire pricing during injury, failed-infrastructure consumer gates, and live weather heat hazard.

Covers [[tests/unit/engine/deferred-wiring.test.ts]] with 8 tests.

## crop and animal expansion

Verifies post-harvest line grading and capacity, protected structure yield, frost buffering, nightly energy and energy-field refusal, VRI record validation, paired fertigation orders, annual wool clipping, and fish pond growth/harvest/sale.

Covers [[tests/unit/engine/crop-animal-expansion.test.ts]] with 9 tests.

## effect completeness

Verifies that capital automation produces real Night effects with and without standing rules, scoped to a linked herd.

Effects cover feed, eggs, milking clock, scraping, ventilation, pivot tuning, grain drying, and theft deterrence; robotic milkers satisfy the parlor gate, sensor probes tighten irrigation advice and schedule passes, and repetitive work adds an ergonomic strain hazard.

Covers [[tests/unit/engine/effect-completeness.test.ts]] with 15 tests.

## remaining gap items

Verifies nursery transplant raising, maturation and establishment bonus, transplant tool gates, reduced housing capacity from a failed barn, and higher grain shrink from failed storage assets.

Covers [[tests/unit/engine/remaining-gaps.test.ts]] with 5 tests.

## vertebrate pest protection

Verifies seeded wildlife pressure, opt-in damage, control efficacy decay, bounded observation records and alerts, invariant rejection of malformed records, and dispatcher reachability of wildlife tools.

Covers [[tests/unit/engine/wildlife.test.ts]] with 9 tests.

## Worker performance feedback

Verifies rolling task quality, idempotent night scoring, bounded coaching and warnings, foreman-only autonomy policy, self-review of critical work, and delegation-quality reporting.

Covers [[tests/unit/engine/worker-performance.test.ts]] with 12 tests.

## Records and logbooks

Verifies bounded operator entries, records due for completed field work, observation alerts, invariant checks, verification findings for missing records, and dispatcher reachability.

Covers [[tests/unit/engine/operations-log.test.ts]] with 7 tests.

## Preventive herd health

Verifies closed health-task ids, scheduling without duplicates, skill gates, ledger charges, diagnostic results, vaccination records, overdue alerts, coverage and dispatcher reachability.

Covers [[tests/unit/engine/herd-health-programme.test.ts]] with 8 tests.

## Soil amendments and biologicals

Verifies neutral factors without amendments, paid bounded records, water-holding and uptake effects, slow-release nitrogen credit, expiry, invariant rejection and tool reachability.

Covers [[tests/unit/engine/soil-amendments.test.ts]] with 7 tests.

## Emergency response playbooks

Verifies closed incident kinds, notices and alerts, skill-free playbook execution with real costs, single-loss escalation on a missed deadline, invariant rejection and dispatcher reachability.

Covers [[tests/unit/engine/emergency-response.test.ts]] with 6 tests.

## Value-added processing

Verifies capital lines as NAV structures, raw-lot consumption and finished-lot minting, product/capacity gates, single shelf-life spoilage, invariant rejection and tool reachability.

Covers [[tests/unit/engine/value-added-processing.test.ts]] with 7 tests.

## Orchard and perennial husbandry

Verifies closed orchard ids, paid establishment, windowed annual pruning and thinning, neutral factors without a block, biennial history, overdue alerts, invariant rejection and tool reachability.

Covers [[tests/unit/engine/perennial-blocks.test.ts]] with 8 tests.

## Farm security

Verifies closed control ids, paid installation and patrols, alarm investigation, a smaller realized theft loss on a secured farm, invariant rejection and tool reachability.

Covers [[tests/unit/engine/farm-security.test.ts]] with 7 tests.

## Intercropping and polyculture

Verifies closed companion ids, paid planting, forage-to-feed grazing with rest limits, nitrogen termination, neutral factors without a companion, invariant rejection and tool reachability.

Covers [[tests/unit/engine/intercropping.test.ts]] with 6 tests.

## Species-specific husbandry

Verifies closed chore ids, species-gated registration, poultry litter/egg effects, incompatible-species refusal, due-chore alerts, invariant rejection and tool reachability.

Covers [[tests/unit/engine/species-husbandry.test.ts]] with 7 tests.

## Whole-farm planning and budgeting

Verifies caller-supplied budgets, one-plan-per-year filing, ledger-derived variance, unfiled-year alerts, malformed-plan rejection and tool reachability.

Covers [[tests/unit/engine/farm-plan.test.ts]] with 6 tests.

## Precision imagery and decision support

Verifies closed product ids, paid bounded noisy readings, seed reproducibility, bounded advice, real per-zone VRI effects, stale-reading alerts and tool reachability.

Covers [[tests/unit/engine/imagery.test.ts]] with 6 tests.

## Advanced reproduction

Verifies closed protocol ids, species gates and paid scheduling, idempotent Night timed AI, seeded embryo transfer, malformed-protocol rejection and tool reachability.

Covers [[tests/unit/engine/advanced-reproduction.test.ts]] with 7 tests.

## Reconsidered land enterprises

Verifies paid enrollment and obligations, cropping restriction for easements, one-enrollment-per-field limits, early-exit clawback, invariant rejection and tool reachability.

Covers [[tests/unit/engine/land-enterprises.test.ts]] with 8 tests.

## Sprayer hygiene and changeover

Verifies closed product classes, neutral absent state, changeover gating with override, priced cleanout, rinsate detection, storage expiry, deterministic capped contamination, alerts, invariant rejection and tool reachability.

Covers [[tests/unit/engine/sprayer-hygiene.test.ts]] with 10 tests.

## Worker skill, authority, and standing rosters

Verifies closed specialties and skill floors, attributed duty rounds, deterministic Night attendance, spend-authority refusal, seeded certification outcomes, neutral skill factors, roster alerts, invariant rejection and tool reachability.

Covers [[tests/unit/engine/workforce.test.ts]] with 9 tests.

## Forage enterprise

Verifies closed crop/storage vocabularies, neutral absent state, weather-seeded curing, rain marks, baling prerequisites and provenance lots, delayed lab results, feed-budget cover, alerts, invariant rejection and tool reachability.

Covers [[tests/unit/engine/forage.test.ts]] with 10 tests.

## Poultry lifecycle and hatchery

Verifies neutral absent state, species-gated registration, paid incubation, deterministic hatch and placement, larger housing caps, photoperiod effects, forced molt dip and recovery, alerts, invariant rejection and tool reachability.

Covers [[tests/unit/engine/poultry.test.ts]] with 13 tests.

## Livestock husbandry closure

Verifies incubator-cap accounting of active batches, per-batch lighting and molt targeting, a three-year herd run, and husbandry safety guards for depopulation, colostrum and copper.

Covers [[tests/unit/engine/enh-livestock-closure.test.ts]] with 16 tests.

## Predation and barn hygiene

Verifies neutral absent state, control pricing and permit gating, risk reduction, disposal pressure, paid hygiene rounds with deterministic pests, bounded night events, alerts, invariant rejection and tool reachability.

Covers [[tests/unit/engine/predation.test.ts]] with 10 tests.

## Professional consultations

Verifies closed specialist vocabulary, neutral absent state, paid requests with brief validation, per-specialist caps, delayed seeded replies with confidence, determinism, alerts, invariant rejection and tool reachability.

Covers [[tests/unit/engine/consultation.test.ts]] with 9 tests.

## Manure storage and valorization

Verifies neutral absent state, facility bounds, deterministic nightly fill, overflow fines, freight-priced haul and export, compost turning/curing/application through the existing amendment path, alerts, invariant rejection and tool reachability.

Covers [[tests/unit/engine/manure-storage.test.ts]] with 10 tests.

## Weather work windows

Verifies seeded flags, neutral absent state, cached flag refresh, trafficability closure, alerts and tool reachability.

Covers [[tests/unit/engine/work-windows.test.ts]] with 5 tests.

## Greenhouse climate and IPM

Verifies protected-structure prerequisite, setpoint validation, nightly humidity/energy drift, humidity disease factor, seeded scouting rate limits, beneficial releases and neutral absent state.

Covers [[tests/unit/engine/greenhouse-climate.test.ts]] with 6 tests.

## Water operations

Verifies neutral absent state, frost arming and night resolution, seeded trough checks, pivot service and drainage outlet gating.

Covers [[tests/unit/engine/water-operations.test.ts]] with 5 tests.

## Shop, parts and preventive maintenance

Verifies neutral absent state, parts cost and lead time, repair job gating, machine condition gain and maintenance alerts.

Covers [[tests/unit/engine/shop.test.ts]] with 4 tests.

## Market report rhythm

Verifies seeded bounded report steps, one-time price application, unit-aware cash bids, lot quote parity and unit gates, persisted herd weight advice, alerts and tool reachability.

Covers [[tests/unit/engine/market-rhythm.test.ts]].

## Harvest logistics

Verifies neutral absent state, cart starvation risk, priced non-overlapping crew bookings and per-field straw fate.

Covers [[tests/unit/engine/harvest-logistics.test.ts]] with 4 tests.

## Herd-work days

Verifies neutral absent state, priced session booking, seeded weigh updates, drench resistance accumulation, fridge excursions and alerting.

Covers [[tests/unit/engine/herd-work.test.ts]] with 5 tests.

[[tests/unit/engine/herd-work-session-cap.test.ts]] covers the session cap: completed musters are pruned so a later booking succeeds, while 24 active sessions still refuse a 25th.

## worker illness and reassignment

Seeded short worker absences remove unavailable hands from assignments and allow queued work to move to qualified coworkers.

### Seeded absence removes a worker from scheduling

A seeded Night illness creates a bounded temporary absence, marks the hand unavailable, and publishes a worker-illness notice.

### Night recovery restores worker availability

The Night pass removes an expired illness and makes the worker available again.

### Queued work can be reassigned to a healthy hand

An ill operator cannot take queued work, while another qualified worker can be assigned without losing the order.

## wave I certification and program fixes

Verifies wave I certification fixes: organic certification has a reachable one-season transitional profile, and related program actions settle through the public tool surface.

Covers [[tests/unit/engine/wave-i-certifications-programs.test.ts]] with 6 tests.

## wave I ecosystem and finance tool fixes

Verifies wave I ecosystem and finance fixes: cancelling an enrollment posts a permanence clawback and the associated finance/program state stays consistent.

Covers [[tests/unit/engine/wave-i-certifications-programs.test.ts]] with 4 tests.

## wave I engine wiring fixes

Verifies wave I engine wiring: drying regrades a high-moisture lot for direct engine callers and the downstream read paths agree with the dispatcher path.

Covers [[tests/unit/engine/wave-i-certifications-programs.test.ts]] with 2 tests.

## Livestock environmental seams

Verifies W6 livestock environmental seams: thermal indices are calibrated and agree with the live bands, and the environmental stress flags agree across the engine and observation paths.

Covers [[tests/unit/engine/w6-livestock-environment.test.ts]] with 11 tests.

## Processing fix acceptance

Verifies processing corrections: build guards, graded ids, daily retention, duplicate batches, shelf-life write-downs, lien gates and withdrawal probes.

Covers [[tests/unit/processing-fixes-idempotence.test.ts]] and [[tests/unit/processing-fixes-gates.test.ts]].

## Manure fix acceptance

Verifies the manure corrections: one cash credit per haul, one mass debit per application, registered storage in the MMP/permit AU authority, state-issued winter variances, feedstock compost gates, and live reconciliation/cadence notices.

Covers [[tests/unit/manure-fixes-settlement.test.ts]] and [[tests/unit/manure-fixes-gates.test.ts]].

## finaleng audit-fix acceptance

Verifies the engine audit fixes: pest-profile lot economics, field DON composition, NAV facility buckets, worker availability, combine/forage lot stamps, neutral grade discounts, failed-stand replant and all fourteen persona lenses.

Covers [[tests/unit/engine/finaleng-pest-economics.test.ts]], [[tests/unit/engine/finaleng-don-risk.test.ts]], [[tests/unit/engine/finaleng-nav-buckets.test.ts]], [[tests/unit/engine/finaleng-lot-stamps.test.ts]], [[tests/unit/engine/finaleng-grade-discounts.test.ts]], [[tests/unit/engine/finaleng-failed-stand-replant.test.ts]] and [[tests/unit/engine/finaleng-lens-count.test.ts]].

## Governing constraint authority

Verifies a work order's governing-constraint label comes from the engine's own machine-capability verdict and slot formula.

Implement, tractor, crop-scope, fuel-buffer, crew, machine and implement pace all agree with `machineCapabilityVerdict`/`availableSlotsFor`, and `capacityTruthView` publishes the same slot bound dispatch resolves.

Covers [[tests/unit/engine/enh-governing-constraint.test.ts]] with 9 tests.

## Automation rule assets

Verifies automation rules are engine assets and exchange reports only engine-backed verbs.

The status tool returns exactly `automationRuleAssets()`, its rule kinds equal `AUTOMATION_RULE_KINDS`, the camera and generator stay notice-only, and exchange reports no sensor resale or reassignment.

Covers [[tests/unit/engine/enh-automation-rule-assets.test.ts]] with 4 tests.
