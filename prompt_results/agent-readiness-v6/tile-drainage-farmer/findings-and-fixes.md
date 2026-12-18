# Findings and fixes — tile-drainage farmer (re-audit)

Source-first re-audit against the current checkout. **No tests, check chain, dispatcher probe, or model provider were run**; every finding is **source-verified** (or **source-derived arithmetic** where stated). Prior ids are used as leads only. Severity: Critical (core-loop blocker/state corruption/harness crash/money mint), High (advertised capability dead, materially misleading, economically exploitable, major compliance gap), Medium (partial mechanic, hidden state, material agent friction), Low (localized schema/doc/helper drift).

## Resolved since prior audit (do not re-report as open)

- **L-63-1 — resolved.** `src/farmbench/engine/observe-views.ts#projectFieldBlocks` (lines 3606–3625) now publishes `tileInstalled`, `tileBlowout`, `tileConditionPct`, `effectiveDrainageMmPerDay`, `waterwayConditionPct`, `outletBlocked`, `outletControl` from `field.drainage`. Source-verified.
- **TD-03 — resolved.** `drainageNightEffects` has a live Night caller: `src/farmbench/engine/automation.ts` (import line 41; `advanceDrainageNight` lines 328–381; `runNightAutomations` line 557), itself called from `src/farmbench/engine/scheduler/index.ts#runScheduler` (line 2309). Source-verified.
- **M-63-1 — no longer reproduces.** Direct `repair_tile` refuses a second call with `NO_BLOWOUT` (`src/farmbench/tools/registry/infrastructure.ts:1058–1060`) and completes at most one bound order with `repairCostCents: 0` (`:1090–1114`), so `src/farmbench/engine/crop-interventions.ts#applyTileRepairCompletion` (`:190–209`) does not double-charge. Source-verified.

## Open findings (severity-ranked)

### TD-04 [High] Waterway and wet-spot geometry are unreachable through the public tool surface

- **Where:** `src/farmbench/tools/registry/field-work.ts#install_tile` (`:1422–1447`, design keys echoed in `ignoredArgs` at `:1423–1431`, `priorDrainage` defaults at `:1432–1438`); `src/farmbench/engine/coop-system.ts:917–923` (contractor tiling also pins both fractions to 0); `src/farmbench/engine/tile-drainage.ts#waterwayConveyanceShare` (`:362–366`), `#waterwayAnnualMaintenanceCents` (`:668–673`), `#wetSpotPondingDays` (`:333–356`), `#pondDepthMmForField` (`:276–287`); `src/farmbench/tools/registry/observability.ts#getDrainageRisk` (`:2474–2481`).
- **Why:** a grep over `src/farmbench` finds no public writer that sets `waterwayFraction` or `wetSpotFraction` to a positive value; the sole positive `wetSpotFraction` is the non-play `src/farmbench/validity/metamorphic.ts:315`. `install_tile`'s schema admits both keys (`input-schema-fallbacks.json#tools.install_tile`) but the handler zeroes them.
- **Consequence:** `waterwayConveyanceShare = 0` always, so `waterwayCondition` never changes sediment loss; `waterwayAnnualMaintenanceCents = 0` always; `wetSpotPondingDays = 0`, so tiled `pondDepthMm` is always 0 and the pond/drown input (`src/farmbench/engine/crop-kill-gates.ts:214–215`) never fires on a tiled field; yet `get_drainage_risk` publishes a `sedimentLossKgHa` number. An advertised branch of the drainage tech tree is dead and the readout is misleading.
- **Fix:** in `install_tile`, derive bounded defaults (e.g. `waterwayFraction` from field width/slope through `slopePctForField`, `wetSpotFraction` from soil class) **or** honour the caller keys after `validateTileSystem`-style bound checks and remove them from `ignoredArgs`; apply the same defaults in `coop-system.ts#...` contractor tiling; add an invariant that a tiled field may carry a positive waterway fraction and that sediment loss falls as `waterwayCondition` rises.
- **Positive regression:** install tile on a sloped field, then assert `drainage.waterwayFraction > 0`, `waterwayAnnualMaintenanceCents > 0`, and that raising `waterwayCondition` lowers `waterwaySedimentLossForField`; `get_drainage_risk.sedimentLossKgHa` moves accordingly.
- **Negative regression:** a caller supplying `waterwayFraction: 5` or `wetSpotFraction: -1` is rejected with `VALIDATION_ERROR` at the boundary and no state mutation.
- **Evidence:** source-verified.

### TD-05 [High] "Storm" blowout is an unguarded nightly roll — ≈99% chance per season, no cooldown

- **Where:** `src/farmbench/engine/tile-drainage.ts#tileBlowoutProbability` (`:466–511`, 0.01 floor), `#stormTileBlowoutProbability` (`:518–557`); `src/farmbench/engine/agronomy-field-weather.ts#blowoutProbabilityForField` (`:71–99`) and `#settleFieldWeatherAndSoil` (`:160–187`, nightly roll).
- **Why (source-derived arithmetic):** at as-new condition, 1% slope, free outlet, no rain/wind, `base = 0.01 + (1/15)*0.04 ≈ 0.01267`, `stormIntensity = 0`, so `p ≈ 0.0127` per Night. Over 365 Nights `1-(1-p)^365 ≈ 0.9906`; with ~3 mm average rain `p ≈ 0.026` and the chance is effectively 1. The `repairPending` check (`:166–172`) allows only one live blowout at a time but the next Night after a direct repair is eligible again — no cooldown, no wet-season or storm threshold.
- **Consequence:** blowout/repair is an almost-certain annual cycle (~4.6 minimum events at the floor), a ≈$76/ac-per-event cash drain, and it punishes prompt repair. The docstring "probability per wet season" (`tile-drainage.ts:463`) and the tool description "storm-driven blowout odds" (`infrastructure.ts:961`) are materially misleading.
- **Fix:** gate the roll on a published storm/wet condition (`rainMm >= STORM_RAIN_MM || windMs >= STORM_WIND_MS`) and reinterpret the formula as a per-storm probability calibrated to a target blowouts-per-year; persist a `lastBlowoutDay`/`lastTileRepairDay` on `FieldDrainage` and skip the roll for a `blowoutCooldownDays` window; pass `yearsSinceInstall` (see TD-09).
- **Positive regression:** a dry, calm 365-day run with a tiled field produces zero or at most one blowout; a seeded heavy-rain/wind night produces a blowout with the published storm probability.
- **Negative regression:** a field repaired on day `d` cannot blow out again on day `d+1` (cooldown stamp suppresses the roll).
- **Evidence:** source-verified + source-derived arithmetic; **no runtime frequency measured**.

### D-01 [Medium] Tile install and repair capitalize to `structures` ledger but NAV reads `state.structures[]`

- **Where:** `src/farmbench/tools/registry/field-work.ts#install_tile` (`:1461–1473`); `src/farmbench/tools/registry/infrastructure.ts#repair_tile` (`:1072–1084`); `src/farmbench/engine/crop-interventions.ts#applyTileRepairCompletion` (`:190–209`); `src/farmbench/engine/ledger.ts#CHART_OF_ACCOUNTS` (`:71`, `structures` is an asset); `src/farmbench/engine/scoring.ts#rawNavSums` (`:784–796`) and `#computeDetailedNav` (`:1922`). **Still open at its current symbol owners.**
- **Why:** both postings debit `structures` / credit `cash`. NAV's `structures` bucket is derived from `state.structures[]` + registered infrastructure/manure facilities, not the ledger `structures` balance. So cash falls, P&L shows no expense, and NAV loses the cash without gaining a scored asset; balance-sheet and NAV views disagree by the whole tile spend.
- **Fix:** post tile **repairs** (direct tool and work-order helper) to an expense account (`repairs` or `utilities`) with the cash credit; for **installation**, either add a bounded drainage-improvement value to the NAV `structures` bucket (owned by `tile-drainage.ts` and priced in `scoring-nav-helpers.ts`) or document that the score treats tile as a pure cash cost. Keep `postLedgerEntry` as the only cash authority and recompute `finance.cashCents` from the ledger as today.
- **Positive regression:** after a 7,600 c repair, the P&L shows a 7,600 c expense and `computeDetailedNav` drops by exactly the cash spent; balance sheet `structures` and NAV `structures` reconcile to the same basis.
- **Negative regression:** a caller cannot choose the posting account or amount — both are engine-derived and a repeated `repair_tile` posts nothing (`NO_BLOWOUT`).
- **Evidence:** source-verified.

### TD-06 [Medium] Waterway sediment event loss is annualized twice (divided by 365)

- **Where:** `src/farmbench/engine/agronomy.ts:1508–1531`.
- **Why:** `erosionRateKgHa` is an annual rate while `waterwaySedimentKgHa` from `waterwaySedimentLossForField` (`tile-drainage.ts:644–659`) is a per-tick event quantity. They are summed into `erosionLossKgHa` and the sum is divided by 365 for the Night soil debit (`:1527–1530`), shrinking the sediment term 365×. The stored `erosionLossKgHa` also mixes an annual rate with one tick's event loss.
- **Fix:** keep the two terms separate: `nightlySoilLossKgHa = erosionRateKgHa / 365 + waterwaySedimentKgHa` on Night, and persist `erosionLossKgHa` as the documented annual rate (or a clearly labelled blended metric). Add a unit test that a 10 mm waterway-night debits approximately the computed kg/ha, not 1/365 of it.
- **Positive regression:** with a positive `waterwayFraction`, the Night soil debit changes by the full `waterwaySedimentKgHa` for that tick.
- **Negative regression:** with no tile installed, `waterwaySedimentKgHa = 0` and the nightly debit equals `erosionRateKgHa / 365` exactly (unchanged legacy behaviour).
- **Evidence:** source-verified.

### TD-07 [Medium] Drainage status and contractor notices advertise wrong or unregistered enabling tools

- **Where:** `src/farmbench/tools/registry/infrastructure.ts#getDrainageStatus` (`:1029–1033`, `enablingTool: 'manage_water'` for a healthy tiled field); `src/farmbench/tools/livestock/livestock.ts` (`:184–197`, `manage_water` is the livestock tool, `available: state.livestock.length > 0`, `prerequisite: 'livestock'`); `src/farmbench/tools/registry/observability.ts#getDrainageRisk` (`:2511–2512`, always `repair_tile` once installed even when healthy → `NO_BLOWOUT`); `src/farmbench/engine/coop-system.ts:1304` (`set_drainage_outlet`, not registered).
- **Why:** the correct outlet tool is `manage_water_ops` (`water-operations.ts:89–94, 281–345`), and `observe-views.ts#drainageRetentionReadout` (`:774`) already says so. `manage_water` is hidden from a no-livestock drainer by `availableToolsForState`; `set_drainage_outlet` matches no registry name or `TOOL_NAME_ALIASES` entry (`registry.ts:936–945`). Agent-visible hints therefore point at an unavailable tool, an irrelevant tool, or a phantom.
- **Fix:** change `get_drainage_status` to `enablingTool: 'manage_water_ops'` (ideally with `enablingArgs: {action:'outlet'}`), branch `get_drainage_risk` on `tileBlowout === true ? 'repair_tile' : 'manage_water_ops'`, replace `set_drainage_outlet` in the coop notice with `manage_water_ops action:outlet`, and add all three to `enabling-tool-integrity` coverage checks.
- **Positive regression:** a tiled, healthy field's status read returns a hint that `findTool(hint)` resolves to a phase-available tool for a livestock-free state.
- **Negative regression:** no observation, notice or tool data contains an enabling tool that fails `validateRegisteredToolReference` or `findTool`.
- **Evidence:** source-verified.

### TD-01/D-02 [Low] `install_tile` ignores caller design fields and never validates them against `TILE_DESIGN_BOUNDS`

- **Where:** `src/farmbench/tools/registry/field-work.ts#install_tile` (`:1422`, `const system = DEFAULT_TILE_SYSTEM`; `:1423–1431`, seven keys echoed in `ignoredArgs`; `:1439–1448`, install with the default); `src/farmbench/engine/tile-drainage.ts#TILE_DESIGN_BOUNDS/#validateTileSystem` (`:84–140`). **Still open at its current symbol owner.**
- **Why:** the schema admits `spacingM`, `depthM`, `drainageCoefficientMmPerDay`, `wetSpotFraction`, `waterwayFraction`, `tileCondition`, `waterwayCondition`, and the dispatcher validation schema accepts them, so the echo is reachable — but no caller value is ever applied or bounded. `TILE_DESIGN_BOUNDS` is checked only against the constant.
- **Fix:** build the `TileSystem` from caller values with `validateTileSystem` before `installTile`, and either honour geometry keys within published bounds (TD-04) or remove them from the schema/ignoredArgs if install is intentionally fixed-design; document the choice in the tool description.
- **Positive regression:** a caller requests spacing 10 m / depth 1.2 m / coefficient 15 mm/day and the persisted `field.drainage.tile` reflects them; cost reprices from the same engine authority.
- **Negative regression:** spacing 100 m or coefficient 100 mm/day returns `VALIDATION_ERROR` with the bound path and no ledger or field mutation.
- **Evidence:** source-verified.

### D-08 [Low] Auto-queued blowout repair is an unbound `construct` order

- **Where:** `src/farmbench/engine/agronomy-field-weather.ts#settleFieldWeatherAndSoil` (`:233–246`): `createWorkOrder({ operation: 'construct', effectData: { kind:'repair_tile', repairCostCents } })` with no `machineId`, `operatorId`, `requiredAttachmentId` or `attachmentKind`. **Still open at its current symbol owner**; direct `repair_tile` completes it exactly once (resolved M-63-1) and is the practical recovery.
- **Why:** the construct attachment gate applies only to `kind: 'construct_structure'` (`src/farmbench/engine/scheduler/machine-capability.ts:382–425`), so this order has no deterministic activation path; completion settlement works only if it happens to complete (`crop-completion.ts:1757–1758`).
- **Fix:** either create a bound repair work order (correct operation and `requiredAttachmentId`/attachment kind priced from the engine) or drop the auto-created order and rely solely on the state-derived `repair_tile` alert, keeping the notice as the recovery signal.
- **Positive regression:** after a seeded blowout, an agent can activate and complete the queued repair through `activate_work_order` on the opening fleet, restoring capacity without a direct tool call.
- **Negative regression:** a second completion of the same order posts no second charge; a healthy field's `repair_tile` returns `NO_BLOWOUT`.
- **Evidence:** source-verified.

### TD-08 [Low] Two Night writers for `drainage.pondDepthMm`

- **Where:** `src/farmbench/engine/automation.ts#advanceDrainageNight` (`:357–380`, infiltration = tile design coefficient, runoff = daily rain); `src/farmbench/engine/agronomy-field-weather.ts:374–390` and `src/farmbench/engine/agronomy.ts:1554–1556` (infiltration capacity + quarter-day runoff). Scheduler runs before agronomy (`tick.ts#CANONICAL_SYSTEM_ORDER:26–43`), so agronomy's value wins.
- **Fix:** keep one owner (agronomy has the soil infiltration input) and delete the automation write, or make automation the owner and pass its value through so agronomy does not overwrite it.
- **Positive regression:** after one Night tick, the persisted `pondDepthMm` equals the single authority's computed value and an observation read matches it.
- **Negative regression:** no field shows a pond depth from a discarded intermediate write.
- **Evidence:** source-verified.

### TD-09 [Low] `yearsSinceInstall` never supplied on the live blowout path

- **Where:** `src/farmbench/engine/agronomy-field-weather.ts#blowoutProbabilityForField` (`:79–92`) omits it; `src/farmbench/engine/tile-drainage.ts#tileBlowoutProbability` (`:475, 489`) applies `agePenalty = min(0.35, years*0.02)`; `src/farmbench/engine/tile-drainage.ts#FieldDrainage` (`:28–67`) has no install year.
- **Fix:** persist `installYearIndex` in `installTile` and pass `yearsSinceInstall = max(0, state.clock.yearIndex - installYearIndex)` through `blowoutProbabilityForField`.
- **Positive regression:** identical weather/condition yields a higher blowout probability for tile installed in a prior year than for new tile.
- **Negative regression:** a field with no install-year record falls back to age 0 and keeps legacy probabilities.
- **Evidence:** source-verified.

### TD-10 [Low] Repair never restores waterway condition

- **Where:** `src/farmbench/engine/tile-drainage.ts#applyTileBlowout` (`:573–589`, multiplies `waterwayCondition` by 0.7 floored at 0.2) and `#repairTileBlowout` (`:592–600`, restores only `tileCondition`).
- **Why:** the blowout-induced waterway degradation is permanent; currently masked by TD-04 (fraction 0 makes it inert), but it becomes a real sediment/conveyance penalty once geometry is reachable.
- **Fix:** in `repairTileBlowout`, restore `waterwayCondition` to at least 0.9 (or price a separate waterway-rehabilitation action) and reflect it in `waterwayAnnualMaintenanceCents`.
- **Positive regression:** after a blowout and repair, `waterwayConditionPct` returns to ≥90% and sediment loss falls back to the maintained curve.
- **Negative regression:** a blowout with no repair keeps the degraded condition and higher sediment loss.
- **Evidence:** source-verified.

### TD-11 [Low] Annual drainage maintenance is a pure tax that restores nothing

- **Where:** `src/farmbench/engine/automation.ts#advanceDrainageNight` (day-1 `utilities` charge at `:384–424`); `src/farmbench/engine/tile-drainage.ts#decayTileCondition` (`:602–616`), `#tileAnnualMaintenanceCents` (`:661–666`), `#waterwayAnnualMaintenanceCents` (`:668–673`).
- **Why:** paying 250 c/acre does not slow or reverse condition decay; the waterway line is always 0 (TD-04). Maintenance is a fee with no state benefit.
- **Fix:** make paid maintenance apply a bounded condition credit (e.g. `decayTileCondition(field, years, maintenancePaid)`) and raise waterway condition within bounds, or drop the charge; also avoid rebuilding the drainage object when nothing changes (`decayTileCondition(field, 0)` currently returns a fresh object each Night).
- **Positive regression:** a field whose maintenance was paid ends the year at a higher tile condition than an otherwise identical neglected field.
- **Negative regression:** a field with no tile/waterway posts no maintenance charge and no condition change.
- **Evidence:** source-verified.

### TD-12 [Low] Controlled-drainage doc promises wet-period release that is not implemented

- **Where:** `src/farmbench/engine/water-operations.ts#controlledDrainageRetention` (`:794–807`, docstring `:726`) and its consumers (`tile-drainage.ts:8–18, 185–203`; `agronomy-field-weather.ts:305–318`).
- **Why:** retention is `min(0.6, 0.35 + min(age,30)/100)` — a monotone function of days since setting, with no rain, moisture or forecast input. The "releases in wet ones" half of the advertised behaviour is dead; the agent must switch to `free` manually.
- **Fix:** either implement a wet-condition release term from persisted soil water/forecast in `controlledDrainageRetention`, or narrow the docstring/tool description to "holds a bounded share of flow while set to controlled" so the agent is not misled.
- **Positive regression:** on a saturating field a controlled outlet releases (retention falls) when the published wet threshold is crossed.
- **Negative regression:** a free outlet always returns retention 0; bounded inputs keep retention in `[0, 0.6]`.
- **Evidence:** source-verified.

### TD-13 [Low] `get_drainage_status` is empty before install, treats an unknown field as OK, and is not marked read-only

- **Where:** `src/farmbench/tools/registry/infrastructure.ts#infrastructureToolEntries` order 60.01 (`:953–962`, no `readOnly: true`) and handler (`:985–987` filter, `:991` unreachable `tileInstalled:false` row).
- **Why:** on the opening farm (no `drainage` seam) the tool returns `fields: []`, so its `enablingTool: 'install_tile'` branch can never fire; a supplied unknown `fieldId` also returns `OK` with an empty list.
- **Fix:** emit one row per field defaulting `tileInstalled:false`, `effectiveDrainageMmPerDay:0`, `blowoutProbability:0`, `enablingTool:'install_tile'`; return `NOT_FOUND` for an unknown id; set `readOnly: true` on the definition.
- **Positive regression:** on the opening farm the read lists every field with `enablingTool: 'install_tile'`, giving the drainer a first action.
- **Negative regression:** an unknown `fieldId` returns `NOT_FOUND` with the field id in data, not a silent empty success.
- **Evidence:** source-verified.

## Not re-verified

No runtime probe, unit test, check chain, season run, lens counterfactual, or artifact regeneration was executed. All numeric probabilities and cost figures are derived from current source, not measured. Prior reports and CHANGELOG entries were used only as leads. No source, test, catalog, config, or `lat.md/` file was modified.
