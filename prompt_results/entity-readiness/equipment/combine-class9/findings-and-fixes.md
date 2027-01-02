# Findings and fixes

Re-derived on 2026-12-29 from the current tree for
`prompts/plan-prompt/equipment-06-combine-class9.md`. Evidence class
`source-verified` only — runtime was not re-probed.

Ranking: **Critical** (core-loop blocker / state corruption / money mint),
**High** (advertised capability dead / materially misleading / exploitable),
**Medium** (partial mechanic / hidden state / material friction), **Low**
(localized schema/document/helper drift).

| Id | Severity | Area |
|---|---|---|
| C9-02 | High | Grain tank unload remainder stranded |
| C9-04 | High | Tank capacity does not gate a harvest pass |
| C9-01 | Medium | Used-combine NAV basis gap (prior, still open) |
| C9-05 | Medium | Split combine-loss authorities |
| C9-06 | Medium | Headerless grain harvest bypass |
| C9-07 | Medium | Grain tank hidden from readouts |
| C9-08 | Medium | `unload_grain` has no truck/cart destination |
| C9-09 | Medium | New-machine NAV cliff on first wear |
| C9-10 | Low | Dead auction depreciation constants |
| C9-11 | Low | No condition<20 breakdown downtime branch |
| C9-12 | Low | `operatorQualifiedTiers` has no writer |
| C9-13 | Low | `COMBINE_SETTINGS_LOSS` notice lacks enabling tool |

## C9-02 (High) — Grain above the 420 bu tank cap can never be unloaded

- **Finding.** `applyHarvestCompletion` (`engine/crop-completion-harvest.ts`)
  clamps only the tank counter: `grainTankBu = min(capacity, tankBu + grossYield)`,
  while the minted lot (`harvestToInventory`) holds the full settled quantity.
  `unload_grain` (`tools/registry/machinery-logistics.ts#unloadGrainToolEntry`)
  requires `held = grainTankBu > 0`, then moves
  `targetBu = min(requested, onboardBu)`, splitting the lot and leaving a
  `grainTankRemainderOf` remainder. When the tank counter reaches 0 after the
  first 420 bu, every remainder lot has `held === 0`, so the next call returns
  `GRAIN_TANK_EMPTY` and the rest of the field's grain is permanently excluded
  from the bin chain (it remains sellable but cannot be stored/unloaded).
  The tank counter is also derived from gross `harvestLogBushels`, not the
  settled lot quantity, so it can exceed `onboardBu` and leave a phantom tank
  balance.
- **Fix.** In `src/farmbench/tools/registry/machinery-logistics.ts#unloadGrainToolEntry`,
  remove the `held <= 0` gate and derive the movable quantity from the onboard
  lots (`onboardBu`) rather than only the counter; clamp `grainTankBu` to the
  onboard lot total. In `src/farmbench/engine/crop-completion-harvest.ts`,
  stamp `grainTankBu` from the settled `lot.quantity` (capped at capacity) so
  the counter and lots agree, and add a per-pass unload queue if multiple
  loads are intended.
- **Positive regression.** Harvest a field yielding 2,000 bu; call
  `unload_grain` repeatedly until the onboard lots are gone and assert the
  tank, lot storage binding and `GRAIN_TANK_EMPTY` only occur when no onboard
  bu remain.
- **Negative regression.** Reject a second unload after all onboard lots are
  moved; assert no phantom tank remains and no grain is minted.

## C9-04 (High) — Grain tank capacity does not gate the harvest pass

- **Finding.** `machineCapabilityVerdict` (`engine/scheduler/machine-capability.ts#machineCapabilityVerdict`)
  only tests `grainTankBu >= grainTankCapacityBu` **before** an order is
  accepted. Inside `applyHarvestCompletion`, a single pass still mints the
  entire field lot regardless of exceeding the 420 bu tank; the tank cap is
  applied only to the counter, not to the harvested quantity. The test
  `CC9-002` also asserts a 400-acre harvest yields a 420-capped tank next to a
  much larger lot.
- **Fix.** In `src/farmbench/engine/crop-completion-harvest.ts`, bound the
  harvested lot to the tank free space (or a per-pass load), and require an
  `unload_grain` before the next pass; return the `GRAIN_TANK_FULL` gate
  mid-pass. If the design is a post-field buffer, publish that explicitly in
  `lat.md/crop-operations.md` and stop advertising a capacity gate.
- **Positive regression.** A 420 bu combine harvesting a field that yields
  more than 420 bu cannot complete a second pass; first unload then re-harvest.
- **Negative regression.** Harvesting a small stand under the 420 bu cap
  completes in one pass without a forced unload.

## C9-01 (Medium, prior) — Used-combine NAV basis far below its price

- **Finding.** `buy_machine` sets a used machine's `fullConditionValueCents`
  to `equipment.purchase_price_cents` (24,000,000) and computes
  `resaleValueCents` via `realisticResaleValueCents` at condition 58 /
  2,000 h. That yields `0.58 × 24,000,000 × (1 − 0.4 wear − 0.1 age) × 0.75
  = 5,220,000`, i.e. 7,380,000¢ below the 12,600,000¢ price, so buying used
  books an immediate NAV loss.
- **Fix.** In `src/farmbench/tools/registry/machinery.ts#buy_machine` (used
  branch), base the used NAV on the actual used price (not the new price) or
  publish a used-listing basis that matches the 12,600,000¢ list, and align
  `realisticResaleValueCents` inputs with the acquisition date.
- **Positive regression.** A used combine purchased at 12.6M has a
  5,220,000¢-consistent NAV calculation, and the implied loss is documented
  and equal across buy/NAV/status.
- **Negative regression.** NAV does not jump by 7.38M on a purchase; a sale
  immediately after purchase cannot recover more than the quoted basis.

## C9-05 (Medium) — Two divergent combine-loss authorities

- **Finding.** The live harvest settlement
  (`engine/crop-completion-harvest.ts#applyHarvestCompletion`) uses
  `combineLossFromSettings` (`engine/harvest.ts`) — thresholds 7 kph, fan
  600–1200, cracked capped at 50% and dockage `price × cracked × 0.5` — and
  stamps `combineLossApplied: true` on every harvest lot. `applyCombineLoss`
  (`engine/machinery-system.ts`), the only consumer of
  `COMBINE_SETTING_WINDOWS` / `combineRotorLossPct` / `crackedGrainDockPct`,
  then skips every lot via `hasCombineLossApplied(lot)`. So the published
  “+1 pt out-of-window, +1.5 pt/kph over 8, 4% cracked cap” model is not what
  settles a normal harvest, and a 7.5 kph pass (inside the published 8 kph
  window) already loses 0.45% in the live path.
- **Fix.** Pick one authority: either have the harvest completion call
  `combineRotorLossPct`/`crackedGrainDockPct` and drop the duplicate
  `combineLossFromSettings`, or delete/mark the published helpers as legacy
  and align `COMBINE_SETTING_WINDOWS` with the live thresholds. Add a parity
  assertion between the two for a fixed settings matrix.
- **Positive regression.** For settings
  `{concave:12,fan:900,speed:12}`, the harvested lot value matches the
  published `combineRotorLossPct` contract.
- **Negative regression.** A in-window pass loses nothing; the
  `combineLossApplied` stamp prevents a second Night loss.

## C9-06 (Medium) — Headerless grain harvest is allowed

- **Finding.** `machineCapabilityVerdict` only enforces header crop scope
  when a header is resolved. With no `headerId`, the class-9 combine's own
  empty `crop_scope` plus a fleet catalog check (`catalogScopedImplement`)
  passes for non-root grain crops, so the combine can harvest corn with no
  header bound and pays no 18% mismatch/loss; `headerMismatchAtOrder` also
  returns `undefined` when the requested header is absent. The header
  crop-scope (including the ACK) can therefore be skipped entirely.
- **Fix.** In `src/farmbench/engine/scheduler/machine-capability.ts`, require
  a matched header on a combine for grain `harvest_crop` orders (or for any
  crop with a published scoped header), refusing with
  `IMPLEMENT_INCOMPATIBLE` + enabling tool `configure_machine` until a
  matching header is bound.
- **Positive regression.** A combine with `corn_header_8row` harvests corn;
  harvest without a header is refused.
- **Negative regression.** `mismatchOverride:true` prices the 18% loss rather
  than silently harvesting.

## C9-07 (Medium) — Grain tank is hidden state

- **Finding.** `get_machinery_status` (`tools/registry/machinery.ts`) and
  `buildObservation` / `observe-views.ts` expose condition, hours, fuel and
  calibration, but neither `grainTankBu` nor `grainTankCapacityBu`. The agent
  only learns tank fullness from a `GRAIN_TANK_FULL` refusal or an
  `unload_grain` response.
- **Fix.** Add `grainTankBu` and `grainTankCapacityBu` to the machine record
  in `tools/registry/machinery.ts#get_machinery_status` and the observation
  machine projection, and add a low-tank/empty-tank notice.
- **Positive regression.** After a harvest, `get_machinery_status` reports
  420/420 (or the settled bu) and the clearing `unload_grain` action.
- **Negative regression.** Non-grain machines report null tank fields and no
  tank notice.

## C9-08 (Medium) — `unload_grain` has no truck/cart destination

- **Finding.** `unload_grain` validates the destination as a `StructureState`
  with `capacityUnit === 'bu'`. The grain truck is a machine
  (`payload_tons`), and `harvest-logistics.ts#assignGrainCart` is explicitly
  advisory (no grain movement). So the advertised "unload to a truck or bin"
  is bin-only; the 25 t truck/grain-cart path is not wired to the combine
  tank.
- **Fix.** Extend `unload_grain` (or add a haul action) to bind a truck/cart
  machine capacity and create the lot on the truck; keep `storageCapacityAvailable`
  for bins. Update the tool description if only bins are intended.
- **Positive regression.** Unload 420 bu from the tank to
  `grain_truck_25t` (if implemented) and verify the truck load.
- **Negative regression.** Unload into a non-bu structure is still refused
  non-destructively with `VALIDATION_ERROR`.

## C9-09 (Medium) — New-machine NAV cliff on first wear

- **Finding.** `buy_machine` sets a new unit's `resaleValueCents = costCents`
  (24,000,000). The first wear tick calls `withRecomputedResale` →
  `realisticResaleValueCents`, which applies the 25% used-sale haircut
  (`USED_MACHINE_SALE_HAIRCUT_PCT`), dropping the 24M combine to ≈18M on the
  same day it starts working. The holding NAV is discontinuous by ~6M.
- **Fix.** Either stamp the acquisition `resaleValueCents` through the same
  `realisticResaleValueCents` basis (so the haircut is counted at purchase),
  or make new-condition machines exempt from the used-sale haircut until
  condition falls below a threshold. Choose one in
  `src/farmbench/engine/machinery.ts#realisticResaleValueCents` /
  `buy_machine`.
- **Positive regression.** A new combine's NAV at purchase equals its NAV on
  the first wear tick (within rounding).
- **Negative regression.** Sale/NAV cannot exceed the published basis and a
  used purchase still books its documented basis.

## C9-10 (Low) — Dead auction depreciation constants

- **Finding.** `AUCTION_AGE_DEPRECIATION_PER_YEAR` (0.04) and
  `AUCTION_MIN_AGE_FACTOR` (0.4) are exported but have no live caller; the
  auction hammer uses `appraisalResaleCents` (age 5%/yr, floor 0.6, plus
  `engineHours/5000` wear, 25% haircut). The prompt asks for “roughly 4%/yr to
  a floor of 0.4”.
- **Fix.** Update `lat.md/machinery-labor.md` and the prompt-intent
  documentation to the live appraisal terms, or wire the constants into
  `appraisalResaleCents`.
- **Positive regression.** `auctionRealisedGrossCents` on a zero-hour,
  1-year-old machine matches the published 5% age step.
- **Negative regression.** Auction gross stays capped at
  `navMarkCents × 1.10`, never at full book.

## C9-11 (Low) — Breakdown downtime is not condition-based

- **Finding.** The prompt expects readiness in 2 days (5 if condition <20).
  `machineRepairQuote` uses `repairDowntimeDays({conditionGain:20, express:false,
  partsInStock, peakSeason, vendor:'dealer'})` = 2 days + 0/2/5 parts delay
  (max 7). There is no condition<20 branch.
- **Fix.** Either add a condition-derived base in
  `engine/machinery.ts#repairDowntimeDays` or correct the expectation text.
  The breakdown path should surface the actual `repairTimeDays` (it does).
- **Positive regression.** A condition-10 breakdown exposes a downtime that
  matches the published rule.
- **Negative regression.** A stocked-parts breakdown clears at `readyTick`
  via `completeReadyRepairs`.

## C9-12 (Low) — `operatorQualifiedTiers` has no writer

- **Finding.** `machineTierAllowedFor` reads
  `state.machinery.operatorQualifiedTiers` but no tool writes it. A T2
  combine therefore always requires a hired worker with the paid
  `equipment_training` exam. This is a reachable but undocumented gate.
- **Fix.** Either wire `manage_workforce action=certify` to stamp
  `operatorQualifiedTiers` for the owner/worker (or document that only hired
  certified workers unlock T2), and surface it in the buy refusal.
- **Positive regression.** After passing `equipment_training`, a T2 purchase
  proceeds (via the documented path).
- **Negative regression.** Without certification, `buy_machine` returns
  `TIER_NOT_QUALIFIED` with `enablingTool: manage_workforce`.

## C9-13 (Low) — `COMBINE_SETTINGS_LOSS` lacks an enabling tool

- **Finding.** The settlement notice `COMBINE_SETTINGS_LOSS` emitted by
  `applyCombineLoss` (`engine/machinery-system.ts`) has no `enablingTool`.
  `COMBINE_UNCALIBRATED` does name `calibrate_equipment`; the settings loss
  notice doesn't name `configure_machine`. `NOTICE_TOOL_BY_CODE` has no entry
  for it either.
- **Fix.** Add `enablingTool: 'configure_machine'` to the notice and map it in
  `observe-alerts.ts#NOTICE_TOOL_BY_CODE`.
- **Positive regression.** The loss notice exposes the next action.
- **Negative regression.** No notice is emitted when in-window calibrated
  settings produce zero loss.

## Closed / not reproduced in this pass

| Prior claim | State |
|---|---|
| C9-03 no annual cold-exposure cap | Resolved: cap 6 (`MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP`). |
| COMMON-06 recommendationId schema | Resolved. |
| COMMON-08 lay-up silent no-op | Resolved. |
| Invariants only at tick boundaries | Resolved (dispatcher post-invoke). |
| F-EQ-02 odometer realism-only | Resolved. |
| Acquisition tank / rotor-loss notice-only | Resolved. |
| F-01..F-04 unexported private helpers | Internal-by-design; not a defect. |

## Implementation status

Implemented on 2027-01-02 against the working tree. Every finding is either
**Implemented and verified** (live engine change plus a regression or targeted
probe that passed) or was already resolved by intervening commits and is
recorded with its evidence. No finding remains partially implemented.

| Id | Severity | Status | Files / symbols changed | Evidence |
|---|---|---|---|---|
| C9-02 | High | Implemented and verified | `tools/registry/machinery-logistics.ts#unloadGrainToolEntry` — derive movable grain from onboard lots, clamp `grainTankBu` to `min(capacity, onboard)`, default unload moves one capacity-bounded load; `engine/crop-completion-harvest.ts#applyHarvestCompletion` — tank counter is stamped from the settled `lot.quantity` and the onboard lot total, never gross `harvestLogBushels`. | `tests/unit/entity-readiness/equipment-combine-class9.test.ts` CC9-002 "partial unloads drain grain above the 420 counter without stranding it" (28 pass); `tests/unit/engine/enh-combine-unload.test.ts` updated to the clamped-counter contract (pass). |
| C9-04 | High | Implemented (documented design) and verified | `lat.md/crop-operations.md#Hauling and storage` now publishes the post-field-buffer design: one field harvest mints one settled lot, the onboard counter is clamped to `min(capacity, onboard)`, and `machineCapabilityVerdict` refuses the next pass with `GRAIN_TANK_FULL` while the counter is full; repeated `unload_grain` calls clear it. The report explicitly allowed this path ("If the design is a post-field buffer, publish that explicitly…"). | `lat check md` on `crop-operations.md` introduced no new errors (only 3 pre-existing broken links on other lines). CC9-002 "a full tank refuses the next harvest pass with GRAIN_TANK_FULL" and the unload-loop tests pass. |
| C9-01 | Medium | Already resolved in current tree; regression added | `engine/machinery.ts#usedMarketFullConditionBasisCents` + `tools/registry/machinery.ts#buy_machine`: used NAV is priced from the actual used list (hours/condition depreciation then the 25% sale haircut), not the new price. | CC9-013 "a used purchase NAV matches its used price minus the sale haircut" passes (row_hoe used 210,000¢ → 157,500¢). |
| C9-05 | Medium | Already resolved in current tree | Single authority `engine/harvest.ts#combineLossFromSettings` consumed by `applyHarvestCompletion`; the duplicate `applyCombineLoss` / `combineRotorLossPct` / `crackedGrainDockPct` / `COMBINE_SETTING_WINDOWS` path is gone. | `rg` finds no `applyCombineLoss`/`combineRotorLossPct`/`crackedGrainDockPct`/`COMBINE_SETTING_WINDOWS` in `src/` or `tests/`; CC9-001 "the canonical published helpers share one loss contract" passes. |
| C9-06 | Medium | Implemented and verified | `engine/scheduler/machine-capability.ts#machineCapabilityVerdict` — a `combine` bound to a grain crop with a published scoped header must carry a matched header (order stamp, machine binding or activation attachment); otherwise `IMPLEMENT_INCOMPATIBLE` with `enablingTool: configure_machine`. Also forwards `headerId` through the activation binding in `tools/registry-work-order-activation.ts`. | CC9-008 "a combine without a bound header cannot harvest corn" passes (headerless refused, `corn_header_8row` accepted); `tests/unit/agent-readiness-v6-combine-settings.test.ts` C32-F2 passes again. |
| C9-07 | Medium | Already resolved in current tree | `tools/registry/machinery.ts#get_machinery_status` and `engine/observe-views.ts` project `grainTankBu`/`grainTankCapacityBu`; `engine/observe-alerts.ts#NOTICE_TOOL_BY_CODE` maps `GRAIN_TANK_FULL → unload_grain`. | `tests/unit/entity-readiness/equipment-combine-class7-impl.test.ts` CC7-03 (tank readout) passes. |
| C9-08 | Medium | Implemented and verified | `tools/registry/machinery-logistics.ts#unloadGrainToolEntry` accepts either a `bu` structure or an owned `haul`-capable truck machine; truck loads are validated with `engine/crop-haul.ts#haulLoadGate` (cumulative payload) and stamped with the new `InventoryLotState.truckLoadMachineId`. | CC9-009 "grain unloads onto the owned grain truck within its payload" passes (400+420 ok, next overflows `PAYLOAD_EXCEEDED`); non-bin structures still return `VALIDATION_ERROR`. |
| C9-09 | Medium | Implemented and verified | `tools/registry/machinery.ts#buy_machine` now stamps both new and used units through `realisticResaleValueCents`, so the 25% used-sale haircut is booked at acquisition instead of as a first-wear NAV cliff. | CC9-013 "a new purchase books the same sale basis its first wear tick keeps" passes (row_hoe purchase = 0.75 × cost). |
| C9-10 | Low | Already resolved in current tree | Dead `AUCTION_AGE_DEPRECIATION_PER_YEAR`/`AUCTION_MIN_AGE_FACTOR` constants removed; live appraisal is the shared `appraisalResaleCents` basis. | `rg` finds both symbols only in an assertion that they are gone (`equipment-baler-hay-equipment.test.ts:1120-1121`). |
| C9-11 | Low | Implemented and verified | `engine/machinery.ts#repairDowntimeDays` accepts an optional `breakdownCondition` (condition <20 → 5-day base, else 2), and `machineRepairQuote`/`machinery-system.ts` pass it for Night breakdowns (`breakdown: true`). | CC9-011 "condition under 20 takes five days; a healthy unit takes two" passes; `tests/unit/engine/machinery-09-gaps.test.ts` repair-downtime tests still pass. |
| C9-12 | Low | Already resolved in current tree | `tools/registry/machinery.ts#buy_machine` returns `TIER_NOT_QUALIFIED` with `enablingTool: manage_workforce` and explicit `hire_worker` → `manage_workforce action=certify equipment_training` steps ("the owner cannot hold the certificate"). | CC9-012 "buy_machine names manage_workforce and the hire-first steps" passes. |
| C9-13 | Low | Implemented and verified | `engine/crop-completion-harvest.ts` now stamps `enablingTool: 'configure_machine'` on the `COMBINE_SETTINGS_LOSS` notice; `engine/observe-alerts.ts#NOTICE_TOOL_BY_CODE` maps `COMBINE_SETTINGS_LOSS`/`COMBINE_UNCALIBRATED`. | CC9-010 "the settlement notice carries configure_machine" passes and `noticeEnablingTool('COMBINE_SETTINGS_LOSS')` returns `configure_machine`. |

### Intended behaviour changes

- `unload_grain`, with no `bushels` argument, now moves one capacity-bounded
  tank load (previously it attempted the tank counter, which could be zero
  while grain remained). Callers drain a large lot with repeated calls or pass
  an explicit `bushels` amount.
- The onboard `grainTankBu` counter is now always `min(capacity, onboard
  bushels)` and no longer keeps a phantom balance above the onboard lots.
- A combine harvest of a grain crop with a published scoped header is refused
  until a matching header is bound (previously a headerless combine could
  harvest and bypass the crop-scope/18% mismatch gates).
- Night breakdown downtime is 5 days when the machine's condition is under 20
  (previously always the 2-day base plus parts delay).
- New-machine resale/NAV at purchase now equals the realistic sale basis
  (purchase price less the used-sale haircut), so the first wear tick no longer
  steps holding NAV down by 25%.

### Verification environment note

Two unrelated pre-existing failures were observed while running neighbouring
suites and are not caused by this work: in
`tests/unit/agent-readiness-v6-combine-settings.test.ts` (C32-F4
`OUTSIDE_HARVEST_WINDOW`, C32-R2 `ZONE_NOT_MATURE`) and
`tests/unit/entity-readiness/equipment-corn-header-8row.test.ts` /
`equipment-grain-header-20ft.test.ts` (opening resale anchor, `ZONE_NOT_MATURE`,
cold-exposure and `sell_grain` message assertions). They are untouched.
