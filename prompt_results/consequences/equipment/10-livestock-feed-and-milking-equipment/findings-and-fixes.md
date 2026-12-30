# Findings and fixes

Re-derived from the current tree on 2026-12-28. Evidence class
**source-verified** unless stated; no runtime probe was performed.

## Resolved since prior audit

The prior report contained three placeholder findings. Their status against
current source:

| Prior id | Prior claim | Current status | Evidence |
|---|---|---|---|
| F-01 | `scenario.ts#STRUCTURES` not exported | **Resolved (not a defect).** `STRUCTURES` is an internal opening-state constant consumed only by `buildStartingState`; it is not part of the public API and does not need export. | `src/farmbench/engine/scenario.ts` (const declaration, used in state builder) — source-verified |
| F-02 | `machinery-system.ts#rollMachineFireIgnition` not exported | **Resolved (not a defect).** It is a private Night helper called by `createMachinerySystem`; the public fire effects are `applyMachineFireDamage` (exported, `machinery.ts`) and `settleMachineFireCleanup`/`settleMachineFireCleanupsAtNight` (exported, `emergency-response.ts`). | source-verified |
| F-03 | `species-husbandry.ts#fishSpillContainmentQuote` has zero callers | **Still open.** The symbol remains declared with no caller anywhere in `src/` (only the declaration). It is a coupling-only fish-pond helper outside the three primary assets. | `rg` over `src/` shows 1 occurrence — source-verified |

## Findings

### Critical

None found. The daily feed → milking → cooling → sale chain exists, is stateful
and is ledger-balanced.

### High

#### F-01 — Mixer and tank have no live mechanical breakdown path
- **Severity:** High (gates 1, 3, 4; mandatory breakdown matrix).
- **Exact source:** `src/farmbench/tools/registry/inputs.ts#mix_tmr` (applies
  `applyMachineWear` only; no `rollBreakdown`/`breakdownHazard` call);
  `src/farmbench/engine/livestock-tick.ts` (~1547 `coolerForHerdWithTank`,
  never writes condition); `src/farmbench/engine/dairy-operations.ts#bulkTankServiceable`
  / `#bulkTankCoolerCapacityCPerTick` read condition but nothing writes it.
  `tmr_mixer` can only reach `condition < 40` through repeated wear (slow, not a
  seeded breakdown); `bulk_tank` condition is effectively immutable.
- **Why it matters:** the mandatory failure matrix requires each asset to be
  able to break down and stop milking/feeding. `milking_parlor` does
  (`registry-livestock.ts` collect → `rollBreakdown`), but mixer and tank cannot
  be forced into `outOfService` by normal neglect. An agent can avoid mixer
  breakdown with a once-per-180-day look, and a tank compressor failure is
  unmodeled.
- **Fix:** in `mix_tmr`, after `applyMachineWear`, call
  `breakdownHazard(worn, mixingHours)` + `rollBreakdown` with
  `machineryNeglectUplift` and set `outOfService`/`readyTick` on hit, mirroring
  the parlor. In `livestock-tick.ts` Night (or a machinery-system helper), add a
  seeded bulk-tank compressor reliability roll derived from
  `tank.condition`/thermostat calibration and set `outOfService`/`readyTick`;
  route `bulkTankServiceable` to fail closed (already implemented).
- **Negative regression (N4):** fixed-seed run, `buy_machine` parlor/tank/mixer,
  bind, collect until breakdown / forced condition; assert collect returns
  `MACHINE_OUT_OF_SERVICE` with `readyTick`, `mix_tmr` returns
  `NO_CAPABLE_EQUIPMENT` for a grounded mixer, and cool failure turns the tank
  warm. Assert `repair_machine` is refused/ blocked correctly and cash posts
  once.
- **Positive regression (P2):** after breakdown, `repair_machine` (or
  `manage_shop open/complete`) restores condition and clears
  `outOfService` after `readyTick`; assert `get_machinery_status` shows repaired
  condition, resale recomputed, and ledger repair charge posted exactly once.

#### F-02 — Fire path cannot target the three dairy assets
- **Severity:** High (gate 1 mandatory fire matrix; worst-case snowball).
- **Exact source:** `src/farmbench/engine/machinery-system.ts#rollMachineFireIgnition`
  skips any machine not bound to a work order with
  `order.lastProgressTick === clock.ticks`; `src/farmbench/engine/events.ts#fireTargetMachineId`
  chooses an active/reserved field work-order machine or
  `state.machinery.machines[0]`. `mix_tmr`, collect and `manage_dairy` never
  create work orders, so none of the three assets can be the fire target.
  `applyMachineFireDamage`, `settleMachineFireLoss`, `settleMachineFireCleanup`
  are implemented and reachable for work-order machines only.
- **Fix:** extend fire eligibility to these assets by stamping
  `lastWorkedTick` on `tmr_mixer` (mix), `milking_parlor` (collect) and
  `bulk_tank` (bound herds with milk), and include them in the seeded fire roll;
  or handle dairy-asset fires through the existing herd incident seam
  (`registerHerdIncident('fire')`) plus `applyMachineFireDamage`.
- **Negative regression (N9/N10):** fixed seed with `buy_machine` + bind; force
  the fire draw; assert `get_machinery_status` shows `condition` loss,
  `outOfService`, `lastFireEventId`, and a `MACHINE_FIRE` notice; a second
  identical Night does not double-apply damage or loss posting.
- **Positive regression (P2):** after fire, `repair_machine` after `readyTick`
  restores condition; `settleMachineFireCleanup` posts 4,500c once; history
  (`lastFireEventId`) remains; NAV falls by the resale write-down, not more.

#### F-03 — Wrong enabling tools on warm-tank / cooler-failure notices
- **Severity:** Medium–High (gate 6; actionable recovery).
- **Exact source:** `src/farmbench/engine/observe-alerts.ts` `NOTICE_TOOL_BY_CODE`:
  `WARM_TANK: 'manage_storage'` and
  `COOLER_FAILURE: 'repair_infrastructure_asset'`. The live alert in
  `observe-alerts.ts` (`dairy:${herd.id}:tank…`) correctly names
  `manage_dairy action:cool_tank`, but the notice-code path used by
  `buildObservation` disagrees.
- **Fix:** map `WARM_TANK` to `manage_dairy action:cool_tank` and
  `COOLER_FAILURE` to `manage_dairy action:service_cooler` (or
  `manage_dairy action:get_dairy_status`); keep `repair_infrastructure_asset`
  only for structures.
- **Negative regression:** fixed seed, warm a tank (`cooler_failure` or
  high ambient) and read `get_observation`; assert the notice's `enablingTool`
  in the returned notice is `manage_dairy` and not `manage_storage`. Assert the
  alert id resolves to a registered tool (`validateRegisteredToolReference`).
- **Positive regression:** calling the named tool (`manage_dairy
  action=cool_tank`) clears the warm condition and removes the alert on the next
  observation.

#### F-04 — Bound tank and parlor cannot be unbound, permanently blocking resale
- **Severity:** High (gate 7, gate 8; recovery and replacement).
- **Exact source:** `src/farmbench/engine/machinery.ts#herdsReferencingMachine`
  returns `tankMachineId`/`milkingParlorMachineId`; `sell_machine`
  (`tools/registry/machinery.ts`) and auction paths
  (`tools/registry/machinery-auction.ts`) return `MACHINE_IN_USE` with
  `enablingTool: 'manage_dairy'`. `manage_dairy` (`tools/registry/animal-care.ts`)
  has no unbind action; `tankMachineId` is only written by `bind_tank` and
  `milkingParlorMachineId` is written by collect. No code clears either field.
  (Only `tankMachineId` can be set once; there is no clear.)
- **Fix:** add `manage_dairy action=unbind_tank` (clear `tankMachineId`, validate
  `bulk_tank` exists) and a parlor unbind (e.g. `manage_dairy action=unbind_parlor`
  or clear `milkingParlorMachineId` when a parlor is sold); make
  `sell_machine`/auction report and use that actual enabling action. Keep
  refusal while a milking is in progress.
- **Negative regression (N7):** bind tank, collect once, then call
  `sell_machine`; assert refused `MACHINE_IN_USE` and the named enabling action
  exists and resolves; no cash/ledger change.
- **Positive regression:** call the unbind action, then `sell_machine`; assert
  the machine is removed, proceeds net of 3% + 15,000c post once, and
  `get_machinery_status` no longer lists it.

#### F-05 — `cool_tank` and `service_cooler` double-charge on retry
- **Severity:** Medium (gate 7, gate 9).
- **Exact source:** `src/farmbench/tools/registry/animal-care.ts` `manage_dairy`
  `cool_tank` (payCost 900c) and `service_cooler` (payCost 4,500c) have no
  once-key. Contrast `treat_mastitis` and `clean_spill`/`repair_fire` in the
  same handler which post with once-keys and return `PRECONDITION_FAILED`.
- **Fix:** add a per-phase once-key (e.g.
  `dairy-cool-tank:${herdId}:${year}:${day}:${phase}`) or guard on
  `tankTempC <= TARGET` / `capacity >= required`, and return an idempotent OK
  without a second debit; for `service_cooler` post once per phase.
- **Negative regression:** call `manage_dairy action=cool_tank` twice in the
  same phase; assert cash and ledger post only 900c and the second call returns
  a no-op/PRECONDITION; same for `service_cooler` at 4,500c.
- **Positive regression (P1):** on a hot day with tank >4 °C, call `cool_tank`;
  assert temp → 3 °C, one 900c posting, and `get_dairy_status` shows
  `dumpShare=0`/`holdsTarget` restored.

### Medium

#### F-06 — First `mix_tmr` mints up to 100 L of free diesel
- **Severity:** Medium (gate 9 economics).
- **Exact source:** `src/farmbench/tools/registry/inputs.ts` `mix_tmr`:
  `const tankBeforeL = selected.fuelTankL ?? TMR_DEFAULT_TANK_CAPACITY_L;` (100)
  and `fuelTankL: fuelDraw.tankAfterL` is persisted; the catalog
  `tmr_mixer.fuel_capacity_l` is `null` and `buy_machine` does not fill it.
  Only `appliedBurnL` is charged, not the 100 L virtual fill.
- **Fix:** seed `fuelTankL` from purchase (`0` unless catalog capacity), or
  require `refuel` / charge the virtual fill through the same fuel ledger; if a
  100 L tank is intended, stamp it on purchase and debit inventory.
- **Negative regression (N1/N11):** buy a new mixer, call `mix_tmr` once with
  enough feed; assert `fuelTankL` does not exceed the purchased capacity and that
  a corresponding diesel inventory/cash debit exists; assert NAV didn't mint
  100 L.
- **Positive regression (P1):** call `refuel` first, then `mix_tmr`; assert
  fuel debited from the purchased lot and `fuelTankL` matches capacity.

#### F-07 — TMR top-dress is stamped at mix time, not feed time
- **Severity:** Medium (gate 2/3; free benefit).
- **Exact source:** `src/farmbench/tools/registry/inputs.ts` `mix_tmr` sets
  `fedTMRUntilDay/Year` on the target dairy herd on mixing;
  `src/farmbench/engine/livestock-tick-helpers.ts` `productUnitsPerHead` applies
  a 1.1× yield when the stamp is live. The feed handler separately stamps
  `fedTMRUntil` when a `tmr-ration` lot is actually fed.
- **Fix:** remove the herd stamp write from `mix_tmr` (let `manage_livestock
  action=feed` stamp it); keep the lot composition for `evaluateRation`.
- **Negative regression:** mix a TMR lot without feeding it; advance a Night;
  assert `fedTMRUntil` is absent and yield multiplier is 1.0 (no 10% free lift).
- **Positive regression (P1):** mix, then `manage_livestock action=feed` with
  the lot; assert `fedTMRUntil` is set for 7 days and Night production is 1.1×.

#### F-08 — Parlor overdue service is not a collect gate
- **Severity:** Medium (gate 3/7 consistency).
- **Exact source:** `src/farmbench/tools/registry/inputs.ts` `mix_tmr` rejects
  `machineServiceOverdue` with `schedule_maintenance`; the parlor branch in
  `src/farmbench/tools/livestock/registry-livestock.ts` collect checks only
  `outOfService`, `laidUp`, `condition < GROUNDED_CONDITION`, not
  `machineServiceOverdue`. `runScheduledMaintenance` auto-services at Night if
  cash is available, which can silently clear the debt.
- **Fix:** add the same service-overdue gate to parlor collect (return
  `MACHINE_OUT_OF_SERVICE`/`NO_CAPABLE_EQUIPMENT` with `schedule_maintenance`),
  or document that the parlor is serviced automatically at Night.
- **Negative regression:** drive parlor >100 hours without service, then collect
  before Night; assert the collective gate refuses or clearly prices the
  omission (no silent full-quality milk).
- **Positive regression (P2):** `schedule_maintenance` then Night service clears
  the debt, condition restored, cost posted once; collect succeeds.

#### F-09 — `donate` outlet bypasses the milk temperature/SCC gate
- **Severity:** Medium–High (gate 8/N8).
- **Exact source:** `src/farmbench/tools/registry/community.ts#donate` calls
  `lotConsumptionBlock`, `neighbourSaleBlock` and `lotSettlementGuard`; none
  read `tankTempC`/`tankDumpShare` or milk SCC. `sell_product` uses
  `milkOutletBlock` only.
- **Fix:** in `donate` (and any future neighbour outlet), for `productId==='milk'`
  pass the dairy herd's `bulkTankObservation` into `milkOutletBlock` with
  `outlet:'donation'`, or forbid raw-milk donation and route to a costed
  disposal; also refuse a lot whose stored `scc >= MILK_SCC_THRESHOLDS.limit`.
- **Negative regression (N8):** collect a clean lot, warm the tank to 9 °C, then
  call `donate`; assert refusal (`COOLER_FAILURE`) with no donor receipt; assert
  `sell_product outlet=donation` also refuses.
- **Positive regression:** a cool, SCC-pass milk lot can be donated and is
  retired; neighbour standing changes once; no cash is paid.

#### F-10 — Two SCC thresholds diverge (collect 400 vs ladder 750)
- **Severity:** Medium (gate 3/8 clarity).
- **Exact source:** `src/farmbench/tools/livestock/registry-livestock.ts` collect
  passes `sccLimit: 400` to `milkAndBlock`; `milkOutletBlock` sale uses
  `MILK_SCC_THRESHOLDS.limit = 750`.
- **Fix:** make collect use the published ladder (or add a documented
  `collectLimit` constant if 400 is intentional).
- **Negative/positive regressions:** a lot at SCC 500 is dumped at collect
  (current) while a lot frozen at 450 is saleable (current); assert the chosen
  single authority is consistent in both tests.

#### F-11 — `manage_dairy clean_spill` does not lift product-spill lot quarantine
- **Severity:** Medium (gate 6/7 clarity).
- **Exact source:** `createDairyProductSpill` sets `quarantined` and
  `productSpill`; `manage_dairy clean_spill` only calls
  `consumeDairyIncidentTick` on `herd.incident` and never clears lot stamps.
  The quarantine is cleared only by `cleanDairyProductSpill`, driven by
  `machinery-system.ts#settleMachineSpills` when the machine spill is cleaned.
  The notice message says `clean_spill is required before any outlet can settle
  the lot`, which is only partly true.
- **Fix:** have `manage_dairy clean_spill` call `cleanDairyProductSpill` for the
  matching source when the machine spill is cleaned, or reword the notice and
  expose the actual resolution (`repair_machine`/Night spill cleanup).
- **Negative regression:** create a machine spill on a mixer, quarantine a lot,
  call `manage_dairy clean_spill` alone; assert the lot remains `LOT_BLOCKED`
  until the machine spill cleanup settles or the fix clears it.
- **Positive regression:** let `settleMachineSpills` clean once; assert the lot
  quarantine clears, one cleanup charge posts, and sale succeeds.

#### F-12 — Service auto-heals at Night when cash is sufficient
- **Severity:** Medium (gate 3/7).
- **Exact source:** `machinery-system.ts#runScheduledMaintenance` includes
  `machineServiceOverdue(machine)` machines with no explicit schedule, charges
  and restores condition at Night.
- **Fix:** either keep it but surface the charge cost/notice before it runs, or
  require `schedule_maintenance`; document the auto-service in the tool text.
- **Regressions:** omit service for 100 h; assert the Night auto-service cost is
  posted (or, if changed, that mixing refuses until scheduled).

### Low

#### F-13 — Prior F-03 fish spill containment quote unused
- **Severity:** Low (coupling only).
- **Exact source:** `src/farmbench/engine/species-husbandry.ts#fishSpillContainmentQuote`
  has no caller. It is outside the three primary assets.
- **Fix:** wire it into the fish-pond spill path or remove the unused helper.

#### F-14 — `registerHerdIncident` suppresses a new incident while any live one exists
- **Severity:** Low (bounded).
- **Exact source:** `species-husbandry.ts#registerHerdIncident` returns `state`
  unchanged if `herd.incident !== undefined`.
- **Fix:** merge severity if a second incident should compound, or leave as
  bounded and document.
- **Regressions:** live spill + new fire; assert existing behaviour documented or
  merged severity; old `history` preserved.

## Finding evidence matrix

| Id | Severity | Exact file/symbol | Caller chain | Persisted before → after | Ledger / NAV effect | Evidence |
|---|---|---|---|---|---|---|
| F-01 | High | `inputs.ts#mix_tmr`; `machinery-system.ts`; `dairy-operations.ts#bulkTankServiceable` | tool → inputs handler / Night livestock tick | mixer `condition` (wear only); tank `condition` unchanged | none for missing breakdown | source-verified |
| F-02 | High | `machinery-system.ts#rollMachineFireIgnition`; `events.ts#fireTargetMachineId`; `machinery.ts#applyMachineFireDamage` | Night machinery system → fire roll; events → fire target | `lastFireEventId`/`outOfService` never set for the three assets | none (no fire loss) | source-verified |
| F-03 | Medium–High | `observe-alerts.ts#NOTICE_TOOL_BY_CODE` (`WARM_TANK`, `COOLER_FAILURE`) | `buildObservation` notice projection | notice `enablingTool` wrong | none | source-verified |
| F-04 | High | `machinery.ts#herdsReferencingMachine`; `registry/machinery.ts#sell_machine`; `animal-care.ts#manage_dairy` | sell/auction → herd reference refusal | `tankMachineId`/`milkingParlorMachineId` stay set | no sale proceeds; asset locked | source-verified |
| F-05 | Medium | `animal-care.ts#manage_dairy` `cool_tank`/`service_cooler` | tool → `payCost` | tank temp/cooler reset; cash double debit | cash −900 / −4,500 per repeat | source-verified |
| F-06 | Medium | `inputs.ts#mix_tmr` (`TMR_DEFAULT_TANK_CAPACITY_L`) | tool → fuel draw | `fuelTankL` undefined → 100 − burn | up to 100 L diesel minted; cash unchanged | source-verified |
| F-07 | Medium | `inputs.ts#mix_tmr`; `livestock-tick-helpers.ts#productUnitsPerHead` | mix → herd stamp; Night production | `fedTMRUntilDay/Year` set before feed | 1.1× yield without feed | source-verified |
| F-08 | Medium | `registry-livestock.ts` collect; `inputs.ts#mix_tmr` | collect vs mix service gate | parlor `engineHours`, `lastServiceEngineHours` | no refusal; Night auto-service cost | source-verified |
| F-09 | Medium–High | `registry/community.ts#donate`; `community.ts#neighbourSaleBlock`; `food-safety.ts#lotConsumptionBlock` | donate → lot gate | lot retired with no tank/SCC check | no cash; avoids 2,500c disposal | source-verified |
| F-10 | Medium | `registry-livestock.ts` collect; `dairy-operations.ts#MILK_SCC_THRESHOLDS` | collect `milkAndBlock(400)` vs sale `milkOutletBlock(750)` | bucket drained at 400 vs lot saleable to 750 | loss of saleable value | source-verified |
| F-11 | Medium | `animal-care.ts#manage_dairy clean_spill`; `dairy-operations.ts#cleanDairyProductSpill` | CIP action vs Night spill settlement | `incident` severity 75%; lot `quarantined` unchanged | CIP repairs 600×pts | source-verified |
| F-12 | Medium | `machinery-system.ts#runScheduledMaintenance` | Night machinery system | overdue → condition 100, hours reset | repairs debit automatically | source-verified |
| F-13 | Low | `species-husbandry.ts#fishSpillContainmentQuote` | none | none | none | source-verified |
| F-14 | Low | `species-husbandry.ts#registerHerdIncident` | Night `seedHerdIncidentsFromEvents` | live `incident` unchanged by second trigger | none | source-verified |

## Regression matrix

| Finding | Negative scenario (must fail safely) | Positive scenario (must recover at cost) |
|---|---|---|
| F-01 | N4: force breakdown/neglect on mixer/parlor/tank | P2: paid repair clears downtime |
| F-02 | N10/N9: fire draw on a used dairy asset | P2: repair after readyTick, cleanup once |
| F-03 | warm tank observation names wrong tool | correct tool clears alert |
| F-04 | sell bound tank/parlor → refused with real enabling action | unbind → sell proceeds once |
| F-05 | double `cool_tank`/`service_cooler` → one charge | one charge restores tank |
| F-06 | first mix cannot mint free fuel | refuel→mix debits saleable stock |
| F-07 | mix without feed gives no top-dress | feed gives 10% for 7 days |
| F-08 | overdue parlor service gate | schedule service clears once |
| F-09 | warm milk cannot be donated | cool milk donation is lawful |
| F-10 | single SCC authority across collect/sale | consistent threshold behaviour |
| F-11 | clean_spill alone cannot lift lot quarantine (documented) | Night spill cleanup clears once |
| F-12 | omitted service costs or refuses | explicit schedule succeeds |
| F-13 | n/a | n/a |
| F-14 | live incident not overwritten | cleaned history preserved |
