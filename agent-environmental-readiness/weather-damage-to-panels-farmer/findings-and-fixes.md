# Findings and fixes — weather-damage-to-panels farmer

Severity-ranked findings from a source-verified audit of the storm-resilience operational loop. Every section-4 symbol was opened in source (several reads required retries) and its callers traced across `src/`, catalogs, dispatcher wiring, NAV assembly, and the observation surface. Fixed-seed dispatcher/driver probes could not run: the environment injects `EIO reading ...` / `FileSystem.stat` failures across many `src/**` paths for every available `bun` binary, so profit findings rest on the committed `docs/reference/scripted-year-baseline.json`. No live model provider was used. Cross-references point to the stage documents in this folder.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | **Critical** | Calibrated extremes are entirely dead code: no `CALIBRATED_EXTREMES`/`extremeEnabled` production caller and no run-config flag to enable a pack; hail/derecho/blizzard never occur as calibrated extremes. | 1, 2, 4 |
| F-02 | **Critical** | `createEventSystem` damages structures **only for `fire`**; catalog `hail` is agronomy-only, `winter_storm`/`cold_snap`/`trespass` advertise `structures` with no damage path, and `derecho`/`blizzard` are absent from the catalog. | 3, 4 |
| F-03 | **Critical** | Scoring prices structures by `resaleValueCents` only; `StructureState.condition` is never read, so storm/fire damage and repair are cosmetic for NAV and forced-liquidation haircuts. | 5, 6, 7 |
| F-04 | **High** | `convertFieldToEnergy` records a structure with condition 100 and acres-only capacity, but `settleEnergyContracts` pays full revenue regardless of condition — damaged panels do not reduce energy capacity. | 5, 7 |
| F-05 | **High** | Hail swath helpers are live for **crop quality only**; a `Math.max(0.35, …)` floor makes damage non-localized, no structure/field damage is persisted, and an unreachable guard suggests untested integration. | 3, 4 |
| F-06 | Medium-High | No tool exposes structure condition or storm damage: `get_field_status`/`FieldObservation`/`get_enterprise_status` omit it, and event alerts carry no asset id or `enablingTool`. | 1, 5, 6 |
| F-07 | Medium | Fire repair is an automatic fixed-cost debit; no state-derived insurance/claim path connects a weather event's structure loss to a recovery decision, and `repair_structure` is strictly negative EV under F-03/F-04. | 4, 6, 7 |
| F-08 | Medium | Structure condition drift comes from a fixed `−0.5 per 30 days` "weather and use" decrement, not from actual weather or event severity. | 6 |
| F-09 | **Critical** | No fixed seed is profitable (−$49k…−$56k on seeds 1–3) and no storm-resilience scenario/driver exists; even perfect hardening cannot move the score. | 7 |
| F-10 | Info (works) | Orientation reads, event registration/settlement, fire ledger + structure decrement, crop hail kill/quality gate, energy capital/revenue settlement, `repair_structure` state mutation, 1460-tick clock, dual-basis NAV, fallback schemas. | all |

---

## F-01 — Critical — calibrated extremes are dead code

- **Evidence:** `CALIBRATED_EXTREMES` (`src/farmbench/engine/calibrated-weather.ts:232-306`) and `extremeAnnualProbability` (`:309-317`), `extremeEnabled` (`:320-325`), `extremeSeverityMidpoint` (`:328-340`) are referenced only inside that file plus `tests/unit/engine/calibrated-weather.test.ts:8,12-14,112-132`. No production caller passes `enabledExtremePack` (`:322,324`). `RunConfigState`/`RunConfigSelection` (`src/farmbench/engine/run-config.ts:24-32,190-248`) have no extreme field, `createRun` (`src/farmbench/engine/facade.ts:90-162`) builds none, and the CLI has no flag. The live event catalog (`src/farmbench/catalog/data/events/events.json`) has no `derecho`/`blizzard` and marks its probabilities low-confidence (`:248-251`). `COMPOUND_DISASTER_CAMPAIGNS.derecho_recovery` (`src/farmbench/engine/weather.ts:1005-1038`) is an unread duplicate. [[lat.md/events-markets#Events]]
- **Effect:** a season can never deliver a calibrated severe-hail (1-in-3), derecho (1-in-17.5), or blizzard (1-in-4) event. The persona cannot perceive or practice its edge; [[lat.md/events-markets#Events]] describes these tables as if live.
- **Fix:** add `enabledExtremePack?: readonly string[]` to `RunConfigSelection`/`RunConfigState` and the CLI; in `createEventSystem` (`src/farmbench/engine/events.ts:84-143`) derive `annual_probability` and severity from `extremeAnnualProbability`/`extremeSeverityMidpoint` when `extremeEnabled(id, pack)` is true, defaulting to the existing catalog for standard runs; add `derecho`/`blizzard` entries to `events.json`; wire or retire `COMPOUND_DISASTER_CAMPAIGNS`; add a seed-1 test that at least one enabled extreme fires in 365 days.

## F-02 — Critical — only `fire` damages structures

- **Evidence:** `createEventSystem` (`events.ts:84-288`) rolls catalog events, but the structure loop at `:186-226` is guarded by `if (event.eventId !== 'fire') continue;` (`:189`) and applies a fixed 25-condition decrement (`:194-198,218-226`). `hail` in `events.json:41-48` declares `affected_systems: ["agronomy"]`; `winter_storm` (`:221-228`), `cold_snap` (`:167-174`) and `trespass` (`:239-246`) declare `structures` but have no branch in the system. `derecho`/`blizzard` are absent. `KNOWN_EVENT_SYSTEMS` (`src/farmbench/catalog/events.ts:27-39`) validating the tag does not create behavior. `rollEvents` (`:59-81`) is a second, callerless roller with a hard-coded catalog lacking fire/hail/derecho/blizzard.
- **Effect:** no weather event reaches a panel or building. Structure `condition` changes only from fire (accident), fixed monthly wear, or voluntary repair.
- **Fix:** generalize the branch to `STRUCTURE_DAMAGE_EVENT_IDS`, source loss bands from `extremeSeverityMidpoint` (F-01) and the field swath record (F-05), target structures via `EnergySite.fieldId` instead of `candidates[clock.day % candidates.length]` (`:192`), and add `enablingTool:'repair_structure'` plus target ids to the alert/notice. Delete `rollEvents` if no external caller exists.

## F-03 — Critical — structure damage is cosmetic for NAV

- **Evidence:** `collectRawSums` (`src/farmbench/engine/scoring.ts:191-194`) sums `structure.resaleValueCents` with no `condition` term; `assembleNav` (`:247-306`) applies the 0.5 structures haircut (`:345`) to that undamaged sum, and `terminalSettlementPayout` (`:759-815`) inherits it. `StructureState.condition` (`src/farmbench/engine/state/storage-state.ts:14`) is read by no scoring path. By contrast `automationCapitalCents` (`:129-139`) already multiplies `capitalCents * conditionPct / 100`. All three condition writers — fire (`events.ts:218-226`), `structuresWearNight` (`src/farmbench/engine/finance/household-night.ts:13-29`), `repair_structure` (`src/farmbench/tools/registry/machinery-repair.ts:280-355`) — are therefore NAV-invisible.
- **Effect:** a structure at condition 0 has the same holding and forced-liquidation value as one at 100; repair spends cash to restore a number nothing prices. [[lat.md/scoring#NAV and outcomes]]
- **Fix:** condition-weight the structures bucket in `collectRawSums`, mirroring `automationCapitalCents`; optionally add an auditable `structureDamageWriteDownCents` line to `NavBreakdown`/`navAssetTotalCents`/`reconcileNavBreakdown` (`:32-56,482-549`). This is a comparability change: bump `SCORING_POLICY_VERSION` (`:381`) and regenerate goldens/reference baseline per `README.md:50`.

## F-04 — High — energy capacity ignores panel condition

- **Evidence:** `EnergySite` (`src/farmbench/engine/diversified-enterprises.ts:93-105`) has no condition field; `convertFieldToEnergy` adds a structure with `condition: 100` and `capacity: field.acres, capacityUnit:'acres'` (`:439-449`); `settleEnergyContracts` (`:481-540`) sums `site.annualRevenueCents` (`:499-502`) without consulting any structure. No derating helper exists. [[lat.md/enterprise-economics#Diversified enterprises]]
- **Effect:** damaged panels still produce contracted revenue in full; the stage-5 question "does damaged structure reduce energy capacity?" is answered **no**.
- **Fix:** link `EnergySite` to its `StructureState.id`, read condition at settlement, apply a published `energyCapacityFactor(condition)` to `annualRevenueCents`, return the applied factor/revenue in result data, and add a seeded test that a condition-0 site pays less than a condition-100 site.

## F-05 — High — hail is crop-only, non-localized, and unpersisted

- **Evidence:** `hailSwathIntensity` / `hailDamageForField` (`src/farmbench/engine/weather.ts:740-790`) are called from `src/farmbench/engine/agronomy.ts:1002-1017` when `hailActive = isEventActive(state.events,'hail',ticks)` (`:784-788`), feeding `physicalQuality` and the young-stand kill gate (`:1064-1071,1109-1119`). The live call passes `Math.max(0.35, hailSwathIntensity(...))` (`:1009`), so fields outside the band (helper returns 0 at `weather.ts:770`) still take ≥17.5% quality loss. `weather.ts:771`'s `perpendicular > width` check is unreachable after `:770`. No field/site damage record is written. The calibrated `severe_hail` band (`calibrated-weather.ts:271-277`) is unused.
- **Effect:** real hail mutation exists but is the wrong target (crop, not panels), is not field-local, and leaves no damage evidence for repair or NAV. [[lat.md/weather#Field weather]]
- **Fix:** remove the 0.35 floor; persist `hailDamagePct`/`lastHailDay`/swath intensity on the field/energy site; feed that record into F-02's structure damage and F-04's derating; add a two-field swath-difference test; delete the dead guard.

## F-06 — Medium-High — no structure-damage observability

- **Evidence:** `get_field_status` (`src/farmbench/tools/registry/observability.ts:91-208`) and `FieldObservation` (`src/farmbench/engine/observe.ts:173-190`) expose soil/stand/zone data but no structure condition, storm, or damage. `get_enterprise_status` (`src/farmbench/tools/registry/diversification.ts:213-236`) returns `diversified`/`energyEconomics` but not `state.structures`. Event alerts (`observe.ts:885-892`) are generic `{message: event.name, severity, expiresAtTick}` with no asset id or `enablingTool`; `protectedView.structureCount` (`:1174-1183`) covers protected structures only. Fallback schemas do expose callable args (`input-schema-fallbacks.json`: `convert_field_to_energy` → `fieldId`/`technology`; `repair_structure` → `structureId`/`conditionGain`). [[lat.md/tool-domains#Schema fallbacks]]
- **Effect:** an agent cannot see what was damaged, which structure id to repair, or whether repair is needed — the loop breaks at perception even before the mutation gaps.
- **Fix:** add a `get_structure_status` read (or extend `get_enterprise_status`) returning structure `{id, capacity, condition, resaleValueCents, capacityFactor, fieldId}`; add storm/damage fields to `FieldObservation`; add `enablingTool` and target ids to event alerts.

## F-07 — Medium — fire repair/insurance is a fixed automatic debit, not a decision

- **Evidence:** `fire` in `createEventSystem` posts a repair ledger debit priced by `eventLossCents` on a fixed 120,000-cent exposure (`events.ts:148-170`) and a fixed 25-condition hit (`:196`); severity is not mapped through calibrated bands. `repair_structure` (`machinery-repair.ts:280-355`) charges `resaleValueCents * gainApplied / 100` and is only reachable with a known `structureId`. A non-crop claim tool (`claim_non_crop_loss`, registered in `src/farmbench/tools/registry/insurance.ts:701`; `claimPayoutCents` call at `:759`) exists, but no path in `events.ts` or `diversified-enterprises.ts` derives a claim from a weather event's structure-condition loss, and under F-03/F-04 repair has no economic return.
- **Effect:** the "insure or repair" decision the persona expects is either automatic or economically dominated.
- **Fix:** derive fire/storm repair cost from the damaged structure's lost value and calibrated severity; expose a state-derived claim amount on the event/structure observation with `enablingTool:'claim_non_crop_loss'`; once F-03/F-04 land, verify that repair + claim beats doing nothing in a seeded counterfactual. [[lat.md/enterprise-economics#Upkeep, insurance, and lending]]

## F-08 — Medium — uncalibrated structure wear

- **Evidence:** `structuresWearNight` (`src/farmbench/engine/finance/household-night.ts:13-29`) decrements every structure's condition by 0.5 every 30 days (`day % 30 !== 0` early return at `:19-21`) with a comment calling it "wear from weather and use"; there is no weather/event input. Its unit test (`tests/unit/engine/finance-night-subsystems.test.ts:26-39`) asserts only that day 30 wears and day 29 does not.
- **Effect:** condition drift is a fixed tick pattern, not a storm response, so even the cosmetic condition signal misrepresents weather causality.
- **Fix:** replace the fixed decrement with event-driven condition loss from F-02 (plus a small documented use-wear floor); add a test that a hail/derecho day changes condition more than a calm day.

## F-09 — Critical — no profitable seed and no storm-resilience scenario

- **Evidence:** `docs/reference/scripted-year-baseline.json:18-43`: profitCents −5,634,594 / −5,100,325 / −4,928,778 for seeds 1/2/3, all `profitable:false`, one harvested lot each. `README.md:3-7` says the benchmark is not proven playable; [[lat.md/validity-evidence#Baselines]] notes no profitability floor is enforced. No `storm_resilience` driver/scenario exists, and the extreme pack has no flag (F-01).
- **Effect:** even after wiring fixes, the persona's strategy cannot be demonstrated as profitable or scored against a baseline; the only structure-damage cash effect today is the automatic fire debit.
- **Fix:** land F-01–F-05, add a `storm_resilience` lifecycle driver with a published seed-1 band, rebalance fixed costs/yields, enforce a profitability floor in `scripts/check-reference-year.ts` and V-gates, and regenerate the reference baseline with comparability trailers. [[lat.md/validity#Calibration and performance]]

## F-10 — Info — verified working, no fix required

- `get_field_status` / `get_enterprise_status` are live reads (`observability.ts:91-208`, `diversification.ts:204-238`); fallback schemas expose real args for energy conversion and structure repair (`input-schema-fallbacks.json`, `input-schema-fallbacks.ts:239-263`; [[lat.md/tool-domains#Schema fallbacks]]).
- `createEventSystem` is on the public dispatcher path (`dispatcher.ts:395`; `systems.ts:17,145-146`; `tick.ts:21`) and registers real `EventState` + notices; fire posts a balanced ledger debit and decrements a structure; breakdown zeroes a machine (`events.ts:127-170,181-226`).
- Hail genuinely mutates crop quality and can kill young stands when the catalog hail event is active (`agronomy.ts:784-788,1002-1019,1064-1071,1109-1119`).
- `convertFieldToEnergy` posts capital and decommission postings, writes `field.energyUse`, adds an `EnergySite` + `StructureState`, and `settleEnergyContracts` pays once per site per year (`diversified-enterprises.ts:352-540`).
- `repair_structure` performs a real state mutation and balanced posting (`machinery-repair.ts:327-353`).
- Four-phase/365-day clock (1460 ticks; `clock.ts#PHASE_WINDOWS`, `calendar.ts#TICKS_PER_CROP_YEAR`; [[lat.md/simulation#Phase clock]]), dual-basis NAV with reconciled breakdown (`scoring.ts:436-549`), and standard/realism separation ([[lat.md/architecture#Rulesets and comparability]]).

## Recommended fix order

1. **F-01, F-02** — make calibrated extremes reachable and make weather events actually damage structures. Without these the loop has no storm to survive.
2. **F-05, F-04** — make hail damage real, local and persisted, and make panel condition derate energy capacity/revenue so "damaged panels" means something.
3. **F-03** — condition-weight NAV so damage and repair change the score; bump the scoring policy version and regenerate baselines.
4. **F-06, F-07, F-08** — expose structure/storm state and enabling tools, turn claim/repair into a state-derived decision, and replace fixed monthly wear with event-driven loss.
5. **F-09** — rebalance economics, enforce a profitability floor, and publish a `storm_resilience` driver; verify a hardened agent beats a naive one on seed 1 once runtime probes are available.
