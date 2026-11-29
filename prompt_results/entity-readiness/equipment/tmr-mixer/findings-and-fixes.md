# Findings and fixes — TMR mixer wagon (`tmr_mixer`)

Re-audited against current `src/farmbench/**` (2026-11-28). Active findings are **source-verified**. Fixes are proposals only; no source, test, catalog, config, prompt or `lat.md/` file was modified. **runtime-probed: none.** Severity: Critical = core-loop blocker/state corruption/money mint; High = advertised capability dead/misleading/exploitable/major compliance gap; Medium = partial mechanic/hidden state/friction; Low = localized drift.

| ID | Severity | Finding | Evidence class |
|---|---|---|---|
| tmr-tank | Medium | TMR mixing invents a default 100 L tank instead of reading the catalog | source-verified |
| auction-fee | Low | 7,500¢ fee charged on failed settlement, not relisting | source-verified |

Counts: Critical 0 · High 0 · Medium 1 · Low 1 (2 active).

## tmr-tank — Medium

**Evidence (source-verified).** Catalog `tmr_mixer` has `fuel_l_per_hour:5` and `fuel_capacity_l:null` (`catalog/data/equipment.json`), so `catalogFuelStamp` stamps no tank (`machinery.ts:149`). `tools/registry/inputs.ts:109` defines `TMR_DEFAULT_TANK_CAPACITY_L = 100`; `mix_tmr` uses it as `tankBeforeL` (`:965`) and stamps `fuelTankL: fuelDraw.tankAfterL` (`:1051`) while leaving `fuelCapacityL` undefined (`:1052-1054`). The tractor-drawn mixer silently owns an on-board tank the catalog does not publish. Source-derived; runtime not probed.
**Fix (exact symbols).** `tools/registry/inputs.ts#mixTmr` (`:965`, `:1051-1055`): publish a real catalog tank for self-propelled mixers and stamp at acquisition, or route mixer burn through the bound tractor power unit and remove the `TMR_DEFAULT_TANK_CAPACITY_L` fallback.
**Positive regression:** a mixer with no catalog tank is refused `POWER_UNIT_REQUIRED` until a powered unit is bound and no phantom `fuelCapacityL` appears. **Negative:** a tractor-drawn mixer consumes tractor fuel through the bound power unit and never creates an on-board tank.

## auction-fee — Low

**Evidence (source-verified).** Prompts say relist charges 7,500¢; `machinery-auction.ts:221-270` posts `AUCTION_RELIST_COST_CENTS` in `settle_machine_auction`'s `reserve_not_met` branch; relist posts nothing and returns `relistFeeCents:0`. Economics unchanged.
**Fix:** prefer correcting prompt wording; otherwise move the posting into relist with a `feeAlreadyPaid` guard.
**Positive regression:** failed auction debits 7,500¢ once; relist 0. **Negative:** successful auction posts no fee.

## Resolved since prior audit

- **No-calibration-seam claim RESOLVED:** `calibration.ts#CALIBRATION_KINDS:45` includes `tmr_mixer` (180 d at `:91`), `tmrCalibrationDebitPct:352` (0.1), consumed by `inputs.ts:1031-1045`. The ration-setting error is persisted, priced and clears on calibration — not a caller label.
- **config-obs RESOLVED:** `machinery.ts:758-759` publishes `configure`/`installedOptions`.
- **odom-drift RESOLVED:** `lat.md/machinery-labor.md` matches `machinery-system.ts:525,1501`.

No dispatcher, engine run, `bun test`, full check chain or live model provider was executed. Labels: **source-verified**, **committed-artifact**, **historical**, **runtime-probed: none.**
