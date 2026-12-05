# Stage 3 — Minerals

Verdict: **Partially functional** (source-verified). Lot-backed supplementation,
state-derived deficiency flags, and Night balancing (reserve consumption + flag
clearing + notice) are live; the supplemented lot’s value never posts a
consumption expense, and caller flag-clearing is correctly ignored.

## Evidence matrix

| Tool / schema | Registration | Handler | Mutation | Night caller | State | Observation | Ledger | File:symbol | Verdict / class |
|---|---|---|---|---|---|---|---|---|---|
| `manage_livestock action=minerals` (+ `mineral`, `mineral_supplement`, `supplement_minerals`) args: herdId, inventoryLotId, quantityKg | manage_livestock order 81 `M/A/E` | `mineralsFollowup` | lot quantity/value down; `supplementMinerals` reserve up; at most one flag cleared via `mineralBalancingDose`; copper branch when poisoned | Night balancing consumes reserve (below) | `herd.minerals{inventoryKg,deficiencyFlags,lastSupplemented*}`, inventory lot | result `minerals`, `balance`; herd-status `minerals` | copper vet fee only when poisoned; **no** consumption posting for clean dose | `tools/livestock/registry-livestock-followups.ts:613-807` `mineralsFollowup`; `engine/livestock-nutrition.ts:209-302` | Partial |
| `manage_livestock action=set_mineral_deficiencies` (+ aliases) | same | `deficienciesFollowup` | flags := `deriveMineralDeficiencies(herd)`; caller flags echoed `ignoredArgs` | derivation also read at Night via `deficiencySeverity` | `deficiencyFlags` (≤16) | result flags + `source:'state-derived'` | none (read-derived write) | `followups:810-852`; `livestock-nutrition.ts:257-267` `deriveMineralDeficiencies` | Pass |
| Night mineral tick | engine internal | `applyMineralTick` called from `thermalReserveForHerd` | inventory −dailyNeed/4 per phase tick; Night extra dose clears oldest real flag; `MINERAL_BALANCED` notice | `advanceHerdForTick` (Night + phases) | `herd.minerals` retained patch | notice + status flags | none (reserve is book kg, not cash) | `engine/livestock-tick.ts:324-353`; `livestock-nutrition.ts:134-166` `applyMineralTick` | Pass with ledger note |

## Trace

- Lot gate (followups:620-646): lot must exist, product `mineral-mix` or
  `sheep-mineral`, unit `kg`, else `INSUFFICIENT_INVENTORY` with
  `accepted:[...]` — specific, non-destructive. Quantity must be finite,
  >0, ≤ lot quantity (647-657) else `VALIDATION_ERROR`.
- Consumption (658-667): quantity and pro-rata `valueCents` removed from the
  lot, but **no ledger pair** (inventory credit / feed expense) is posted for
  the clean branch (780-806 returns state with only inventory+livestock
  patched). Purchase was booked at `buy_input`; consumption therefore drops
  NAV through the lot value with no P&L expense leg. Same pattern as CN-D but
  lot-backed (Medium, CN-G5) — cash/ledger agreement itself is not broken
  (cash unchanged, ledger unchanged).
- Flag clearing is state-derived: supplemented herd’s flags filtered by
  `mineralBalancingDose.clearsFlag` (single oldest real flag, requires reserve
  ≥ 2× daily need `0.02L? kg/head/day` — `MINERAL_KG_PER_HEAD_DAY`);
  caller `clearDeficiencies` echoed in `ignoredArgs` (668-684). Night tick
  repeats the same rule (`applyMineralTick:154-165`) and publishes
  `MINERAL_BALANCED` with `uniqueNoticeId` (tick:334-345).
- Deficiency derivation (`deriveMineralDeficiencies:257-267`): `minerals low`
  when reserve < 2× daily need, `low condition` <2.5, `poor health` <60.
  Night health penalty consumes severity: `deficiencySeverity` (real flags/3)
  ×1.5 health points in `finalizeHerdTick` (`livestock-tick-helpers.ts:280-286`).
  Effective ✓.
- Units: kg end-to-end (lot unit enforced `kg`; reserve kg; dose kg rounded
  to 0.001 in `mineralBalancingDose:298`). No caller unit conversion.

## Gates

Exposed ✓ (aliases in followup table 1413-1422). Reachable ✓ (needs delivered
kg lot — `buy_input` enabling path named in rejection? rejection lists
`accepted` products, not the buy tool; Low friction). Executed ✓. Effective ✓
(flags/health). Observable ✓. Settled: Partial (CN-G5). Repeatable ✓
(second Night dose clears next flag).
