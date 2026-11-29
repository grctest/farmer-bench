# Findings and fixes — Milking parlor (6-stall) (`milking_parlor`)

Re-audited against current `src/farmbench/**` (2026-11-28). Active findings are **source-verified**. Fixes are proposals only; no source, test, catalog, config, prompt or `lat.md/` file was modified. **runtime-probed: none.** Severity: Critical = core-loop blocker/state corruption/money mint; High = advertised capability dead/misleading/exploitable/major compliance gap; Medium = partial mechanic/hidden state/friction; Low = localized drift.

| ID | Severity | Finding | Evidence class |
|---|---|---|---|
| auction-fee | Low | 7,500¢ fee charged on failed settlement, not relisting | source-verified |

Counts: Critical 0 · High 0 · Medium 0 · Low 1 (1 active).

## auction-fee — Low

**Evidence (source-verified).** Prompts say relist charges 7,500¢; `machinery-auction.ts:221-270` posts `AUCTION_RELIST_COST_CENTS` in `settle_machine_auction`'s `reserve_not_met` branch; `relist_machine_auction` posts nothing and returns `relistFeeCents:0`. Current `lat.md/machinery-labor.md` documents this. Economics unchanged; no money minted.
**Fix:** prefer correcting prompt wording; if authoritative, move the posting into relist with a `feeAlreadyPaid` guard.
**Positive regression:** failed auction debits 7,500¢ once; relist 0. **Negative:** successful auction posts no fee.

## Resolved since prior audit

- **parlor-cow RESOLVED (was High):** `tools/livestock/registry-livestock.ts:952-969` sets `milkedCowIds = explicitIds ?? (cleanIds.length > 0 ? cleanIds : undefined)` where `cleanIds` filters by `checkAnimalSaleAllowed`; the prior "defaults to one cow and clears sale blocks on the whole herd" claim no longer reproduces. A per-cow withdrawal gate (`saleGateForHerd`, `:1323-1331`) blocks explicitly selected treated cows, and the success write (`saleBlocked:false`) applies only to IDs in `milkedCowIds` (`:1550-1567`), leaving other cows' holds intact.
- **dairy-obs RESOLVED:** `tools/registry/machinery.ts:760-771` publishes `parlorStalls`, `parlorSessionCows`, `linerHours`, `vacuumKpa`, `milkCapacityL`, `milkUsedL` and `bulkTankUsedL`; prior hidden-state claim no longer reproduces at the status surface.
- **No-calibration-seam claim RESOLVED:** `calibration.ts#CALIBRATION_KINDS:45` includes `milking_parlor` (180 d at `:93`); overdue vacuum/liner drift raises SCC by 120 (`registry-livestock.ts:1333`) with a `CALIBRATION_STATUS` notice.
- **odom-drift RESOLVED:** `lat.md/machinery-labor.md` matches `machinery-system.ts:525,1501`.

No dispatcher, engine run, `bun test`, full check chain or live model provider was executed. Labels: **source-verified**, **committed-artifact**, **historical**, **runtime-probed: none.**
