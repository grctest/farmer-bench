# Stage 3 — Burn

**Verdict: WORKS-WITH-GAPS.**
**Evidence: source-verified; runtime-probed: none** (fixed-seed dispatcher probe skipped).

## Design contract (committed-artifact)

`lat.md/machinery-labor.md#Fuel and logistics` says burn is computed per operation
and the tank has an unreachable 5 L floor. `lat.md/scheduler.md#Scheduling loop`
says `createSchedulerSystem` posts fuel/wear costs from the work-order burn.
`lat.md/machinery-labor.md#Machinery wear` notes fouling helpers remain advisory.

## What works — live caller chains

- `engine/machinery.ts#machineFuelBurnL` (:1552–1583) validates hours/rates and
  applies calibration + terrain + quality uplifts. **Live callers**:
  - `engine/machinery-system.ts` per-tick machinery pass at :402–408, reached
    through `workOrderFuelBurnL` (`machinery-system.ts#workOrderFuelBurnL`,
    :873–923) and `roadHaulBurnL`; this is the physical draw path.
  - `tools/registry/inputs.ts#inputsToolEntries` TMR-mix path at :960–965, which
    draws the mixer tank and refuses `FUEL_RESERVE_LOW` before work (:979–992).
  - Published re-export `src/farmbench/public/engine.ts:745`.
- **Real tank mutation, not a display number.** The machinery pass resolves the
  draw via `engine/machinery.ts#fuelBurnAgainstReserve` (:1493–1513) at
  `machinery-system.ts:413–416` and writes `tankAfterL` back to the machine at
  :506 (breakdown branch), :515 (dry branch) and :526 (normal branch). A dry draw
  marks the machine `dry` and pauses its active order at :588–600 without
  accruing wear or engine hours on that pass (:410–412 comment, :511–517).
- `machineWeightFuelUpliftPct` (`machinery.ts#machineWeightFuelUpliftPct`,
  :1320–1337) is folded into the live draw through
  `machinery-system.ts#regimeFuelUplift` (:1002–1018), so configured weight changes
  burn, not just soil.

## What is broken or missing for the agent

- **M1 — charge uses requested litres, physical draw uses applied litres.**
  `engine/scheduler/index.ts#postWorkOrderCosts` (:2127–2204) is called at :2570
  with `burnLitres` recomputed from `workOrderFuelBurnL` at :2556–2567; the
  machinery pass instead caps the draw at
  `fuelBurnAgainstReserve(...).appliedBurnL` (`machinery-system.ts:413–416`,
  :506–526). Near the reserve the tank only gives up `usableL` while the ledger
  charges the full requested burn. The TMR path shows the correct pattern
  (`inputs.ts#fuelConsumptionPosting` receives `fuelDraw.appliedBurnL` at :1005–1008).
- **M4 — contamination/quality uplift has no producer or stamper in current
  play.** `lat.md/machinery-labor.md#Fuel and logistics` claims "All exits pass
  the lot gate" and contamination raises burn via `stampMachineFuelQuality` /
  `fuelQualityUpliftPct`. Source:
  - `engine/machinery.ts#stampMachineFuelQuality` (:2238–2252) has **no caller** in
    `src/farmbench` (grep: definition only); `fuelQualityUpliftPct` (:2221–2224)
    is read in `machinery-system.ts:440` and `:1010`, but nothing writes
    `fuelContaminationPct` on a machine.
  - `engine/fuel-pricing.ts#fuelLotExitGate` / `#fuelLotOutletGate`
    (:101–121, :163–186) have live callers only in `registry/insurance.ts:102`,
    `registry/market-channels.ts:685`, `engine/lender.ts:216` — not in `refuel`.
    `machinery-logistics.ts#consumeDiesel` (:1430–1480) checks only a null grade
    (:1029–1044), so a `fuelQualityStamp:'contaminated'` lot is burnable.
  - No code writes a contaminated stamp to a diesel lot: the only stamp writer is
    `engine/scenario.ts#OPENING_DIESEL_LOT` (:70–80, clean/0) and delivery lots are
    stamped `summer` (`machinery-system.ts:1184–1188`). So the uplift is always 0.
- **No persisted reconciliation** between `fuelTankL` before/after and litres
  expensed; the draw and the posting are separate callers with separate inputs
  (stage 6/H1).

## Fix (summary; full fix in findings-and-fixes.md)

Persist `appliedBurnL`/`dry` from the machinery draw on the progressed order and
pass it into `postWorkOrderCosts`. Call `fuelLotOutletGate(lot, 'burn')` in
`#consumeDiesel` and stamp the refuelled machine via `stampMachineFuelQuality`
so the quality uplift is reachable.
