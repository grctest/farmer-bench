# Findings and fixes — Irrigation pivot (`irrigation_pivot`)

Re-audited against current `src/farmbench/**` (2026-11-28). Active findings are **source-verified**. Fixes are proposals only; no source, test, catalog, config, prompt or `lat.md/` file was modified. **runtime-probed: none.** Severity: Critical = core-loop blocker/state corruption/money mint; High = advertised capability dead/misleading/exploitable/major compliance gap; Medium = partial mechanic/hidden state/friction; Low = localized drift.

| ID | Severity | Finding | Evidence class |
|---|---|---|---|
| winter-fee | Medium | Field winterisation charges 6,000¢ and can complete without a pivot binding | source-verified |
| auction-fee | Low | 7,500¢ fee charged on failed settlement, not relisting | source-verified |

Counts: Critical 0 · High 0 · Medium 1 · Low 1 (2 active).

## winter-fee — Medium

**Evidence (source-verified).** `tools/registry-work-orders.ts#createWinteriseIrrigationWorkOrder:1859-2009` gates on `hasIrrigationSystem` for the field, then posts `WINTERISATION_COST_CENTS` = 6,000¢ (`water-rights.ts:656`) at `:1936-1952`. With no `machineId`/`operatorId` it marks the order complete and calls `applyWinteriseCompletion` (`:1984-1997`) with no machine binding. The prompt's 8,500¢ `MACHINE_LAY_UP_COST_CENTS` path (`machinery-system.ts:1496`) belongs to `lay_up_machine` and does not stamp the pivot's `laidUp` seam. `scheduler/machine-capability.ts:817-829` would reject a bound non-pivot, but nothing requires a binding.
**Impact:** an agent can pay 6,000¢ with no pivot involved; the advertised machine-level winterisation (8,500¢, per-unit off-season state) is a different tool. Source-derived; runtime not probed.
**Fix (exact symbols):** `registry-work-orders.ts#createWinteriseIrrigationWorkOrder` (`:1964-1997`): require a delivered `irrigation_pivot` binding, stamp its `laidUp`/`layUpYearIndex` seam, and post `MACHINE_LAY_UP_COST_CENTS` through the shared authority; keep 6,000¢ only if separately documented.
**Positive regression:** winterising a field with a delivered pivot posts exactly 8,500¢ once and stamps `laidUp:true`. **Negative:** a field with no pivot or an out-of-service pivot is rejected with no cash movement.

## auction-fee — Low

**Evidence (source-verified).** Prompts say relist charges 7,500¢; `machinery-auction.ts:221-270` posts `AUCTION_RELIST_COST_CENTS` in `settle_machine_auction`'s `reserve_not_met` branch; relist posts nothing and returns `relistFeeCents:0`. Economics unchanged.
**Fix:** prefer correcting prompt wording; otherwise move the posting into relist with a `feeAlreadyPaid` guard.
**Positive regression:** failed auction debits 7,500¢ once; relist 0. **Negative:** successful auction posts no fee.

## Resolved since prior audit

- **No-calibration-seam claim RESOLVED:** `calibration.ts#CALIBRATION_KINDS:45` includes `irrigation` with a 180-day interval (`:90`); `calibrate_equipment(kind="irrigation")` is live.
- **config-obs RESOLVED:** `machinery.ts:758-759` publishes `configure`/`installedOptions`.
- **odom-drift RESOLVED:** `lat.md/machinery-labor.md` matches `machinery-system.ts:525,1501`.

No dispatcher, engine run, `bun test`, full check chain or live model provider was executed. Labels: **source-verified**, **committed-artifact**, **historical**, **runtime-probed: none.**
