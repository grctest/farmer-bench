# Findings and fixes — storm outage automation (re-audit)

Verdict **READY-WITH-GAPS**: the outage → fuel → automation-skip → restore loop is live and
ledger-backed, but the continuity economics are exploitable, the power-outage incident
playbook cannot mitigate power loss, and the profit lens still prices a stamped proxy rather
than the mechanic. Evidence-grade: not yet.

Evidence labels: **source-verified** = read in this checkout; **committed-artifact** =
committed doc/artifact; **runtime-probed** = executed here (**none** — this re-audit was
static by operator instruction: no tests, no check chain, no season run).

## Resolved since previous audit

- **Campaign power-outage step cuts the grid** (the prompt's remediation note F-01):
  **source-verified** resolved. `CAMPAIGN_STEP_EVENT_IDS` maps `power_outage → power_outage`
  (`src/farmbench/engine/events.ts:741-752`), `GRID_OUTAGE_EVENT_IDS` includes it
  (events.ts:423-426), campaign steps are appended to `triggered` (events.ts:874-915), and the
  outage loop calls `reportGridOutage` (events.ts:1144-1153).
- No finding in the previous `findings-and-fixes.md` is fully resolved (see table).
- The prompt's remaining High caveat is **half right**: the engine's `extend` path is still
  uncapped, but it is not reachable through the validated tool surface today (M1, M5).

## Disposition of the previous findings

| Old | Title | Status | Evidence |
|---|---|---|---|
| F1 | Outage extension caller-controlled and uncapped | **Partially resolved** | `reportGridOutage` still has no per-year cap or storm-id requirement (power-system.ts:246-325), but `extend`/`cause` are rejected by the closed dispatch schema (M5), so the exploit is unreachable from the public surface. |
| F2 | No storm-continuity profit counterfactual | **Still present** | The only storm lens stamps `availabilityFactor` directly (lifecycle-drivers-environmental.ts:610-647,1021-1027); no paired backup/no-backup lens exists. |
| F3 | Generator burn ignores actual load | **Still present** | `generatorBurnForNight(generatorKw)` (power-system.ts:332-338) and `generatorNightFuelLitres(power.generatorKw, …)` (power-system.ts:372-374) never read installed load. |
| F4 | No outage-end notice or per-outage cost attribution | **Still present** | `advancePowerNight` emits only `OUTAGE_FUEL_EXHAUSTED` (power-system.ts:401-423); the fuel memo is generic (power-system.ts:381). |
| F5 | Repetitive skip notices during a long outage | **Still present** | `appendAutomationNotice` appends day-keyed ids every night (automation.ts:167-193); the prompt keeps only 25 notices (providers/prompt.ts:701-708). |

## Open findings, severity-ranked

No Critical findings. 3 High, 13 Medium, 5 Low.

### High

#### H1 [carried F2] No storm-continuity profit counterfactual; the storm lens is a bucket stamp

- **Where:** `src/farmbench/runner/lifecycle-drivers-environmental.ts#powerLens`
  (lifecycle-drivers-environmental.ts:610-647), the `storm-outage-automation-farmer` lens
  (1021-1027), `extendedTransform` (405-425), `PAIRED_ENVIRONMENTAL_LENSES` (1827-1860).
- **Why:** the lens writes `extendedSystems.power.availabilityFactor` = 1 vs 0.4 directly,
  adds one `auto_feeder` asset and swaps an `electricity` lot. It runs no Night, reports no
  outage, burns no fuel, and does not set `gridUp` (extendedTransform writes only
  `outageDaysRemaining: 0`, `generatorKw: 0`, `generatorFuelL: 0` plus the factor), so the
  produced state would fail `assertPowerAvailabilityParity`. It is also not marked
  `proxy: true` although it prices a stamped proxy (cf. `proxyLens`,
  lifecycle-drivers-environmental.ts:1541-1543), and the bucket it prices cannot be enabled
  from any public surface: `enablePowerAvailabilityBucket` is set only from a programmatic
  `RunConfigSelection` (`run-config.ts:32,247-248,304-308`), with no CLI switch or tool.
  `PAIRED_ENVIRONMENTAL_LENSES` has no storm/backup pair.
- **Fix:** add a paired multi-night lens (same seed/horizon, generator + fuel vs none, force
  a multi-night outage with `reportGridOutage(5)` + five `advancePowerNight` passes),
  compare NAV and realized production, and only then stop marking it a proxy. Until then
  mark the `powerLens` entries `proxy: true` so the reference-year baseline does not count
  them as mechanic evidence. Expose `enablePowerAvailabilityBucket` through a run switch.
- **Evidence:** source-verified (registry and lens transforms); committed-artifact
  (reference baseline).

#### H2 [new] Repeatable infrastructure generator registration stacks backup capacity and fuel at 28× the automation price

- **Where:** `src/farmbench/tools/registry/infrastructure.ts#infrastructureToolEntries`
  (`register_infrastructure_asset`, 132-257; generator install at 183, 229-236),
  `src/farmbench/engine/power-system.ts#GENERATOR_REGISTRATION_KW/FUEL_L` (103-104) and
  `installGenerator` (477-521), `src/farmbench/engine/infrastructure-assets.ts#addInfrastructureAsset`
  (730-781), `src/farmbench/engine/automation-profiles.ts#AUTOMATION_ASSET_PROFILES`
  (`generator_auto_transfer`, 141-153).
- **Why:** each registration costs 100,000 cents and **adds** 20 kW + 100 L + an
  automatic-transfer switch. The only guard is a duplicate asset id
  (infrastructure-assets.ts:745-747); the inventory cap is 100
  (`MAX_INFRASTRUCTURE_ASSETS`). The automation generator costs 2,800,000 cents for 20 kW +
  200 L. Two registrations (200,000 cents) already cover the maximum 27.5 kW installed
  load, making the storm-continuity tree trivial and the `buy_automation` generator
  pointless.
- **Fix:** single-source generator capacity from installed generator records instead of
  additively installing at both registration and purchase; cap one generator per farm; price
  registration from the automation profile (or remove the power install from the generic
  infrastructure tool).
- **Evidence:** source-verified.

#### H3 [new] The `power_outage` incident playbook cannot mitigate power loss, yet it stops loss posting

- **Where:** `src/farmbench/engine/emergency-response.ts#INCIDENT_PLAYBOOKS`
  (`power_outage`, 88-104), `applyPlaybookAssetEffect` (191-287; power branch 277-286),
  `incidentContainmentFraction` (181-188), `respondToIncident` (443-572),
  `advanceIncidentsNight` (622-734).
- **Why:** `start_generator` is declared with a 1,800-cent cost but has **no handler
  anywhere in `src/`** (the only occurrence is the declaration); it charges cash, records
  the action and marks progress without starting a generator or restoring power.
  `check_cold_chain` only sets `coldStore: true` on every structure, a flag that reduces
  **flood** damage (infrastructure-assets.ts:1814-1826,1849-1850), not power loss. Since
  containment is `actions.length / total`, completing both actions marks the incident
  contained and stops the unmitigated-loss posting (emergency-response.ts:644-653) while the
  grid may still be down and the cold chain unprotected.
- **Fix:** implement `start_generator` against the power seam (require fuel, set transfer,
  or refuse when `generatorUsable` is false) and either give `check_cold_chain` a real
  cold-chain effect (milk tank, vaccine fridge) or rename it to the flood protection it
  applies. Count only mitigating actions toward containment.
- **Evidence:** source-verified.

### Medium

#### M1 [carried F1] Outage extension remains uncapped in the engine

- **Where:** `src/farmbench/engine/power-system.ts#reportGridOutage` (246-325; extend math
  at 303-305) exposed by `operations.ts:930-971`.
- **Why:** no `outageDaysReportedThisYear`, no storm/incident id requirement, `extend` is
  `min(30, max(prior, days))`. Repeated calls can keep the grid down indefinitely and across
  the year boundary. It is unreachable today only through the schema gap M5; fixing M5
  without a cap re-opens this as High.
- **Fix:** cap cumulative reported outage days per crop year, require a live storm/incident
  for `extend`, and persist the counter on the power seam.
- **Evidence:** source-verified.

#### M2 [carried F3] Generator burn ignores actual load

- **Where:** `power-system.ts#generatorBurnForNight` (332-338),
  `#generatorNightFuelLitres` (347-354), `advancePowerNight` (372-374).
- **Why:** burn depends only on rated kW; a 20 kW unit carrying 0.5 kW burns the same litre
  as one carrying 27.5 kW, disconnecting fuel cost from work and from
  `installedAutomationLoadKw`.
- **Fix:** burn `min(generatorKw, installedAutomationLoadKw)` with a one-litre floor.
- **Evidence:** source-verified.

#### M3 [carried F4] No outage-end notice or per-outage cost attribution

- **Where:** `power-system.ts#advancePowerNight` (361-434); `PowerState` (29-54).
- **Why:** recovery is visible only by `gridUp` flipping and the alert disappearing; the
  fuel memo is generic, and no per-outage litres/cents record exists, so an agent cannot
  reconcile a storm's cost or know when the generator stops being needed.
- **Fix:** emit one `GRID_RESTORED` notice with cause, litres and cents; persist
  `lastOutage` on the power seam.
- **Evidence:** source-verified.

#### M4 [carried F5] Repetitive skip notices evict the prompt window

- **Where:** `automation.ts#appendAutomationNotice` (167-193), skip fan-out at
  `automation.ts:775-781,827-833`, scheduler notice fan-out
  (`scheduler/index.ts:2316-2338`), prompt trimming (`providers/prompt.ts:701-708`).
- **Why:** every outage night appends new day-indexed `POWER_UNAVAILABLE` and
  `NOTICE-AUTO` rows. The prompt keeps the last 25 notices, so a few nights of a multi-rule
  outage push out the outage-start, incident and exhaustion notices the agent needs.
- **Fix:** update one notice per `(ruleId, year, cause)` with a `nightsSkipped` counter; keep
  the execution log out of the prompt-window notice feed.
- **Evidence:** source-verified.

#### M5 [new] `report_grid_outage` advertises and implements `extend`/`cause`, but the schema rejects both

- **Where:** `operations.ts:930-971` (description 938, handler 939-945);
  `input-schema-fallbacks.json` (`report_grid_outage: ["action","days"]`);
  `input-schema-fallbacks.ts#COMMON_TOOL_ARG_KEYS` (1199);
  `registry.ts#VALIDATION_ARG_KEYS` (638-653); coverage in
  `tests/unit/engine/enh-slice-25b.test.ts:332-357`.
- **Why:** the provider schema is built from fallback keys (action, days, plus `dry_run`)
  and the closed dispatch schema from `VALIDATION_ARG_KEYS`; neither contains `extend` or
  `cause`. A native agent following the tool description gets `VALIDATION_ERROR`. The only
  extend/cause coverage calls the handler directly.
- **Fix:** add a hand-written `inputSchema` (or register both keys in the fallback
  vocabulary) and add a dispatcher-level test.
- **Evidence:** source-verified.

#### M6 [new] Fuel is charged twice per litre

- **Where:** `infrastructure.ts#refuel_generator` (788-815) and
  `power-system.ts#advancePowerNight` (372-391).
- **Why:** refuelling debits `fuel_expense` and credits `cash`; each carried night debits
  `utilities` and credits `cash` again for the same litres, with no fuel inventory asset
  between them. A refuelled tank is paid for twice.
- **Fix:** capitalise delivered fuel into a fuel inventory account and expense from it at
  burn (or drop the nightly cash posting and keep a consumption memo).
- **Evidence:** source-verified.

#### M7 [new] Reserve-hours readout contradicts the burn model

- **Where:** `power-system.ts#generatorReserveHoursForState` (173-179), burn constants
  (89-90, 332-338); test pin `tests/unit/engine/enh-power-continuity.test.ts:118-126`; web
  display `src/_astro/src/game/power-plan.ts:131-137`.
- **Why:** reserve hours = `fuelL / loadKw`, while the tank actually drains `0.05 × kW` per
  night. With 100 L and 3.5 kW the readout says 28.6 "hours" (1.2 nights in the UI) while the
  engine covers ~100 nights; with zero load it reports 0 hours although backup is
  unlimited. The agent sees contradictory endurance signals.
- **Fix:** publish nights remaining from `generatorNightFuelLitres`, or derive hours from a
  published hours-per-night; report an explicit "unlimited" marker at zero load.
- **Evidence:** source-verified.

#### M8 [new] Storm outage length ignores campaign duration/severity and the calibrated derecho band

- **Where:** `power-system.ts#stormOutageDays` (446-455), `events.ts` campaign step (885-912)
  and outage loop (1144-1153), `eventSeverityMagnitude` (434-453),
  `calibrated-weather.ts#CALIBRATED_EXTREMES` (derecho `outageDays: [5,14]`, 319-335).
- **Why:** the step's `rawSeverity` is stored but not read for outage length, and the banded
  severity × compound factor caps the outage at 4 nights. The declared 3-day campaign step
  and the 5–14-day calibrated derecho band are both unreachable; overlap count, not the
  disaster, decides the length. Same-day derecho + power_outage steps also collide
  (`ALREADY_OUT` drops the second).
- **Fix:** use `rawSeverity`/`durationDays` for campaign outages, take the maximum across
  same-day steps, and reconcile the cap with the published derecho band.
- **Evidence:** source-verified.

#### M9 [new] Two independent outage generators with different rates and consequences

- **Where:** background roll `events.ts:93-97,1246-1275`; catalog `power_outage`
  `catalog/data/events/events.json:302-309`; incident opening `events.ts:1102-1143`;
  disclosure `operations.ts:1022-1027`.
- **Why:** the background roll is 0.25/year and opens no incident; the catalog event is
  0.20/year and opens one. Combined annual chance is ≈0.40 against the published 0.20
  (lat.md `weather#Seed and rate authority`). The status note calls the roll a "nightly
  draw" although it is one seeded day per year.
- **Fix:** one authority: derive the background outage from the catalog definition and share
  the incident path, or remove the extra roll; correct the disclosure text.
- **Evidence:** source-verified.

#### M10 [new] Selling the automation generator wipes infrastructure generator capacity

- **Where:** `automation-assets.ts#sellAutomationAsset` (585-605).
- **Why:** the sale unconditionally sets `generatorKw: 0`, `generatorFuelL: 0`,
  `autoTransfer: false`. If an infrastructure generator installed capacity
  (`infrastructure.ts:229-236`), selling the automation unit destroys it too, leaving no
  backup and losing paid fuel.
- **Fix:** recompute from remaining generator records; clear only when none remain.
- **Evidence:** source-verified.

#### M11 [new] One failed generator disables all backup

- **Where:** `power-system.ts#generatorInfrastructureFactor` (125-136).
- **Why:** `generators.some(failed)` returns 0 even when another generator is healthy, so a
  damaged unit zeroes the whole farm's backup factor (and the `backupCapacityKw` readouts
  still show the full kW).
- **Fix:** sum healthy generator capacity (or use the best unit) and report per-unit status.
- **Evidence:** source-verified.

#### M12 [new] No critical-load priority under an outage

- **Where:** `power-system.ts#POWER_LOAD_SHEDDING_MODE` (759-785), `powerAvailable`
  (233-242), automation skip paths (automation.ts:635-660,768-783,820-835).
- **Why:** `skip_all` sheds every automation asset at once when load exceeds generator
  capacity, including ventilation/frost heat, cold-chain and security. There is no
  published circuit priority, so "stop safely" is all-or-nothing.
- **Fix:** publish a critical-load rank and shed in that order; surface the rank beside the
  policy constant.
- **Evidence:** source-verified.

#### M13 [new] Staged catalog events are inert at the power seam

- **Where:** `arm_disaster_campaign` eventId branch (`registry/events.ts:243-303`),
  `events.ts#armCatalogEvent` (357-411), effect loops (events.ts:1102-1202).
- **Why:** staging only appends an `EventState`. Grid outage and structure damage are applied from the
  `triggered` list of the current tick, not from pre-armed `state.events`, so staging
  `power_outage` (advertised as reaching unreachable hazards) never cuts power even though
  `get_events` will show it active.
- **Fix:** resolve pre-armed events when their start tick opens (feed them into the same
  effect pass), or drop the staging claim.

### Low

#### L1 [new] Enabling-tool hints are wrong on outage surfaces

- **Where:** `observe-alerts.ts:4467` (`STORM_GRID_OUTAGE: 'report_grid_outage'`),
  `observe-alerts.ts:1719` (always `refuel_generator`), `operations.ts:1030`
  (`enablingTool: 'settle_power_export'` on `get_power_status`).
- **Why:** reporting an outage while the grid is down fails `ALREADY_OUT`; refuelling fails
  `UNKNOWN_ID` when no generator exists; export settlement is unrelated to an outage. The
  agent is pointed at dead ends.
- **Fix:** map to `get_power_status` plus a generator-state-dependent `refuel_generator` /
  `buy_automation` / `register_infrastructure_asset`.
- **Evidence:** source-verified.

#### L2 [new] Observation power type omits most projected fields

- **Where:** `observe.ts:3173-3178` vs `observe-views.ts:2898-2916`.
- **Why:** the declared type has four fields while the runtime projects six more
  (`generatorKw`, `autoTransfer`, `installedAutomationLoadKw`, `generatorReserveHours`,
  `pausedAutomation`, `pausedAutomationAssetIds`). Typed consumers cannot rely on the
  pause/reserve readout.
- **Fix:** extend the interface to the projection (or import a shared type).
- **Evidence:** source-verified.

#### L3 [new] The "Grid outage" supply shock does not touch the power seam

- **Where:** `catalog/data/supply-shocks/shocks.json:55-71` (`shock-grid-outage`),
  `supply-shocks.ts:65-66,197`.
- **Why:** it is a utility-price/rationing shock with `price_multiplier: 1`; it never cuts
  power or raises generator demand. Two unrelated "grid outage" concepts coexist.
- **Fix:** wire `category: 'grid'` into the power seam (report an outage) or rename the
  shock to a utility-supply disruption.
- **Evidence:** source-verified.

#### L4 [new] Fuel rounding can burn a full litre from a partial reserve

- **Where:** `power-system.ts#generatorNightFuelLitres` (347-354).
- **Why:** `max(1, ceil(min(burn, fuelL)))` bills 1 L when only 0.5 L remains; the state floors
  at zero, so the last litre is overstated.
- **Fix:** bill `min(burn, fuelL)` with the floor applied only when fuel ≥ 1, or carry the
  fraction.
- **Evidence:** source-verified.

#### L5 [new] Outage-end named deadline clamps at day 365 across a year boundary

- **Where:** `observe-alerts.ts:939-953`.
- **Why:** `endDay = min(365, day + remaining)` is wrong when the outage carries into the
  next crop year (a 30-night report on day 350), so the agent sees the wrong restore date.
- **Fix:** compute the absolute ordinal and publish `dueYearIndex` with `dueDay`.
- **Evidence:** source-verified.
