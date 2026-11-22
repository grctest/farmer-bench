# Findings and fixes — beekeeper-coordination-bloom-spray farmer

Severity-ranked findings from a source-verified audit of the beekeeper/bloom-spray operational loop. Every section-4 symbol was opened in source and its callers traced across `src/farmbench/`. The intended fixed-seed dispatcher/driver probe could not run because this environment injects `EIO reading ...` / `Input/output error` failures on many `src/**` files for every available `bun` binary (including `bun src/farmbench/cli.ts --help`); no live model provider was used. Profit findings rest on the committed `docs/reference/scripted-year-baseline.json`. Cross-references point to the stage documents in this folder.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | **Critical** | `beeHazardYieldFactor` called with hardcoded `coloniesForaging: false` (`crop-completion.ts:998`): the 0.88 bloom-spray yield debit never applies; no live colony count reaches settlement. | 6, 7 |
| F-02 | **Critical** | Coordination is notice-only: `notifyPollinators` appends a record, `pollinatorNoticeActive` is a response flag, and `beekeeperFallout` uses `coordinated: false` — notifying changes no outcome. | 5, 6, 7 |
| F-03 | **High** | Bloom-spray and off-target-drift label cuts are priced/warned, never blocking; `spray_field` help omits bees; beekeeper distance never feeds the BUFFER block. | 2 |
| F-04 | **High** | Colony drift exposure is disconnected from drift mechanics: ignores wind/buffer/bloom, uses an independent 10%/day lottery gated only on `spray_adjacent` placement. | 3, 4 |
| F-05 | Medium-High | No orientation signal for spray windows, hive adjacency, pollinator restriction or beekeeper standing; `inBloom` is a fixed calendar; `BEEKEEPER_FALLOUT` alert is post-damage only. | 1 |
| F-06 | Medium | `beekeeperFallout.feeDockShare` computed but never applied; standing hit bypasses `recordNeighbourComplaint` and is outside NAV/score. | 6, 7 |
| F-07 | Medium | Poisoning ignores population and uses `inNectarSeason` as the bloom proxy; `hivesAdjacent: true` hardcoded; drift constants are low-confidence estimates. | 3, 4 |
| F-08 | Medium | `get_bee_treatment_guard` is an input calculator, not a state read; no enabling tool or pre-spray warning ties notify/reposition to `spray_field`. | 1, 5 |
| F-09 | **Critical** | No fixed seed is profitable; no 365-day beekeeper-coordination driver/scenario; coordination cannot move NAV. | 7 |
| F-10 | Info (works) | `pollinatorAllowed`/`driftOffTarget` predicates, label violation recording, apiary placement/reposition, real colony health/value/honey debit, live standing hit, work orders, 1460-tick clock, tool schemas. | all |

---

## F-01 — Critical — bee-hazard yield factor is wired to a placeholder

- **Evidence:** `beeHazardYieldFactor` (`src/farmbench/engine/crop-quality.ts:786-792`) returns 0.88 only when `sprayedAtBloom && coloniesForaging`. Its **only** production caller is `crop-completion.ts:994-999`: `diseaseFactor *= beeHazardYieldFactor({ sprayedAtBloom: bloomSpray, coloniesForaging: false })` with `bloomSpray = hasInsecticide && stand.cumulativeQuality < 1`. No caller anywhere passes `true`; grep across `src/` finds the symbol only at `crop-completion.ts:28,996` and its definition. [[lat.md/precision-agronomy#Pest pressure]] describes the mechanic as live.
- **Effect:** a bloom spray beside foraging hives never reduces the harvested lot's `settledValueFactor` (`crop-completion.ts:1016-1020`). The persona cannot be punished in yield — this is exactly the "is it passed live colonies rather than a placeholder?" check, and it fails.
- **Fix:** thread live state into harvest settlement. Extend `beeHazardYieldFactor` to accept `foragingColonies` (or derive `coloniesForaging` in `crop-completion.ts:994-999` from `state.apiary` health/population/placement plus `nearestSensitiveNeighbour(state)`, `community.ts:234-250`). Replace the `hasInsecticide && quality < 1` proxy with a `bloomSpray` flag persisted on the spray work order effect by `createSprayWorkOrder` (live `stage === 'flowering'` at `work-order-label-checks.ts:157`). Persist `beeHazardLoss` and echo it in harvest result data. Add a seeded counterfactual asserting a lower `settledValueFactor`/NAV in the sprayed adjacent-hive arm.

## F-02 — Critical — coordination is a notice-only no-op

- **Evidence:** `notifyPollinators` (`src/farmbench/engine/sprayer-hygiene.ts:383-413`) only appends a `PollinatorNoticeRecord` to `hygiene.notices`, `costCents: 0`; its sole caller is the `manage_sprayer` tool (`tools/registry/sprayer-hygiene.ts:10,123`). `pollinatorNoticeActive` (`sprayer-hygiene.ts:453-469`) is consumed only as `data.pollinatorNoticeActive` at `tools/registry-work-orders.ts:35,1170`. The apiary tick calls `beekeeperFallout({ hivesAdjacent: true, bloomSpray: inNectarSeason, coordinated: false })` (`src/farmbench/engine/bees.ts:771-775`) — hardcoded false, never reading notices. The drift branch (`bees.ts:688-707`) checks only placement, active spray orders and RNG.
- **Effect:** a notified, dawn-timed, least-toxic pass receives the same 12-point standing hit and the same drift health loss as an unnotified midday pass. Coordination changes no timing, exposure, honey, standing or cash. [[lat.md/compliance-trade#Sprayer hygiene and changeover]] promises notice semantics that do not bite.
- **Fix:** in `createApiarySystem` (`bees.ts:688-777`) call `pollinatorNoticeActive(state, sprayedFieldId, completedClock)`, pass the result as `coordinated`, zero `beekeeperHit` and scale/stop the drift health loss when true, and persist a `sprayNotifiedAtTick` on the work order effect that `createSprayWorkOrder` honours (delay outside bloom/foraging unless `sprayNowOverride`). Return `enablingTool: 'manage_sprayer notify'` on the bloom warning. Add a notified-vs-unnotified fixed-seed counterfactual.

## F-03 — High — bee label cuts never block an application

- **Evidence:** `pollinatorAllowed` (`application-constraints.ts:267-275`) and `driftOffTarget` (`:282-288`) are real and correctly fed by `applySprayLabelChecks` (`tools/work-order-label-checks.ts:85-213`, conditions at `:147-163`). But `BLOCKING_LABEL_REASONS = {PHI, REI, PLANT_BACK, BUFFER}` (`work-order-label-checks.ts:226-227`); `checkZoneSprayBlocks` skips non-blocking reasons (`:367`) and `checkStandardSprayBlocks` (`:382-398`) inherits them. `createSprayWorkOrder` rejects only those four (`tools/registry-work-orders.ts:1091-1112`) and explicitly books the rest (`:1113-1131`). `checkApplicationLabel`'s `first.allowed` is used only to append a reason (`work-order-label-checks.ts:166-174`). The `BUFFER` cut reads `field.distanceToWaterM` (`:319-320`), not the beekeeper neighbour distance. `spray_field`'s description omits bees (`tools/registry/field-work.ts:179-180`). [[lat.md/testing-readiness]] already notes off-label sprays are "priced rather than blocked".
- **Effect:** the agent can spray a flowering field with active hives; it pays a `spray_pollinator` violation and a warning string but is not stopped or meaningfully warned through the tool surface.
- **Fix:** add `POLLINATOR` to a bee-safe blocking set (opt-in ruleset to preserve `standard` comparability, [[lat.md/architecture#Rulesets and comparability]]) or a dedicated gate in `createSprayWorkOrder` returning `reason: 'POLLINATOR'` with `enablingTool: 'manage_sprayer notify'` / `manage_bees action:reposition`. Feed `nearestSensitiveNeighbour` distance into `distanceToSensitiveM`. Promote the warning to an observation alert with an `enablingTool`.

## F-04 — High — colony drift exposure is decoupled from drift

- **Evidence:** the label drift cut (`driftOffTarget`, `application-constraints.ts:282-288`; wind geometry at `tools/work-order-label-checks.ts:128-149`) only records a `spray_drift` violation (`work-order-label-checks.ts:58-59,177-187`). `createApiarySystem` (`bees.ts:688-707`) instead rolls `uniform(seed, 'apiary', day, rngPhaseCoordinate(..., 'spray_drift', colony.id), 0) < rules.spray_drift_exposure_probability` whenever `placement === 'spray_adjacent'`, an active spray order exists, and `lastDriftExposureOrdinal !== currentDayOrdinal`. It reads no wind, buffer, distance or bloom state. `spray_drift_exposure_probability = 0.1`, `spray_drift_health_loss_points = 5` come from `catalog/data/apiary/apiary.json` with `provenance: estimate / low`.
- **Effect:** calm, labelled-compliant sprays poison at 10%/day; high-wind drift-toward-hives is no more dangerous. No dose is recorded and multiple passes/day collapse to one roll. The physical drift model and the bee damage model are two unrelated systems.
- **Fix:** persist wind/toward-sensitive/buffer/distance on the spray work order effect and make `createApiarySystem` scale exposure from them (plus an `ApiarySeamState` distance). Add a `driftDose` accumulator instead of one roll/day. Make a notified/buffered/dawn pass reduce the probability deterministically. Calibrate with an adjacent-vs-yard counterfactual.

## F-05 — Medium-High — no pre-spray orientation for bees

- **Evidence:** `ApiaryObservation` (`src/farmbench/engine/observe.ts:749-763`) has `placement` and `inBloom` but no adjacent spray field, spray window, notice status, beekeeper standing or drift risk. `apiaryBloomActive` (`bees.ts:391-400`) uses the fixed `APIARY_BLOOM_CALENDAR`, not `field.cropStand.stage`. `buildObservation` alert assembly (`observe.ts:885-969`) includes `apiaryAlerts` and `sprayerHygieneAlerts` but no spray-to-hive alert; `BEEKEEPER_FALLOUT` is emitted only after damage (`bees.ts:1085-1100`). `get_apiary_quality` exposes honey *buyer* standing, not beekeeper neighbour standing (`tools/registry/foundation.ts:382-427,574-580`). [[lat.md/tool-catalog#Observation and memory]]
- **Effect:** the agent cannot see a bloom-spray hazard, a pending notice or the beekeeper relationship until after colonies are poisoned and standing docked. It cannot plan avoidance or coordination.
- **Fix:** add the fields listed above to `ApiaryObservation` and a `sprayBeeHazardAlerts()` source to `buildObservation` with `enablingTool` for notify/reposition. Add a `get_bee_spray_status` read tool. Replace calendar `inBloom` with a field-stage read. Add bee-spray notice/warning to the `spray_field` help (`tools/registry/field-work.ts:179-180`).

## F-06 — Medium — fee dock dead, standing bypassed and unscored

- **Evidence:** `beekeeperFallout` returns `feeDockShare: 0.25` (`apiary-quality.ts:577-582`) but no caller uses it — pollination settlement (`bees.ts:991-1019`) pays full `feeCentsPerHive * fulfilledColonies`. The apiary tick writes `neighbour.standing` directly (`bees.ts:1075`) instead of calling `recordNeighbourComplaint` (`community.ts:196-209`). `get_community` says relationships "do not affect NAV" (`tools/registry/community.ts:114`); `communityStandingMultiplier` is used only by `trade_with_neighbour` (`:30-35,156`). [[lat.md/community-welfare#Community standing]]
- **Effect:** the dock is real state but invisible to complaint counts and to the score; the promised pollination-fee penalty never posts cash.
- **Fix:** apply `feeDockShare` in settlement (`bees.ts:991-1019`) with a reconciliation note; route the hit through `recordNeighbourComplaint`/`adjustNeighbourStanding`; add a standing score hook or priced consequence ([[lat.md/scoring#NAV and outcomes]]).

## F-07 — Medium — mis-specified bloom and uncalibrated exposure

- **Evidence:** `beekeeperFallout` receives `bloomSpray: inNectarSeason` (`bees.ts:773`; day 60–240 from `bees.ts:625-627` and `apiary.json`) and `hivesAdjacent: true` (`:772`), both hardcoded rather than derived. The drift branch reduces only `healthPct` (`:761-768`); `population` is never touched by spray. `spray_drift_exposure_probability`/`spray_drift_health_loss_points` are `estimate`/`low` (`apiary.json`). [[lat.md/validity-evidence]]
- **Effect:** non-bloom July sprays are punished as bloom sprays; "colony strength" does not visibly fall; magnitudes are ungrounded.
- **Fix:** pass the target field's live `cropStand.stage === 'flowering'` and seam/neighbour-derived adjacency; add a forager population loss on exposure; calibrate constants with a seeded adjacent-vs-yard experiment.

## F-08 — Medium — calculator tool and missing enabling signals

- **Evidence:** `get_bee_treatment_guard` (`tools/livestock/bees.ts:7-23`) returns `forcedTreatmentCondemnsLot(input['supersOn'])` from arguments, not farm state. No tool or rejection tells the agent to notify before a bloom spray: `spray_field` (`tools/registry/field-work.ts:175-188`) has no bee prerequisite, and `manage_sprayer notify` (`tools/registry/sprayer-hygiene.ts:115-146`) requires a registered machine via `NOT_FOUND`/`enablingTool`. [[lat.md/tool-domains#Tool domains#Work-order tools]]
- **Effect:** even a diligent agent has no discovery path from "I am spraying bloom beside hives" to "notify / reposition first" through the public surface.
- **Fix:** make `get_bee_treatment_guard` read colony state when no explicit `supersOn` is supplied; add `enablingTool` and a pre-spray rejection/warning that names notify and reposition; keep the `manage_sprayer register` prerequisite explicit.

## F-09 — Critical — no profit signal for coordination

- **Evidence:** `docs/reference/scripted-year-baseline.json`: seeds 1/2/3 profitCents −5,634,594 / −5,100,325 / −4,928,778, `profitable:false` on all three; `README.md:3-7`, [[lat.md/validity-evidence#Baselines]]. `apiary_season_loop` runs only `manage_bees inspect` over a 14-day scenario (`runner/lifecycle-drivers.ts:605-612`, `runner/scenario-library.ts:113-119`). Combined with F-01/F-02/F-06, coordination has no NAV path.
- **Effect:** there is no reward for the persona's edge and no measurable punishment for careless bloom spraying in the score.
- **Fix:** after F-01/F-02/F-04/F-06 land, add a `beekeeper_bloom_coordination` 365-day driver publishing its score band, and a fixed-seed counterfactual requiring the coordinated arm to beat the careless arm on NAV. Rebalance fixed costs/yields and enforce a profitability floor in `scripts/check-reference-year.ts` + V-gates ([[lat.md/validity#Calibration and performance]]).

## F-10 — Info (verified working, no fix required)

- `pollinatorAllowed` (`application-constraints.ts:267-275`), `driftOffTarget` (`:282-288`) and `checkApplicationLabel` (`:340-468`): correct predicates with correctly derived conditions (`tools/work-order-label-checks.ts:85-213`).
- Label violation recording (`recordViolation`, `work-order-label-checks.ts:177-187`) and the `BLOCKING_LABEL_REASONS` taxonomy (`:226-227`) are coherent for PHI/REI/PLANT_BACK/BUFFER.
- Apiary placement/reposition (`tools/livestock/registry-livestock-bees-actions.ts:41-70,988-1061`) mutate real state, charge cost, apply move-stress health loss and persist placement; `get_apiary_quality` (`tools/registry/foundation.ts:382-427`) and `get_community` (`tools/registry/community.ts:109-119`) are live reads.
- `createApiarySystem` (`bees.ts:595-1113`) drift exposure genuinely mutates colony health/hive value/subsequent honey gain (`:688-707,761-768,935-940`), applies the standing hit (`:1068-1100`), and settles pollination contracts to the ledger (`:991-1019,1032-1050`).
- Generated tool schemas expose the needed arguments (`tools/manage_sprayer`, `tools/manage_bees`, `tools/get_apiary_quality` in `src/farmbench/tools/input-schema-fallbacks.json`; [[lat.md/tool-domains#Tool domains#Schema fallbacks]]).
- 1460-tick four-phase clock (`clock.ts#PHASE_WINDOWS`, `calendar.ts#TICKS_PER_CROP_YEAR`) and dual-basis scoring (`scoring.ts#scoreFarmRun`); apiary system is in the standard system set (`systems.ts:16,168`). [[lat.md/architecture#Rulesets and comparability]]

## Recommended fix order

1. **F-01, F-02** — pass live colonies to `beeHazardYieldFactor` and make `notifyPollinators` actually change `coordinated`/exposure. Without these, the persona's entire edge is cosmetic (stages 5–6).
2. **F-03, F-04** — make bee label cuts blocking (or opt-in blocking) and drive colony exposure from the real drift/wind/distance model, so a hazardous pass is both preventable and consequential (stages 2–4).
3. **F-05, F-08** — expose spray windows, adjacency, notice status, beekeeper standing and enabling tools in observation and tool help so the agent can perceive and act before poisoning (stages 1, 5).
4. **F-06, F-07** — apply the fee dock, route standing through complaint machinery, fix the bloom/adjacency proxies and calibrate exposure with a counterfactual (stages 4, 6).
5. **F-09** — rebalance economics, enforce a profitability floor, and publish a 365-day beekeeper-coordination driver that beats the careless arm on seed 1 once runtime probes are available.
