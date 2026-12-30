# 07 — Milk and block (`milkAndBlock`)

**Question:** check `milkAndBlock`; are both milk and the blocked/dumped output real saleable/settled outputs?

## Verdict

**Partial — the saleable milk path is real and settled, but the blocked/dumped output is only a discarded bucket: `dumpedKg` has no value, no ledger write-off, and the gate is stricter than the sale's advertised graded dump.**

## Live-caller chain (`source-verified`)

- `src/farmbench/engine/dairy-operations.ts#milkAndBlock` (line 712): computes `milkKg` (saleable daily yield), then returns `{ milkKg: 0, dumpedKg, saleBlocked: true, blockReason }` for `WITHDRAWAL` / `TEMPERATURE` (hard `tankTempC ≤ 4`) / `SCC` (`sccLimit`).
- Callers:
  - `src/farmbench/tools/livestock/registry-livestock.ts#collectLivestock` (line 1682) — `sccLimit: 400`, `tankTempC = herd.tankTempC`, `withdrawalActive`; on a block it decrements the whole bucket (`dumpedUnits`) and returns `WITHDRAWAL_BLOCKED`/`SCC_DUMPED`/`COOLER_FAILURE` (no ledger loss, because product units are not booked as an asset);
  - `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct` (line 1128) — re-runs the same gate at sale with `tankTempC: TANK_TEMP_SAFE_MAX_C` and `sccLimit: MILK_SCC_THRESHOLDS.limit` (750), plus the shared `milkOutletBlock`;
  - `src/farmbench/engine/livestock-cohorts.ts` (line 1144) — per-cow `milkings` readout.
- `lat.md/livestock.md#Dairy and processing` describes the graded 4–9 °C partial dump and the SCC ladder.

## Probe evidence (`runtime-probed`, seed 1)

- Tank 5 °C at collect (`manage_livestock action=collect`): `COOLER_FAILURE { blockReason: "TEMPERATURE", dumpedUnits: 200 }`, `unitsAfter: 0` — the whole bucket is gone, even though `tankDumpShare(5)` is 0.2 and the sale path would retain 80 %.
- SCC 500 at collect: `SCC_DUMPED { blockReason: "SCC", dumpedUnits: 200, scc: 500 }`, `unitsAfter: 0`.
- Withdrawal at collect: `WITHDRAWAL_BLOCKED` (checked before the draw).
- Sale-time partial dump is separately reachable: a lot sold with tank 5 °C → `tankDumpShare 0.2` plus `milkSpoilageShare 0.4`, revenue 4541.
- The saleable milk path is real: an `OK` collect minted a 500 lb lot (`valueCents 9500`), then `sell_product` settled `revenueCents 9542`.

## What is broken or missing

1. **Collect hard-gate mismatch.** `milkAndBlock`'s `tankCoolingOk` is `tankTempC ≤ 4` (`dairy-operations.ts:103`). At 4–9 °C the tier is a graded dump (`TANK_TEMP_SAFE_MAX_C=4`, `TANK_TEMP_FULL_DUMP_C=9`), and `sellLivestockProduct` applies `tankDumpShare` — but `collectLivestock` drops 100 % of the bucket on the first warm reading. `lat.md/livestock.md` promises a graded partial dump "at sale instead of an all-or-nothing refusal"; the collect gate cannot express it.
   *Fix:* in `collectLivestock`, compute `dumpShare = tankDumpShare(tankTempC)`; decrement and discard only `round(stockUnits * dumpShare)` (post a disposal/loss if priced), and mint a lot for the retained portion; reserve `COOLER_FAILURE` for `dumpShare >= 1`.

2. **`dumpedKg` has no settlement/loss.** `milkAndBlock`'s `dumpedKg` is returned but never valued; the collect block decrements product units silently. By contrast the Night full-dump path posts `dumpedMilkLossCents` to `losses`/`livestock_sales`. The two sides of "block" disagree on money.
   *Fix:* route collect-time dump value through the same `dumpedMilkLossCents` authority (or document why raw product units are not an asset).

3. **The `sccLimit` authorities disagree:** collect 400, sale `MILK_SCC_THRESHOLDS.limit` 750, calibrated reject 750k. An agent that gets a lot collected cannot reach the sale reject; an agent at 500 SCC loses everything at collect.

4. **`milkAndBlock`'s TEMPERATURE branch is 4 °C while the sale's `bulkTankObservation` is the head-weighted authority.** The collect branch uses `herd.tankTempC` directly, so a multi-herd tank can be judged per-herd at collect and head-weighted at sale.

## Fixes

- Use `tankDumpShare` at collect, retain the un-dumped share.
- Price dumped milk through `dumpedMilkLossCents`.
- Unify the SCC limit across collect and sale.

