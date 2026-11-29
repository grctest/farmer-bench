# Findings and fixes — Skid loader (`skid_loader`)

Re-audited against current `src/farmbench/**` (2026-11-28). Active findings are **source-verified**. Fixes are proposals only; no source, test, catalog, config, prompt or `lat.md/` file was modified. **runtime-probed: none.** Severity: Critical = core-loop blocker/state corruption/money mint; High = advertised capability dead/misleading/exploitable/major compliance gap; Medium = partial mechanic/hidden state/friction; Low = localized drift.

| ID | Severity | Finding | Evidence class |
|---|---|---|---|
| auction-fee | Low | 7,500¢ fee charged on failed settlement, not relisting | source-verified |

Counts: Critical 0 · High 0 · Medium 0 · Low 1 (1 active).

## auction-fee — Low

**Evidence (source-verified).** Prompts say `relist_machine_auction` charges 7,500¢; `machinery-auction.ts:221-270` posts `AUCTION_RELIST_COST_CENTS` in `settle_machine_auction`'s `reserve_not_met` branch; `relist_machine_auction` posts nothing and returns `relistFeeCents:0`. Current `lat.md/machinery-labor.md` documents this. Economics unchanged; no money minted.
**Fix:** prefer correcting prompt wording; if authoritative, move the posting into relist with a `feeAlreadyPaid` guard.
**Positive regression:** failed auction debits 7,500¢ once; relist 0. **Negative:** successful auction posts no fee.

## Resolved since prior audit

- **config-obs RESOLVED:** `tools/registry/machinery.ts:758-759` now publishes `configure` and `installedOptions` in `get_machinery_status`; prior hidden-state claim no longer reproduces.
- **struct-spread RESOLVED:** `tools/registry/machinery-repair.ts#repairStructureToolEntry:458-472` now checks `machineDelivered`, `machineGrounded`, `outOfService`, `machineLaidUpForYear` and `construct` capability on the bound machine; the prior "grounded/undelivered loader can restore structure" claim no longer reproduces. Storm damage is reduced proportionally (`:517-525`) and the 40% cap lives at `engine/infrastructure-assets.ts#MAX_STORM_STRUCTURE_DAMAGE_PCT:104`, used by `applyStructureWeatherDamage`.
- **odom-drift RESOLVED:** `lat.md/machinery-labor.md` matches `machinery-system.ts:525,1501`.

No dispatcher, engine run, `bun test`, full check chain or live model provider was executed. Labels: **source-verified**, **committed-artifact**, **historical**, **runtime-probed: none.**
