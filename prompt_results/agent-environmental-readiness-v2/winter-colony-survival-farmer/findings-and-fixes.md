# Findings and fixes

Re-derived from the current tree on 2026-12-28 for `prompts/environmental-prompts/37-winter-colony-survival-farmer.md`.

Evidence classes: `source-verified`, `runtime-probed` (fixed seed `1`), `unit-test`. Probes ran through real tool handlers (`findTool(...).invoke`) and the real `createApiarySystem` tick.

Severity-ranked findings:

## Critical

### F1. Harvested honey is untraceable and cannot be sold

- **State:** `harvestApiaryHoney` creates the `honey_extracted` inventory lot without `origin`, `harvestReport` or `seedLotId` (`src/farmbench/tools/livestock/registry-apiary-harvest.ts#harvestApiaryHoney`). `sell_product` passes the lot through `livestockProductGateBlock` → `traceabilityComplete` (`src/farmbench/engine/food-safety.ts#traceabilityComplete`), which is false; the sale fails with `TRACEABILITY_INCOMPLETE` (`enablingTool: manage_livestock action:inspect`).
- **Evidence:** runtime probe seed `1` — `harvest OK` (25 lb, value 11,250c), `sell_product` → `TRACEABILITY_INCOMPLETE`. `manage_livestock action=inspect` is read-only; `record_chain_audit` writes only chain rows. The repository's own tests patch `origin` into the lot in `tests/unit/engine/apiary-hive-management.test.ts#traceableHoneyLots`, which confirms the gap.
- **Impact:** the honey-focused apiary has no monetisable honey outlet; the profit lens cannot close.
- **Fix:** in `registry-apiary-harvest.ts#harvestApiaryHoney`, add an origin to the lot:
  `origin: { herdId: harvestedEntries[0]?.colony.id ?? 'apiary', yearIndex: state.clock.yearIndex, day: state.clock.day }`.
  Alternatively extend `traceabilityComplete` to recognise a honey lot's apiary source. Add a tool-surface regression test that harvests and sells without a test-only patch.

## High

### F2. Residual honey blocks a pre-winter Varroa treatment

- **State:** harvest floors to whole pounds (`quantityLb = Math.floor(harvestableKg * 2.2046...)`), leaving a residue (probe: 4.74 kg → 0.21 kg), and `manageBeesTreat` returns `LABEL_VIOLATION` whenever `colony.honeyKg > 0` unless `force: true` (`src/farmbench/tools/livestock/registry-livestock-bees-actions.ts#manageBeesTreat`).
- **Evidence:** runtime probe seed `1` — after harvest, `treat` → `LABEL_VIOLATION`, `reason: "remove or harvest honey supers before treatment"`. No tool exists to empty the residual supers.
- **Impact:** a honey-focused farm cannot legally do the timed pre-winter treatment that Stage 5 shows is required to keep colonies at health 100; the only alternative is `force: true`, which condemns the crop and sets a farm-wide residue flag.
- **Fix:** either (a) allow exact-remainder harvest in `harvestApiaryHoney` (stop flooring `quantityLb` to an integer), or (b) zero `colony.honeyKg` when the unharvested remainder is below a published tolerance, or (c) add a `manage_bees action=remove_supers` path that clears supers and leaves the colony treatable. Add a regression test that harvests then treats without `force`.

## Medium

### F3. Pollination contracts can never pay the farm

- **State:** `pollinationOffers` (`src/farmbench/tools/livestock/registry-apiary-contracts.ts#pollinationOffers`) only emits offers bound to `state.fields`; `pollinationContractIsInternal` (`src/farmbench/engine/bees.ts`) returns true for every such field. In `createApiarySystem`, `internalService` forces `nightPayableCents = 0`, no deposit and no income ledger leg.
- **Evidence:** runtime probe seed `1` — `accept_contract` with `fieldId` → `direction: "internal"`, `feePosted: false`; at settlement `settlementCents: 6560` but no cash leg because `internalService`; `direction` is `internal`.
- **Impact:** `calibratedPollinationFeeCentsPerHive` / `pollinationOfferFeeCentsPerHive` are dead revenue code for a honey-focused farm; pollination only benefits own crop yield.
- **Fix:** add an external counterparty offer whose field is not in `state.fields` (e.g. a neighbour parcel), or make the beekeeper's own parcels available as offer fields and set `direction: 'rent-out'`. Ensure the acceptance deposit and settlement legs post to `pollinationRevenue`.

### F4. Next queen checkpoint is not exposed in orientation

- **State:** `const queenCheckpointDays = [30, 120, 240]` is private to `createApiarySystem` (`src/farmbench/engine/bees.ts`). Neither `get_apiary_quality` (`src/farmbench/tools/registry/foundation.ts`) nor `ApiaryObservation` (`src/farmbench/engine/observe.ts`) publishes the next checkpoint day or the per-checkpoint failure probability.
- **Evidence:** source-verified; runtime `get_apiary_quality` payload has `queenStatus` only, no checkpoint field.
- **Impact:** the agent cannot pre-stock requeening lots or time inspections around the day 120/240 pre-winter rolls.
- **Fix:** export a shared `APIARY_QUEEN_CHECKPOINT_DAYS` constant, use it in `createApiarySystem`, and expose `nextQueenCheckDay` and `queenFailureProbability` in `ApiaryObservation` plus the `get_apiary_quality` projection.

### F5. `deriveWinterRisk` omits queenless risk and the survivor term is dead

- **State:** `src/farmbench/engine/bees.ts#deriveWinterRisk` scores `feedShort`, `mites` and `survivors`; it ignores `queenStatus`. `survivors` is `springSurvivors !== undefined && springSurvivors <= 0`, which is set to `survivors.length` (≥1) on surviving entries, so the branch is effectively unreachable.
- **Evidence:** runtime probe — a fully fed, low-mite, **queenless** colony returns `winterRisk: "low"`, while `winterLossFraction` adds `0.15` for queenless.
- **Impact:** observation can contradict the live loss model.
- **Fix:** add `const queenless = entry.queenStatus === 'queenless';` to the score (mirroring `winterLossFraction`) and either remove the dead `survivors` term or redefine it against an explicit survivor marker.

### F6. Four apiary tests fail because contract acceptance now requires a field binding

- **State:** `manageApiaryContracts` requires `fieldId` for a field-less calendar offer ("this offer names no field; pass fieldId so the colonies can deliver pollination"). `tests/apiary-economics.test.ts` (2 tests), `tests/unit/engine/apiary-hive-management.test.ts` (1 test) and `tests/unit/engine/enh-apiary-colony-loss.test.ts` (1 test) call `accept_contract` without `fieldId` and get `VALIDATION_ERROR`.
- **Evidence:** `bun test tests/apiary-economics.test.ts tests/unit/engine/apiary-hive-management.test.ts tests/unit/engine/enh-apiary-colony-loss.test.ts` → 24 pass / 4 fail, all at the `accept_contract` assertion.
- **Impact:** test-suite verification fails; automated gates cannot distinguish a real regression from stale fixtures.
- **Fix:** update the four tests to pass a field binding (`fieldId` of an existing field) after `offers`, or add a large-enough default-field selection to calendar offers and update the tests accordingly.

### F7. Single-year scoring never observes spring recovery

- **State:** winter loss and the autumn deficit settlement key on `day === 365 && phase === 'night'` (`createApiarySystem`, `bees-winter-storage.ts`). Spring nectar flow starts on day 60 of the next year; a `--years 1` run ends before it.
- **Evidence:** source-verified plus two-year probe (managed survivors at year 1 day 150: health 100, honey 4.4/2.9 kg; neglected survivors health 0).
- **Impact:** in a one-year benchmark the overwintering lens only affects terminal hive asset write-off; the "spring build" and "profit from survivors" claims cannot be observed in the scored window.
- **Fix:** run this environmental lens as a 2-year scenario (`--years 2`) or expose an explicit overwintering boundary within the 365-day run; document the chosen horizon in the prompt.

### F8. Forced treatment sets a farm-wide residue block with weak signposting

- **State:** `manageBeesTreat` with `force: true` sets `chemicalResidueViolation` on the colony; `honeyResidueViolationActive` is farm-wide, so `apifySaleBlocked` blocks every `honey_extracted` sale until `clear_honey_residue` unless the lot is resampled. `get_bee_treatment_guard` reports only the local colony.
- **Evidence:** runtime probe — harvest a clean 25 lb lot, then force treatment on a different colony; the lot becomes unsellable (`HONEY_RESIDUE_VIOLATION`).
- **Impact:** an agent following the obvious workaround for F2 can destroy the season's honey sale revenue without warning.
- **Fix:** include a `farmWideResidueBlock` flag and the `clear_honey_residue` enabling tool in `get_bee_treatment_guard`/the `LABEL_VIOLATION` payload; consider scoping residue holds to source colonies if policy allows.

## Low

### F9. Starvation attrition is capped at 28 ticks

- **State:** `starvationTicks` increments only while `< WINTER_STARVATION_GRACE_TICKS` (28) in `bees-winter-storage.ts#settleApiaryWinterAndStorage`; the day-60/day-365 deficit settlements are the later consequence.
- **Evidence:** runtime probe — day 10..59 starvationTicks stayed 28; health recovered to 100 because mite load was below threshold.
- **Impact:** a colony that runs dry in mid-winter shows almost no daily deterioration until the settlement day.
- **Fix:** if continuous attrition is intended, base the debit on deficit accumulation rather than a one-time grace counter; otherwise document the cap.

### F10. `apiaryWinterSurvivors` is advisory text only

- **State:** `calibrated-livestock.ts#apiaryWinterSurvivors` is called only inside the `APIARY_WINTER_LOSS` notice message (`bees.ts#createApiarySystem`); the per-colony loss uses `winterLossFraction`.
- **Evidence:** source-verified (call sites enumerate via grep).
- **Impact:** none if understood as advisory; it means the "expected survivors" never constrains the draw.
- **Fix:** document the separation (already in `lat.md/livestock.md`) and optionally expose the expectation in `get_apiary_quality` so agents can compare their apiary against the calibrated band.

### F11. Summer feed-ETA alerts use the winter ration

- **State:** `apiaryAlerts` checks `beeFeedTicksRemaining < 56` in every season; the ETA is computed with the winter daily ration in `settleApiaryWinterAndStorage`.
- **Evidence:** source-verified; a summer harvest to zero honey yields a "winter feed ETA is 0 ticks" alert.
- **Impact:** noisy alerts during nectar season.
- **Fix:** gate the feed alert with `!inNectarSeason(state.clock.day)` or rename it to a reserve-ETA warning.

### F12. Split daughters start queenless without a split-blocker hint

- **State:** `manageBeesSplit` sets `queenStatus: 'queenless'` on the daughter; the split result reports `daughterQueenStatus` only after the fact, and `splitGate` does not require a spare requeening lot.
- **Evidence:** runtime probe `manage_bees action=split` → daughter B-002 `queenless`, 7,500 pop, splitRecoveryUntilDay 126.
- **Impact:** an agent can split a colony and immediately incur queenless population loss unless it has bought a `requeening` lot.
- **Fix:** add the daughter queen requirement to the split result (`requiresQueen: true`) and/or the pre-split blockers.

### F13. `get_apiary_quality` omits reserve details present in observation

- **State:** `syrupReserveKg`, `winterFeedDeficitKg` and `starvationTicks` are in `ApiaryObservation` but not in the `get_apiary_quality` payload.
- **Evidence:** runtime probe `get_apiary_quality` keys vs `buildObservation.apiary[0]`.
- **Fix:** add the three fields to the `get_apiary_quality` projection in `src/farmbench/tools/registry/foundation.ts`.

### F14. `lat.md/environmental-systems.md` attributes the live loss to the advisory helper

- **State:** `lat.md/environmental-systems.md` says "Apiary settlement applies calibrated winter loss from `src/farmbench/engine/calibrated-livestock.ts#apiaryWinterSurvivors`"; the actual settlement authority is `winterLossFraction`, with `apiaryWinterSurvivors` only in the notice text.
- **Evidence:** source-verified call sites; `lat.md/livestock.md` already states the advisory split correctly.
- **Fix:** change the `environmental-systems.md` reference to `winterLossFraction` and keep `apiaryWinterSurvivors` as the advisory expectation.

## Resolved / confirmed live (no fix needed)

- **Calibrated winter ration now matches the calibrated 60 lb/hive band** (`bees.ts#winterFeedRationKg` returns `calibratedWinterRationKg()`, 27.216 kg), rather than the catalog 15 kg target.
- **Winter loss settlement** uses `winterLossFraction` and `CALIBRATED_APIARY` live; colonies are removed, written off and contracts reconciled.
- **Day-60 and day-365 ration penalties** apply the deficit fraction to health and population.
- **Queen failure checkpoints and requeening recovery** are live (verified 25-day recovery).
- **Varroa seasonal growth, health damage gate and treatment window** are live and drive winter loss.
- **Profit is not cosmetic**: at seed 1 the managed arm ended ~33,117c better in NAV with 3/4 survivors vs 2/4 (health 0) neglected.

## Implementation status (post-remediation)

Re-verified on 2026-12-30 against the current tree.

| Finding | Severity | Status | Files / symbols | Targeted test evidence |
|---|---|---|---|---|
| F1 | Critical | Implemented and verified | `src/farmbench/tools/livestock/registry-apiary-harvest.ts#harvestApiaryHoney` stamps `origin.apiaryId`; `src/farmbench/engine/food-safety.ts#traceabilityComplete` accepts `originApiaryId` | `bun test tests/unit/runner/apiary-tools.test.ts` — "harvests extracted honey in Evening and sells it at catalog price" (harvest → `sell_product` OK without a test-only patch) |
| F2 | High | Implemented and verified | `registry-apiary-harvest.ts#harvestApiaryHoney` clears the sub-pound rounding remainder (`harvestFraction = 1`), so the supers empty after a full harvest | `tests/unit/runner/apiary-tools.test.ts` — "clears a full-supers harvest so a non-forced treatment is reachable" |
| F3 | Medium | Implemented and verified | `registry-apiary-contracts.ts#pollinationOffers` always publishes the field-less calendar offer; `src/farmbench/engine/bees.ts` accrues bloom overlap for field-less `direction: 'rent-out'` contracts and pays the delivery settlement via `custom_work` (booking deposit + settlement legs) | `tests/unit/runner/pollination-contract-timing-readiness.test.ts` — "F-03 a field-less offer accepted without a field is the paid rent-out path" and "F-03 a field-less rent-out contract settles delivery cash into custom_work" |
| F4 | Medium | Implemented and verified | `bees.ts#APIARY_QUEEN_CHECKPOINT_DAYS`, `#apiaryQueenCheckpointProbability`, `#nextQueenCheckpoint`; wired through `observe.ts#ApiaryObservation`, `observe-views.ts#projectApiaryBlocks`, `foundation.ts#apiaryQuality` | `tests/unit/engine/p2-environmental-observability.test.ts` — "apiary orientation exposes the next queen checkpoint and reserve details" |
| F5 | Medium | Implemented and verified | `bees.ts#deriveWinterRisk` adds the queenless term mirroring `winterLossFraction` and drops the unreachable `springSurvivors` term | `tests/unit/engine/bees.test.ts` — "winterRisk bands feed, mite and queenless signals" |
| F6 | — | Implemented and verified | `tests/apiary-economics.test.ts` settlement-risk fixture now supplies `standFloweringDays` for the current `pollinationDeliveredRiskFactor` model; field-less acceptance path satisfies the remaining contract fixtures | `bun test tests/apiary-economics.test.ts tests/unit/engine/apiary-hive-management.test.ts tests/unit/engine/enh-apiary-colony-loss.test.ts` — 28 pass / 0 fail; full targeted apiary batch 76 pass / 0 fail |
| F7 | Medium | Implemented and verified | `prompts/environmental-prompts/37-winter-colony-survival-farmer.md` documents the day-365 settlement and `--years 2+` horizon for spring recovery | Documentation change (reviewed in prompt); no code path changed |
| F8 | Medium | Implemented and verified | `src/farmbench/tools/livestock/bees.ts#get_bee_treatment_guard` publishes `farmWideHoneySaleBlocked`/`farmWideResidueHoldOnForce`/`residueRecoveryTool`; `registry-livestock-bees-actions.ts#manageBeesTreat` LABEL_VIOLATION payload now names `enablingTool`, `farmWideResidueHoldOnForce`, `residueRecoveryTool`, `forceConsequence` | `bun test tests/unit/runner/apiary-tools.test.ts` — "treats mites from inventory and records forced honey residue", "clears a full-supers harvest so a non-forced treatment is reachable" |
| F9 | Low | Implemented and verified | `lat.md/livestock.md#Winter ration and honey storage` documents the 28-tick `WINTER_STARVATION_GRACE_TICKS` cap and the day-60/day-365 deficit settlement | Documentation change (reviewed) |
| F10 | Low | Implemented and verified | `foundation.ts#get_apiary_quality` returns top-level `winterExpectation` with `calibratedWinterSurvivors` and the calibrated loss band; `bees.ts#apiaryWinterSurvivors` stays advisory | `tests/unit/engine/p2-environmental-observability.test.ts` — "apiary orientation exposes the next queen checkpoint and reserve details" |
| F11 | Low | Implemented and verified | `bees.ts#apiaryAlerts` gates the feed-ETA alert on `!inNectarSeason` and names `manage_bees action=feed` | `tests/unit/engine/p2-environmental-observability.test.ts` — "winter feed ETA alert is suppressed inside the nectar season" |
| F12 | Low | Implemented and verified | `registry-livestock-bees-actions.ts#manageBeesSplit` returns `requiresQueen: true`, `queenRequirement` and `enablingTool` on the split result | `tests/unit/runner/apiary-tools.test.ts` — "splits a strong colony and assigns the daughter to queenless care" asserts `requiresQueen: true` |
| F13 | Low | Implemented and verified | `foundation.ts#apiaryQuality` projection now includes `syrupReserveKg`, `winterFeedDeficitKg`, `starvationTicks`, `springSurvivors` (and the queen checkpoint fields) | `tests/unit/engine/p2-environmental-observability.test.ts` — "apiary orientation exposes the next queen checkpoint and reserve details" |
| F14 | Low | Implemented and verified | `lat.md/environmental-systems.md` now attributes live winter loss to `calibrated-livestock.ts#winterLossFraction` and marks `apiaryWinterSurvivors` advisory | Documentation change (reviewed) |
