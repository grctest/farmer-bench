# Findings and fixes — planters and seeding

## Critical

None. No state corruption, money mint, harness crash or core-loop blocker was found in
the traced planter/seeding paths. Rejections precede mutation; seed consumption,
completions, shop jobs and settlements post once; repair nets cost against gain.

## High

### F-P1 — Seed/fertilizer contamination has no persisted identity or outlet gate

- Finding: planting settlement consumes seed error, emergence, seedbed, frost,
  crusting and void terms, but no contamination flag: `SeedLotState` carries
  `lotKey`/`germinationPct`/`vigor`/`purity`/`harvestYear` with no contamination or
  withdrawal field, and no buyer/refusal/disposal caller consumes one. Contaminated or
  expired seed completes planting with no stand loss, no lot identity and no refusal at
  any outlet — contaminated output would sell as clean.
- Exact file/symbol: `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion`
  (no contamination input); `src/farmbench/engine/state/foundation-seams.ts`
  (`SeedLotState`: no contamination field).
- Fix: add a persisted seed/contamination identity consumed by planting settlement
  (stand loss), lot grading, and every outlet gate (sale, processing, donation, feed
  diversion, collateral, insurance) plus a lawful disposal path.
- Positive regression: plant contaminated seed, verify persisted flag, stand loss,
  downgraded/refused lots and a paid disposal posting — all once, with alerts first.
- Negative regression: plant certified seed, verify no flag, no alert, full grade,
  no extra posting.

### F-P2 — No fire or spill path for machines, seed or fertilizer

- Finding: no fire caller writes planter/tractor/seed/fertilizer/structure/worker
  state, and no seed/fertilizer/hydraulic spill creation, containment, cleanup-cost or
  soil/water spread caller exists. Fuel burn is (correctly) not treated as a spill,
  leaving both classes absent.
- Exact file/symbol: absent fire/spill seam across `src/farmbench/engine/machinery.ts`,
  `machinery-system.ts`, `crop-completion.ts` and the registry tools.
- Fix: add fire/spill creation + containment + paid cleanup with persisted effects, or
  document both as out of scope.
- Positive regression: trigger a planter/seed fire or spill, verify persisted damage,
  cleanup cost posts once, spread reaches documented seams, outlets discount/refuse.
- Negative regression: normal planting/refueling, verify no fire/spill state, no cost,
  no alert.

## Medium

### F-P3 — Cleaning meters/discs/cups/boxes has no live cost path

- Finding: residue on metering units, discs, openers, cups and seed/fertilizer boxes
  has no persisted fouling state and no cleaning/rinsate action with cost; skipping
  cleaning is free and its emergence/wear consequence cannot be priced.
- Exact file/symbol: absent cleaning seam in `src/farmbench/engine/machinery.ts` and
  `src/farmbench/tools/registry/machinery-logistics.ts#calibrateToolEntry`
  (planter calibration exists; cleaning does not).
- Fix: add a persisted fouling state with a paid cleaning action (including
  rinsate/cleanup cost) consumed by emergence/wear settlement, or document as out of
  scope.
- Positive regression: plant dirty then clean, verify fouling clears for a charged
  cost with bounded emergence effect.
- Negative regression: clean-then-plant, verify no fouling flag and no extra cost.

## Low

### F-P4 — Potato-planter downtime economics are implicit

- Finding: the potato planter (T2, 150 hp, 3 m, 3 ac/h, 28-day lead, crop-scope
  `potato`) shares all generic wear/breakdown/repair seams, but its specialist
  downtime (missed potato window, no substitute unit in the starting fleet) is only
  visible implicitly through generic paused-order mechanics.
- Exact file/symbol: `catalog/data/equipment.json` (`potato_planter_4row`);
  `src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision`.
- Fix: surface specialist-planter downtime cost in the repair/quote observation (no
  behavior change), so the agent sees the missed-window exposure before deferring repair.
- Positive regression: break the potato planter in-window, verify the quote names the
  window exposure.
- Negative regression: break it out of season, verify no window exposure is claimed.

## Verified as current (not findings)

- `planter_8row` (75 hp, 6.1 m, 5 ac/h), `planter_16row` (150 hp, 12.2 m, 9 ac/h),
  `potato_planter_4row` (150 hp, 3 m, 3 ac/h, scope `potato`) bindings and T2
  acquisition/qualification.
- Lapsed `planter` debit: 12% seed error, squared emergence penalty, 8% fuel uplift,
  bounded stack; never-calibrated = overdue from day one.
- Settlement consumes seed error, emergence, `plantingSeedbedFactor` +
  `downForceEstablishmentFactor`, `calibratedPlantingYieldFactor`, soil-temp gate,
  frost stand-fail, crusting loss, void 0.7x, `replantTriggered`, `compactionUplift`.
- Underpowered/wrong-plate refusal (`IMPLEMENT_INCOMPATIBLE`); option/weight effects via
  factory options and `machineWeightFuelUpliftPct`.
- Breakdown pauses planter + tractor with rebinding gates; repair quoted, parts-delayed,
  downtime-charged, bounded, NAV-netted; resale/auction from live condition.
- Wear, ordinals, seed debt, compaction, failed stands and history persist across
  rollover and ownership change; settlement posts once and survives replay.
