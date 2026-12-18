# Findings and fixes - seasonal predation (re-audit)

Severity-ranked and **source-verified** unless labelled otherwise. This audit
ran no tests, no full check chain and no 365-day simulation; nothing here is
**runtime-probed**. Evidence labels: source-verified, committed-artifact,
runtime-probed, historical.

Previous report: `prompt_results/agent-environmental-readiness-v2/seasonal-predation-farmer/`.

## Remediation inventory check

Checked against current `src/` and the working-tree diff (static inspection
only):

- `MOVEMENT_RECORD_CAP` exists (`src/farmbench/engine/livestock-cohorts.ts`
  ~71) but has **no callers**; `lat.md/nutrient-herd-detail.md` itself calls it a
  legacy constant. Claim "new or renamed symbol" is true only as a declaration,
  not as an authority (`PF-19`).
- `DISPOSAL_COMPOUND_DEADLINE_DAYS` exists and is consumed
  (`src/farmbench/engine/livestock-husbandry.ts` ~1528, ~1603, ~1613, ~1619).
- Of the listed "relevant changed files", `livestock-tick.ts` is **not** in the
  uncommitted change set (`git status`), while `observe-views.ts`,
  `livestock-husbandry.ts` and `observe-alerts.ts` are - along with
  `predation.ts`, `livestock.ts`, `livestock-cohorts.ts`,
  `livestock-tick-helpers.ts`, `observe.ts` and `input-schema-fallbacks.ts`.
- "Seasonal risk band and counterfactual resolved": the band is published and
  `predationProtectionEffect` exists, but the view/settlement clock mismatch
  (`PF-5`) and the second band (`PF-4`) remain.
- "Nightly kill/injury settlement with movement records is live": kills append a
  `death` movement and post a write-off (`src/farmbench/engine/predation.ts`
  ~956-984); injuries only lower health and append no record (`PF-17`).
- "Remaining caveat [Medium] two divergent risk projections and realized loss not
  attributed in observation": **confirmed** (`PF-3`, `PF-4`).

## Previous findings status

| Prior id | Status | Current evidence |
|---|---|---|
| H1 Realized predation loss not structured in observation | **Still present** | `HerdObservation` has no loss field (`src/farmbench/engine/observe.ts` ~1402-1446); `predationLossCents`/`realizedLossCents` are written to undeclared herd fields (`src/farmbench/engine/livestock-tick.ts` ~149-150, ~1784-1785) with no reader; the notice (`~950-964`) reports the previous night's kill because events are stamped on the post-advance morning clock (`src/farmbench/engine/predation.ts` ~890, ~941-951) while the filter uses `completedClock` (`src/farmbench/engine/livestock-tick.ts` ~880-889). Now tracked as `PF-3`. |
| M1 Two divergent predation risk projections | **Partially resolved** | `predationRiskView` now delegates to `predationRisk`/`predationRiskBand` (`src/farmbench/engine/predation.ts` ~669-676), but `get_herd_status` still publishes the same-named band from lifetime event count (`src/farmbench/tools/registry/foundation.ts` ~688-693) and the range alert does the same (`src/farmbench/engine/observe-alerts.ts` ~1824-1835). Tracked as `PF-4`. |
| M2 Hygiene pest state has no consequence | **Partially resolved** | Bedding now demonstrably feeds predation risk (`src/farmbench/engine/predation.ts` ~426-431), disease introduction (`~1054-1073`) and dairy mastitis bedding pressure (`src/farmbench/engine/livestock-tick.ts` ~1078-1082); pest count feeds introduction (`~1067`). The `lastHygieneDay` half remains alert-only and is year-broken: tracked as `PF-12`. |
| L1 Seasonal band not surfaced with a peak day | **Partially resolved** | `peakDay`/`daysToPeak` exist in the view (`src/farmbench/engine/predation.ts` ~677-678) and `daysToPeak` is in herd detail (`src/farmbench/engine/observe-views.ts` ~4295), but the nightly percentage is tool-only and `daysToPeak` does not wrap. Tracked as `PF-13`. |
| L2 Kill and injury not distinguished | **Partially resolved** | Events carry `kind: kill|injury|stress` and head (`src/farmbench/engine/state/herd-state.ts` ~380-387), but the persisted movement/write-off still records head only with note `predation:<predator>` (`src/farmbench/engine/predation.ts` ~956-975). Tracked as `PF-14`. |

**Prior totals: 0 resolved, 4 partially resolved, 1 still present.**

## Resolved since previous audit

No prior finding is fully closed. The parts that are now real:

- The risk view no longer re-derives the band: `predationRiskView` calls
  `predationRisk` and `predationRiskBand`
  (`src/farmbench/engine/predation.ts` ~669-676).
- Peak-day information reaches the herd detail as `daysToPeak`
  (`src/farmbench/engine/observe-views.ts` ~4295).
- Hygiene state is no longer cosmetic: bedding and pest count feed the disease
  introduction multiplier (`src/farmbench/engine/predation.ts` ~1054-1073;
  `src/farmbench/engine/livestock-tick.ts` ~1153-1166) and bedding feeds
  mastitis pressure (`src/farmbench/engine/livestock-tick.ts` ~1078-1082).
- A predation kill now settles value and ledger together: `removeHeadAndValue`
  plus `livestockWriteOffEntries` plus a `death` movement
  (`src/farmbench/engine/predation.ts` ~956-984).

## Open findings

### High

#### PF-1 (New) Guardian-dog protection is unreachable through the documented chain

- **Evidence:** `assign_guardian` refuses when
  `guardianWalkReduction(dog, clock) <= 0` with `GUARDIAN_WALK_STALE`
  (`src/farmbench/engine/predation.ts` ~324-326).
  `guardianWalkReduction` reads the walk stamp only from the **dog herd's own
  `predation` seam** and requires yard water care within
  `GUARDIAN_WATER_FRESH_DAYS` = 2 (`src/farmbench/engine/species-husbandry.ts`
  ~602-643; `GUARDIAN_WALK_FRESH_DAYS` 30 at ~59). The `walk_guardian_dogs`
  chore writes `predation.guardianWalk*` only when
  `herd.predation !== undefined` (`src/farmbench/engine/species-husbandry.ts`
  ~462-491). A bought guardian dog is created with `yardSiting` only
  (`src/farmbench/tools/livestock/registry-livestock-sales.ts` ~2221-2230),
  and `register_species_detail` adds no predation seam
  (`src/farmbench/engine/species-husbandry.ts` ~804-823). The tool text says
  "buy it, walk it, then use assign_guardian" and the yard alert says the same
  (`src/farmbench/tools/registry/predation.ts` ~32;
  `src/farmbench/engine/species-husbandry.ts` ~713-739), never mentioning
  `manage_predation action=register` on the dog herd. The unit test hand-seeds
  the dog's predation seam (`tests/unit/engine/predation.test.ts` ~89-107).
- **Impact:** an AI agent following the advertised sequence gets a refusal with
  no hint; guardian dogs (the only animal-based mitigation) cannot be used
  without an undocumented extra registration, and even then deterrence silently
  expires 2 days after the last dog watering with no alert.
- **Fix:** make `guardianWalkReduction` fall back to
  `speciesDetail.lastGuardianWalk*` (and the persisted water-care stamp), or
  have the walk chore create/patch the dog's predation walk stamp
  unconditionally. Add the register/water steps to the tool description and the
  yard alert, alert on water-care expiry, and add an integration test from
  `buy_livestock` -> `register_species_detail` -> water -> walk -> assign.

#### PF-2 (New) The 24-event cap permanently disables predation and is never pruned

- **Evidence:** `MAX_PREDATION_EVENTS` = 24 (`src/farmbench/engine/predation.ts`
  ~118). `advancePredationNight` skips the herd before the risk draw when
  `current.events.length >= MAX_PREDATION_EVENTS` (~910-912). Events are only
  appended (~954); no `manage_predation` action clears them
  (`src/farmbench/tools/registry/predation.ts` ~42-167); the invariant only
  rejects more than 24 (`src/farmbench/engine/state/invariants-livestock.ts`
  ~401). Risk does not depend on head, so an empty herd can keep drawing
  `injury`/`stress` events and fill the cap before restock
  (`src/farmbench/engine/predation.ts` ~938-950).
- **Impact:** after 24 lifetime events no kill or injury can ever occur, so
  guarding becomes cosmetic, a large flock becomes permanently immune, and the
  observation keeps reporting risk that cannot settle. The cap is reachable in
  one bad year: at the worst-case published risk (~5%/night before controls)
  the expected count over 365 nights is about 18, so 24 is plausible.
- **Fix:** treat the cap as retention, not a switch: append the event then
  `slice(-MAX_PREDATION_EVENTS)` (or prune the oldest before the draw), skip
  herds with `head <= 0`, and/or add `manage_predation action=clear_events`
  with a bounded record. Add a test that losses continue after the cap.

### Medium

#### PF-3 (Prior H1, still present) Realized predation loss is not structured, and the notice lags one night

- **Evidence:** `HerdObservation` (`src/farmbench/engine/observe.ts`
  ~1402-1446) carries band/protection/recovery/daysToPeak/historicalEvents only.
  `predationLossCents` and `realizedLossCents` are computed into a notice
  (`src/farmbench/engine/livestock-tick.ts` ~879-892, ~950-964) and stored as
  undeclared herd fields (`~149-150`, `~1784-1785`) read nowhere else.
  `recordedKillHead` filters events by the completed clock's day (`~880-889`),
  but `advancePredationNight` stamps them with `state.clock`, the post-advance
  morning (`src/farmbench/engine/predation.ts` ~890, ~941-951), so only the
  previous night's events can match.
- **Impact:** an agent cannot attribute losses by cause or verify that a guard
  paid from structured data; the persisted loss fields are dead state, and the
  report an agent does see describes a different night than the one it
  accompanies.
- **Fix:** publish a `predationLoss` block (cause, killHead, injuryHead,
  lossCents, yearIndex, day) on `HerdObservation`, sourced from the same
  `removeHeadAndValue`/`settleMortality` settlement (not from a day-matching
  event scan), and write the removed cents into the herd's realized-loss fields
  with a reader and a test.

#### PF-4 (Prior M1, partially resolved) Two agent surfaces publish different predation bands

- **Evidence:** the observation band comes from `predationRiskView`
  (`src/farmbench/engine/observe-views.ts` ~4088, ~4292-4296), while
  `get_herd_status` computes the same field as
  `events.length >= 3 ? 'high' : >= 1 ? 'medium' : 'low'`
  (`src/farmbench/tools/registry/foundation.ts` ~688-693). The range-housing
  alert also keys on event count (`src/farmbench/engine/observe-alerts.ts`
  ~1824-1835).
- **Impact:** a well-guarded herd with three old events is permanently `high`
  in one tool; a herd facing peak season with no events is `low` in one and
  live-risk in the other. An agent cannot tell which number to trust.
- **Fix:** delete the event-count heuristic and have `get_herd_status` and the
  alert call `predationRiskView(state, seed)` (or at least
  `predationRiskBand(predationRisk(...))`).

#### PF-5 (New) The predation Night pass runs on the post-advance morning clock

- **Evidence:** `runTick` advances the clock before systems and hands them the
  pre-advance clock as `completedClock` (`src/farmbench/engine/tick.ts`
  ~94-101). `advancePredationNight(next, seed)` takes no clock and reads
  `state.clock` (`src/farmbench/engine/predation.ts` ~890), which during the
  Night pass is the morning of day D+1. Sibling passes in the same helper take
  `clock` explicitly (`src/farmbench/engine/labor-system.ts` ~540-548).
  `predationRisk` keys its draw to `clock.phase` (`~385-399`), so the Night
  draw is a morning-phase draw and every event/notice is dated D+1.
- **Impact:** event dates lead the disposal clock and lag the attrition notice;
  the agent's evening decision view can never match the draw that settles. The
  same bug is what makes `recordedKillHead` match only a night late (`PF-3`).
- **Fix:** pass `completedClock` into `advancePredationNight` and use it for
  `predationRisk`, event stamps, notices and hygiene drift; key the risk draw to
  one fixed phase coordinate per day (for example always `night`) so the view
  and settlement agree.

#### PF-6 (New) Housing never enters predation risk, and the housing guide's trade-offs are dead

- **Evidence:** `predationRisk` (`src/farmbench/engine/predation.ts` ~373-439)
  reads controls, guardians, disposal, carcasses and bedding but never
  `herd.housing`/`housingId`. The alert says "move to a barn or install
  controls" with `enablingTool: move_herd`
  (`src/farmbench/engine/observe-alerts.ts` ~1824-1835). In
  `HOUSING_GUIDE_MATRIX` (`src/farmbench/engine/housing.ts` ~132-158,
  ~188-286), `predationTakeSharePerNight`, `diseaseMortalityPerDay`,
  `feedMultiplier`, `nightHealthBonus` and `housingCostCentsPerHeadDay` have no
  reader outside `housing.ts` (grep), though `get_herd_guide` publishes them
  (`src/farmbench/tools/registry/housing.ts` ~245-251, ~1080-1082) and
  `lat.md/community-welfare.md` calls them the live trade-off.
- **Impact:** housing choice does not change the predation seam, and the guide
  advertises numbers that never settle (pasture's 0.005 take, confinement's
  2c/head/day cost, the range feed uplift). An agent optimizing from the guide
  optimizes a fiction.
- **Fix:** fold a housing exposure factor into `predationRisk` (or model barn
  predators explicitly and say so), consume the matrix rows or delete them and
  correct the doc, and align the alert remedy with the real mechanic.

#### PF-7 (New) The fox-raid event path ignores installed controls and guardian dogs

- **Evidence:** `applyFoxRaid` takes
  `max(1, ceil(head * FOX_RAID_TAKE_SHARE))` from ranging layers/broilers unless
  `herd.predatorProofed`, and never consults `herd.predation.controls`,
  `assignedGuardianReduction` or `predationRisk`
  (`src/farmbench/engine/livestock-tick-helpers.ts` ~33-79). The predation seam
  draws separately in the same Night
  (`src/farmbench/engine/labor-system.ts` ~539).
- **Impact:** an agent that pays for electric fence, trap or a guardian dog
  still takes the full fox raid, and can lose head twice from two independent
  predator models with no shared authority or combined expected-loss read.
- **Fix:** route the fox-raid take through the predation authority (or apply
  the same control/guardian reduction to the take share), and publish one
  combined expected-loss figure.

#### PF-8 (New) `predator_pressure` is a named predator event with no mechanical reader

- **Evidence:** `predator_pressure` is defined in
  `src/farmbench/catalog/data/events/events.json` (10% annual, 14 days,
  affected livestock) but its only `src/` reference is magnitude metadata in
  `src/farmbench/engine/events-breadth.ts` ~39. Neither `predationRisk` nor
  `advancePredationNight` reads event state. The `wildlife` event is read
  (`src/farmbench/engine/livestock.ts` ~404-408), but only to cut product units
  by 10% (`src/farmbench/engine/livestock-tick-helpers.ts` ~559, ~570, ~577).
- **Impact:** a 14-day "Predator pressure" hazard changes nothing about
  predation, and its notice points at `get_herd_status`, which shows a
  history-based band. The agent may spend money preparing for an effect that
  does not exist.
- **Fix:** multiply `predationRisk` by a bounded event factor while
  `predator_pressure` (and optionally `wildlife`) is active, publish the factor,
  and test it; or remove the event.

#### PF-9 (New) Duplicate predator controls stack multiplicatively

- **Evidence:** `installPredatorControl` appends any `controlId` up to
  `MAX_PREDATOR_CONTROLS` = 8 with no per-type dedupe
  (`src/farmbench/engine/predation.ts` ~119, ~695-744), and `predationRisk`
  composes efficacies multiplicatively (~411-414). Eight electric fences cost
  280,000 cents and leave `1 - 0.35^8` ~= 99.98% reduction.
- **Impact:** published efficacies understate what money buys, the intended
  mix is dominated by repeats, and the 8-record cap is only reachable by
  duplicates (there are four installable control types).
- **Fix:** keep one record per control type (upgrades/renewals instead of
  duplicates) or cap per type, and adjust the record cap accordingly.

#### PF-10 (New) Guardian assignment is one-way, with no release, and the invariant does not enforce exclusivity

- **Evidence:** `manage_predation` actions are register, assign_guardian,
  install, dispose, risk, hygiene and status - no unassign/release
  (`src/farmbench/tools/registry/predation.ts` ~42-167). The new cross-herd
  dedupe rejects a dog already protecting another herd with
  `GUARDIAN_ALREADY_ASSIGNED` (`src/farmbench/engine/predation.ts` ~331-338).
  `assertPredationState` checks guardian id strings and within-herd dedupe only,
  not that a dog protects at most one herd
  (`src/farmbench/engine/state/invariants-livestock.ts` ~454-461).
- **Impact:** once assigned, a dog can never move to another herd - or be
  retired from protection - while both herds exist. The correct rule is
  enforced only at the tool, so a persisted state can still violate it.
- **Fix:** add `action=release_guardian` (or `unassign_guardian`) with the same
  authority, and add a cross-herd uniqueness check to `assertPredationState`.

#### PF-11 (New) Disposal compounding clocks off the newest death, and its documented opt-in is never read

- **Evidence:** `staleDisposalClock` sets
  `outstandingDeath = Math.max(...outstandingOrdinals)` and derives
  days-late/hours from it (`src/farmbench/engine/livestock-husbandry.ts`
  ~1561-1577). A fresh death keeps `deadStockCompliance` true, so an old
  carcass stops compounding. `enableDisposalCompounding` is declared
  (`~48`; `src/farmbench/engine/state/invariants-extra.ts` ~2738-2741) but is
  never written or read in `src/`, and `disposalCompoundingNight` always calls
  the advance (`src/farmbench/engine/finance/lifecycle-night.ts` ~41-47),
  while `lat.md/livestock-systems.md` says it is gated by that flag.
- **Impact:** an agent can reset the compounding clock by leaving one fresh
  carcass, and the published opt-in has no effect in either direction.
- **Fix:** measure lateness from the oldest outstanding death (or charge per
  death), and either read the flag with a documented default or remove it and
  the doc claim.

### Low

#### PF-12 (Prior M2 remainder) Hygiene age is alert-only and breaks at the year boundary

- **Evidence:** `checkBarnHygiene` writes `lastHygieneDay: clock.day`
  (`src/farmbench/engine/predation.ts` ~813); `predationAlerts` computes
  `state.clock.day - current.lastHygieneDay - 14` (~1126-1137). No year is
  stored.
- **Impact:** a herd cleaned late in one year shows no overdue-hygiene alert for
  most of the next.
- **Fix:** persist an absolute ordinal (`yearIndex * 365 + day`) and compare on
  the absolute clock.

#### PF-13 (Prior L1 remainder) `daysToPeak` is signed with no next-peak wrap, and the nightly percentage is tool-only

- **Evidence:** `daysToPeak = profile.peakDay - state.clock.day`
  (`src/farmbench/engine/predation.ts` ~677-678), published at
  `src/farmbench/engine/observe-views.ts` ~4295. `nightlyRiskPct` exists only in
  `manage_predation action=risk` (`src/farmbench/engine/predation.ts`
  ~671-676; `src/farmbench/tools/registry/predation.ts` ~122-128), not in
  `HerdObservation` (`src/farmbench/engine/observe.ts` ~1442-1446). Only the
  currently selected worst predator is reported.
- **Impact:** after the peak the agent sees a negative "days to peak" with no
  indication of the next one, and cannot read the exact percentage from the
  prompt.
- **Fix:** wrap to the next annual peak, publish `peakDay` and
  `nightlyRiskPct` in herd detail, and list each predator's band if the single
  selected row is not enough.

#### PF-14 (Prior L2 remainder) Kill and injury are not distinguished in the persisted loss record

- **Evidence:** events carry `kind` and `head`
  (`src/farmbench/engine/state/herd-state.ts` ~380-387), but the kill path's
  movement note is `predation:<predator>` with head only and the write-off is
  head-proportional (`src/farmbench/engine/predation.ts` ~956-975;
  `src/farmbench/engine/livestock-value.ts` ~140-271); no `animalIds` are
  attached even though an individual is retired.
- **Impact:** downstream disposal, audits and loss attribution cannot tell a
  kill from an injury or name the removed animal.
- **Fix:** record kill/injury head and removed animal ids on the movement and
  write-off, and publish them.

#### PF-15 (New) Predation notices reach the agent without enabling tools

- **Evidence:** `PREDATION_EVENT` (`src/farmbench/engine/predation.ts`
  ~996-1007) and `FOX_RAID`
  (`src/farmbench/engine/livestock-tick-helpers.ts` ~52-62) are absent from
  `NOTICE_TOOL_BY_CODE` (`src/farmbench/engine/observe-alerts.ts` ~4406+) and
  carry no `enablingTool`. Kill/injury alerts carry `requires` but not
  `enablingTool` (`src/farmbench/engine/predation.ts` ~1155-1174).
- **Impact:** a text-only agent sees a loss notice with no machine-readable next
  action; it has to know the tool from memory.
- **Fix:** map `PREDATION_EVENT`/`FOX_RAID` to `manage_predation`, and set
  `enablingTool` on the bedding, pest, hygiene, kill and injury alerts.

#### PF-16 (New) Control records are half-dead, and the trap permit is caller-attested

- **Evidence:** `conditionPct` is set to 100 at install and read by
  `controlEfficacy`, but never written again
  (`src/farmbench/engine/predation.ts` ~359-364, ~721-728).
  `PREDATOR_PROFILES.*.protected` (~44-77) is never read. The trap permit is
  `input['permit'] === true` (`src/farmbench/tools/registry/predation.ts`
  ~78; `src/farmbench/engine/predation.ts` ~712-714, ~726) with no persisted
  permit authority.
- **Impact:** controls never wear out beyond age decay, the protected-raptor
  legal distinction does nothing, and a lethal trap is one self-attested boolean
  away.
- **Fix:** decay `conditionPct` on the Night pass (or remove it), enforce or
  remove `protected`, and derive the trap permit from a persisted permit record.

#### PF-17 (New) Injuries write no treatable state

- **Evidence:** an injury only does `healthPct - 5`
  (`src/farmbench/engine/predation.ts` ~985-990), while the recovery path
  advertises `treat-injuries` -> `manage_livestock action=treat` (~603-614).
  No injury episode exists for a treatment to resolve.
- **Impact:** the suggested remedy has nothing to act on, and the agent cannot
  tell whether the injury was treated.
- **Fix:** record an injury episode (severity, withdrawal) and let `treat`
  clear it, or drop the recovery step.

#### PF-18 (New) Predation risk is per herd, not per head or animal unit

- **Evidence:** `predationRisk` has no head/animal-unit term
  (`src/farmbench/engine/predation.ts` ~373-439), and one event removes at most
  one head (`~938-950`).
- **Impact:** splitting one flock into N registered herds multiplies expected
  kill events by N, and a 1-head herd faces the same event odds as a 1,500-head
  flock. This rewards consolidation for the wrong reason and makes herd count
  a hidden strategy lever.
- **Fix:** scale the probability by head or animal units with a published bound,
  or draw at farm level and attribute to one herd; publish the basis.

#### PF-19 (New) `MOVEMENT_RECORD_CAP` is a dead duplicate constant

- **Evidence:** `src/farmbench/engine/livestock-cohorts.ts` ~64-71 defines
  `MOVEMENT_RECORD_CAP = 256` "mirrors HERD_MOVEMENT_CAP" but has no callers
  (grep). `lat.md/nutrient-herd-detail.md` itself calls it a legacy constant
  with no callers; the live cap is `HERD_MOVEMENT_CAP` in
  `src/farmbench/engine/livestock-movements.ts`. The remediation inventory lists
  it as a new/renamed symbol.
- **Impact:** two same-valued caps invite drift; only one is authoritative.
- **Fix:** delete it and import `HERD_MOVEMENT_CAP` where needed (or resolve the
  cycle that motivated the mirror), and keep the doc's single-authority claim.
