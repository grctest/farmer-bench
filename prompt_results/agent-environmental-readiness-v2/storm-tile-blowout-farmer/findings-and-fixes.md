# Findings and fixes — storm tile blowout (re-audit)

Re-audit of the storm-tile-blowout lens against the current checkout after remediation.
**No runtime probe was run**: this pass was static (lat.md docs, README.md, `src/` reads and
grep/glob only) per the operator's compute limit. Evidence labels follow the README:
**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact;
**runtime-probed** = executed here (none); **historical** = CHANGELOG/lat.md past change.

Verdict **READY-WITH-GAPS**: the Night storm→blowout→capacity-loss→repair loop is live and
reachable and sediment really debits soil, but the waterway/wet-spot half of the drainage
record is unreachable, the waterway sediment term is divided by 365, blowout odds are a
per-night roll rather than a per-storm one, and the profit lane still prices soil fertility
rather than a repair decision.

## Resolved since previous audit

- **F4 [Medium] Storm flag is event-driven, not weather-driven → Resolved.** No event id feeds
  the blowout roll any more. `blowoutProbabilityForField` takes `storm` and `windMs`, and the
  Night roll passes `storm: true` with the field-local wind; `stormTileBlowoutProbability`
  derives its own intensity from actual rain (`rain/25`) and wind (`(wind-8)/12`)
  (`src/farmbench/engine/agronomy-field-weather.ts:174-187`,
  `src/farmbench/engine/tile-drainage.ts:518-557`). The marginal effect of a storm is now the
  intensity multiplier on real weather. (Remaining scale caveat is N3.)
- **F6 [Low] Sediment and waterway condition are not agent-readable → Resolved.**
  `get_drainage_status` publishes `waterwayConditionPct`
  (`src/farmbench/tools/registry/infrastructure.ts:1008-1010`), `get_drainage_risk` publishes
  `waterwayConditionPct` and `sedimentLossKgHa`
  (`src/farmbench/tools/registry/observability.ts:2474-2481, 2505-2509`), and
  `get_erosion_status` publishes `waterwayConditionPct`
  (`src/farmbench/tools/registry/observability.ts:2555-2557`).
- **Related to the previous stage-5 gap (no alert re-issue) → Resolved in practice.** The
  blowout alert is state-derived, not one-shot: `environmentalReadinessAlerts` re-emits the
  high-severity `drainage:blowout:<field>` alert with `enablingTool: repair_tile` on every
  observation while `tileBlowout` is true
  (`src/farmbench/engine/observe-alerts.ts:1241-1249`). The queued *work order* is still not
  re-created after cancellation (see stage 5), but the agent is not left without a signal.
- **Prompt remediation claim (sediment-loss finding) → Verified in current code, with
  caveats.** Night settlement consumes `waterwaySedimentLossForField` in the erosion rate and
  applies a real `applyErosionSoilDebit` (nutrient/organic-matter loss), and the stored
  `erosionLossKgHa` feeds `soilMemoryYieldFactor`
  (`src/farmbench/engine/agronomy.ts:1516-1540`, `src/farmbench/engine/soil.ts:1481-1547`,
  `src/farmbench/engine/yield.ts:377-386`). The unit-scaling bug that remains is N2, and the
  inert waterway is N1.
- **Blowout is now Night-only.** The uncommitted remediation adds
  `context.completedClock.phase === 'night'` to the blowout block
  (`src/farmbench/engine/agronomy-field-weather.ts:160-165`), so the roll is once per field
  per Night instead of once per agronomy tick (four times a day).

## Open findings (severity-ranked)

### N1 [High] Waterway and wet-spot drainage geometry is unreachable

- **Status:** new. This also makes F1's consequence inert today.
- **Where:** `src/farmbench/tools/registry/field-work.ts#install_tile` (`1388-1448`);
  `src/farmbench/engine/tile-drainage.ts#waterwayConveyanceShare` (`362-366`),
  `#waterwaySedimentLossForField` (`644-659`), `#waterwayAnnualMaintenanceCents` (`669-673`),
  `#pondDepthMmForField` (`276-287`); `src/farmbench/engine/coop-system.ts:917-923`.
- **Why:** `install_tile` accepts `waterwayFraction`, `wetSpotFraction`,
  `waterwayCondition`, `tileCondition`, `spacingM`, `depthM` and
  `drainageCoefficientMmPerDay` in its schema but explicitly ignores them, echoing them as
  `ignoredArgs` (`field-work.ts:1423-1431`); its `priorDrainage` default pins both fractions
  at 0 (`1432-1438`), and contractor tiling does the same (`coop-system.ts:917-923`). A grep
  of `src/farmbench` finds no writer that sets `waterwayFraction` to a positive value
  anywhere (even the validity metamorphic fixture keeps it 0), and `wetSpotFraction` is only
  set positive by that non-play validity fixture (`src/farmbench/validity/metamorphic.ts:315`).
- **Consequences (source-verified):** with `waterwayFraction = 0`,
  `waterwayConveyanceShare` is always 0, `waterwaySedimentLossKgHa` exposure is always 1, so
  `waterwayCondition` has *no* effect on sediment loss and the permanent post-blowout
  degradation is cosmetic; `waterwayAnnualMaintenanceCents` is always 0; and
  `wetSpotPondingDays` returns 0, so `pondDepthMm` is always 0 for tiled fields and the
  pond-depth input to the drown-out gate (`src/farmbench/engine/crop-kill-gates.ts:110,
  214-215`) never fires on a tiled field.
- **Fix:** give a tiled field a bounded real geometry. Either derive defaults on install
  (e.g. `waterwayFraction` from field width/slope, `wetSpotFraction` from soil class) or
  honour caller values after `assertFieldDrainage` bounds and drop them from `ignoredArgs`;
  add a `manage_water_ops` action to establish/rehabilitate a grassed waterway; seed opening
  drainage records (if any) with the same values. Add an invariant/test that a tiled field can
  carry a positive waterway fraction and that sediment loss falls as condition rises.
- **Evidence:** source-verified.

### F1 [Medium] Repair never restores the waterway

- **Status:** still present (consequence masked by N1).
- **Where:** `src/farmbench/engine/tile-drainage.ts#repairTileBlowout` (`592-600`);
  `#applyTileBlowout` (`573-589`, waterway cut at `585`).
- **Why:** a blowout multiplies `waterwayCondition` by 0.7 (floored at 0.2) and nothing raises
  it again: `repairTileBlowout` only clears the blowout/outlet and raises `tileCondition` to
  at least 0.9. Because `waterwayFraction` is 0 today (N1) the degraded value currently drives
  nothing, but once N1 is fixed the waterway would stay permanently degraded and keep raising
  sediment loss and lowering conveyance for the rest of the run. Severity is Medium only
  because N1 masks the consequence today; it becomes High once the waterway is reachable.
- **Fix:** in `repairTileBlowout`, restore `waterwayCondition` (e.g.
  `Math.max(field.waterwayCondition ?? 1, 0.9)`) or price a separate waterway rehabilitation
  action; reflect it in `waterwayAnnualMaintenanceCents`.
- **Evidence:** source-verified.

### N2 [Medium] Waterway sediment is annualised twice (event loss divided by 365)

- **Status:** new.
- **Where:** `src/farmbench/engine/agronomy.ts:1508-1531`.
- **Why:** `erosionRateKgHa` is an annual rate, but `waterwaySedimentKgHa` from
  `waterwaySedimentLossForField` is a per-settlement event quantity for that tick. Both are
  summed into `erosionLossKgHa` and then divided by 365 for the Night debit
  (`nightlySoilLossKgHa = (erosionLossKgHa ?? 0) / 365`). The waterway term is therefore
  shrunk 365×, and the stored `erosionLossKgHa` (published as "season soil loss" by
  `get_erosion_status`) mixes an annual rate with one tick's event loss.
- **Fix:** keep the annual rate and the event loss separate, e.g.
  `nightlySoilLossKgHa = erosionRateKgHa / 365 + waterwaySedimentKgHa` on Night, and persist
  `erosionLossKgHa` as the annual rate (or a documented blended metric). Pin it with a unit
  test that a 10 mm waterway night debits approximately the computed kg/ha rather than 1/365
  of it.
- **Evidence:** source-verified.

### N3 [Medium] Blowout probability is a per-night roll with no storm gate

- **Status:** new (interacts with F3).
- **Where:** `src/farmbench/engine/tile-drainage.ts#tileBlowoutProbability` (`462-511`),
  `#stormTileBlowoutProbability` (`513-557`);
  `src/farmbench/engine/agronomy-field-weather.ts:174-187`.
- **Why:** the comment says "probability per wet season", but the value is compared to one
  `uniform` draw every Night. At as-new condition, 1% slope, no rain and no wind the base is
  `0.01 + 0.04/15 ≈ 0.0127`, i.e. ≈99% chance of at least one blowout across 365 Nights
  (`1 − 0.9873^365`); average rain pushes it toward ≈99.8%. There is no wet-season or storm
  gate, no seasonal exclusion (winter nights roll too), and no cooldown, so blowout/repair is
  an almost-certain annual cycle even in a year with no storm. The "storm-driven" premise is
  then carried by the multiplier, not by the trigger.
- **Fix:** either reinterpret the formula as per-storm and gate the roll on storm/wet
  conditions (e.g. `rainMm >= STORM_RAIN_MM || windMs >= STORM_WIND_MS`) with a per-storm
  probability, or keep the nightly roll and divide the constants by a calibration factor
  pinned to an expected blowouts-per-year target. Add a cooldown (F3) and pass
  `yearsSinceInstall` (N9).
- **Evidence:** source-verified (arithmetic from the source formula; no simulation run).

### N4 [Medium] Blowout odds and sediment disagree across three readouts

- **Status:** new.
- **Where:** `src/farmbench/tools/registry/infrastructure.ts:1011-1028`
  (`stormTileBlowoutProbability` with regional rain/wind), `src/farmbench/tools/registry/observability.ts:2470-2481`
  (`blowoutProbabilityForField` without `storm` or wind, and sediment from raw daily rain), and
  `src/farmbench/engine/agronomy-field-weather.ts:174-187` (storm formula with field-local
  weather at Night).
- **Why:** the same field/day can show three different blowout probabilities: a regional
  storm number on `get_drainage_status`, an un-stormed rain-only number on
  `get_drainage_risk`, and the field-local number that actually settles. `get_drainage_risk`
  also computes `sedimentLossKgHa` from daily `rainMm` while settlement uses the quarter-day
  `runoffDepthMm`, and it does not short-circuit `tileBlowout` (it quotes odds for an already
  blown field). An AI agent choosing whether to repair sees numbers that do not reconcile with
  the settlement.
- **Fix:** extract one shared projection (e.g. `drainageRiskReadout(field, weather, storm)`)
  used by both tools and the Night roll, passing the same `storm`, `windMs`, `rainMm`/runoff
  basis and the same `tileBlowout` short-circuit; publish the formula inputs in the tool data
  so the agent can see which number it is reading.
- **Evidence:** source-verified.

### N5 [Medium] Drainage enabling hints name the wrong or an unregistered tool

- **Status:** new.
- **Where:** `src/farmbench/tools/registry/infrastructure.ts:1029-1033`;
  `src/farmbench/tools/registry/observability.ts:2511-2512`;
  `src/farmbench/engine/coop-system.ts:1304`.
- **Why:** for a healthy tiled field `get_drainage_status` returns
  `enablingTool: 'manage_water'`, but `manage_water` is the livestock water tool
  (`src/farmbench/tools/livestock/livestock.ts:184-197`, gated on `state.livestock.length > 0`);
  the outlet actions live on `manage_water_ops`
  (`src/farmbench/tools/registry/water-operations.ts:89-94, 281-345`). The coop notice tells
  the agent to use `set_drainage_outlet`, which is not a registered tool at all. And
  `get_drainage_risk` always says `repair_tile` once tile is installed, which returns
  `NO_BLOWOUT` when the field is healthy.
- **Fix:** point the hints at `manage_water_ops` with `enablingArgs: { action: 'outlet' }`
  (or `block`/`unblock`), replace `set_drainage_outlet` in the coop message, and branch
  `get_drainage_risk` on `tileBlowout`. Add these names to the enabling-tool coverage check.
- **Evidence:** source-verified.

### N6 [Medium] `get_drainage_status` is empty before tile exists and its install branch is unreachable

- **Status:** new (corrects the previous 01-orientation claim that an unknown field returns `NOT_FOUND`).
- **Where:** `src/farmbench/tools/registry/infrastructure.ts:953-1040` (filter at `985-987`,
  `enablingTool` at `1029-1033`).
- **Why:** the handler filters to `field.drainage !== undefined`, so on an opening farm with no
  installed tile it returns `fields: []` plus rain/wind, and the
  `enablingTool: 'install_tile'` branch can never be reached for a field without drainage. An
  unknown `fieldId` also returns `OK` with an empty list rather than `NOT_FOUND`. The tool is
  read-only but does not set `readOnly: true`.
- **Fix:** emit one row per field, defaulting `tileInstalled: false`,
  `effectiveDrainageMmPerDay: 0`, `blowoutProbability: 0` and `enablingTool: 'install_tile'`;
  return `NOT_FOUND` for a supplied unknown id; mark the definition `readOnly: true`.
- **Evidence:** source-verified.

### F5 [Medium] No paired repair-vs-neglect profit lens

- **Status:** still present.
- **Where:** `src/farmbench/runner/lifecycle-drivers-environmental.ts:1049-1052`
  (`soilLens('storm-tile-blowout-farmer', 'soil.N/P/K', FERTILE, DEPLETED, ['drained','blown-out'])`).
- **Why:** the only lens named for this lens patches the first field's soil N/P/K
  (`FERTILE`/`DEPLETED`, `746-761`); it prices soil fertility, not a drainage repair decision.
  No lens patches `drainage.tileBlowout`/`tileCondition` or posts repair cash, so the payoff of
  "repair promptly" vs "leave blown" is not demonstrated (the previous stage-7 gap stands).
- **Fix:** add a `fieldTransform` lens with arms `tile_repaired`/`tile_blown` that patches the
  first field's `drainage` (blowout/condition/waterway) and optionally posts the repair cost as
  a settlement step, with `horizonDays: 365`, `metric: 'nav'`, and regenerate the reference
  artifact.
- **Evidence:** source-verified (registry) + committed-artifact (baseline described in
  `lat.md/scoring.md`).

### F2 [Low] A stale repair order can charge a second time

- **Status:** still present (latent; no reachable trigger found).
- **Where:** `src/farmbench/tools/registry/infrastructure.ts:1090-1114` (zeroes one bound
  order) and `src/farmbench/engine/crop-interventions.ts#applyTileRepairCompletion`
  (`178-232`, posts `effectData.repairCostCents` without checking `tileBlowout`).
- **Why:** completion repairs and charges whenever a `repair_tile` order completes, even if
  the tile is already repaired, and the direct tool zeroes only the first matching order. I
  could not find a path that creates two live repair orders: the only creator is the Night
  agronomy roll, gated by `repairPending` (`agronomy-field-weather.ts:166-172`), and
  agent-created construct orders always carry `construct_structure`/`construct_infrastructure`
  (`src/farmbench/tools/registry-work-orders.ts:840-904`), never `repair_tile`. So the
  double-charge is a latent code weakness rather than a reachable one.
- **Fix:** early-return in `applyTileRepairCompletion` unless
  `field.drainage.tileBlowout === true`, and zero every matching non-terminal order in
  `repair_tile` (or refuse a second order at creation).
- **Evidence:** source-verified.

### F3 [Medium] Blowout re-roll has no cooldown

- **Status:** still present.
- **Where:** `src/farmbench/engine/agronomy-field-weather.ts:160-187`.
- **Why:** after a repair the very next Night can blow the same field again; there is no
  persisted `lastBlowoutDay`/cooldown and no requirement for a fresh storm. Combined with N3
  this turns drainage into a near-continuous repair tax.
- **Fix:** persist a repair/blowout day on `FieldDrainage` and skip the roll for
  `blowoutCooldownDays` (e.g. 10-14) after a repair, or require a fresh storm/wet threshold.
- **Evidence:** source-verified.

### N7 [Low] Annual drainage maintenance is charged but restores nothing

- **Status:** new.
- **Where:** `src/farmbench/engine/automation.ts:328-424` (charge at `384-424`);
  `src/farmbench/engine/tile-drainage.ts#decayTileCondition` (`602-616`),
  `#tileAnnualMaintenanceCents` (`661-666`), `#waterwayAnnualMaintenanceCents` (`668-673`).
- **Why:** on day 1 the run charges tile+waterway maintenance to `utilities`, but tile
  condition still decays and waterway condition is never raised; the waterway maintenance
  line is always 0 because the fraction is 0 (N1). Maintenance is a pure tax with no state
  benefit, and `decayTileCondition(field, 0)` still returns a fresh object every Night.
- **Fix:** make paying maintenance slow or reverse decay (or raise waterway condition by a
  bounded amount), or drop the charge; only rebuild the drainage object when a value changes.
- **Evidence:** source-verified.

### N8 [Low] Pond depth has two different Night writers

- **Status:** new.
- **Where:** `src/farmbench/engine/automation.ts:357-380` (infiltration = tile design
  coefficient, runoff = daily rain) and
  `src/farmbench/engine/agronomy-field-weather.ts:374-390` (infiltration =
  `infiltrationCapacityMm`, runoff = quarter-day depth).
- **Why:** the scheduler system runs before agronomy (`src/farmbench/engine/tick.ts:26-43`),
  so the automation's `pondDepthMm` is overwritten by agronomy's different formula in the
  same Night. Two formulas write one persisted value; only the last is observable.
- **Fix:** keep one owner (agronomy, which has the soil infiltration input) and delete the
  automation write, or make automation the owner and pass its value through.
- **Evidence:** source-verified.

### N9 [Low] `yearsSinceInstall` is never supplied on the live path

- **Status:** new.
- **Where:** `src/farmbench/engine/agronomy-field-weather.ts:79-92`;
  `src/farmbench/engine/tile-drainage.ts:475, 489`.
- **Why:** the age penalty (`min(0.35, years*0.02)`) is part of the probability curve, but the
  field wrapper never passes `yearsSinceInstall`, and `FieldDrainage` stores only
  `lastTileInspectionYear`, not an install year. Older tile is therefore not riskier in
  practice.
- **Fix:** persist an install year in `installTile` and pass
  `yearsSinceInstall = max(0, yearIndex - installYear)` through the wrapper.
- **Evidence:** source-verified.

### N10 [Low] The `tile_blowout` runoff-stamp source is never written

- **Status:** new.
- **Where:** `src/farmbench/engine/infrastructure-assets.ts:237` (source union),
  `2713-2759` (`stampDrainageRunoff`), `3339-3346` (`failed_drainage` only),
  `3115` (invariant accepts `tile_blowout`).
- **Why:** the stamp source and invariant admit `tile_blowout`, but no caller writes it; a
  blowout leaves no persisted water/soil-loss stamp, so the flood-exposure and persistence
  consequences only exist for failed ditch/culvert assets.
- **Fix:** stamp a `tile_blowout` runoff record in the blowout branch (water/soil from the
  blown field), or remove the unused source from the union and invariant.
- **Evidence:** source-verified.

### N11 [Low] Tile capex and repairs are capitalised in the ledger but not in NAV

- **Status:** new.
- **Where:** `src/farmbench/tools/registry/infrastructure.ts:1072-1084`;
  `src/farmbench/engine/crop-interventions.ts:190-209`;
  `src/farmbench/engine/ledger.ts:71` (`structures` is an asset);
  `src/farmbench/engine/scoring.ts:784-796` (NAV structures comes from `state.structures`,
  not the ledger).
- **Why:** tile installation and repair debit `structures`/credit `cash`, so the balance
  sheet shows an asset swap, while NAV counts cash but ignores the ledger structures balance.
  The two published views disagree by the whole tile spend; an agent reading the balance
  sheet can conclude a repair was free when NAV fell by its cost.
- **Fix:** either post repairs to a `repairs` expense account (keeping install capitalised)
  or add a bounded drainage-improvement value to the NAV structures bucket, and document
  which basis the benchmark scores.
- **Evidence:** source-verified.

### N12 [Low] The drainage tool group is absent from the tool catalog docs

- **Status:** new.
- **Where:** `lat.md/tool-catalog.md`, `lat.md/tool-domains.md`.
- **Why:** neither file mentions `install_tile`, `get_drainage_status`,
  `get_drainage_risk`, `get_erosion_status`, `repair_tile` or `manage_water_ops` (grep finds
  no match), so an agent (or a doc-driven reviewer) reading the catalog cannot discover the
  drainage group, its phases or its enabling hints. `lat.md/land-water.md:45-47` is the only
  doc that names two of them.
- **Fix:** add a "Drainage and water operations" subsection to `tool-catalog.md` (tool names,
  phases, domain, enabling tools) and reference it from `tool-domains.md`.
- **Evidence:** source-verified (doc grep).

## Not re-verified

- No runtime probe, test, check chain or 365-day season run was executed, so every numeric
  claim above is arithmetic or source reading, not measured simulation output.
- The committed reference-year artifact was not regenerated or checked.
