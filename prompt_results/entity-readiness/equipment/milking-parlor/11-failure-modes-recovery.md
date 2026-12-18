# Stage 11 — Failure modes and recovery

**Stage verdict: Fully functional** (rejection codes are specific and mostly non-destructive; recovery tool disclosed in each path).

## Failure matrix

| Failure | Code + source | Non-destructive? | Next enabling tool / retry |
|---|---|---|---|
| Over-capacity collect | `PARLOR_OVER_CAPACITY` (`collectLivestock` 1327–1339) | Yes — returns before inventory/ledger | `manage_livestock action:collect` with ≤6 `animalIds` |
| Full tank | `TANK_FULL` (`collectLivestock` 1567–1581) | Yes | `sell_product` with `productId:'milk'` |
| Missing/unavailable operator | `SPECIALTY_REQUIRED`, `WORKER_UNAVAILABLE` via `queuedMilkingRejection` (1384–1423, 1181–1191) | Sets `milkingQueued: true` only; no milk/cash posted | `manage_workforce action=specialty`, `rest_worker`, `hire_worker`; manual retry (MP-MILK-WO) |
| Grounded / broken / laid-up / out-of-service parlor | `MACHINE_OUT_OF_SERVICE` (1435–1451) | Yes | `repair_machine`, `unlay_machine` |
| Lease expired | `PREREQUISITE` reason `'lease term ended'` (1299–1312) | Yes | `lease_machine` |
| Mastitis / high SCC | `SCC_DUMPED` (1701–1735) | Decrements product units, posts no saleable lot; disclosure of `scc` and `blockReason` | `manage_livestock action:treat_mastitis`, `calibrate_equipment kind=milking_parlor` |
| Withdrawal / treated cow | `WITHDRAWAL_BLOCKED` (1629–1647, 1703) plus `withdrawalCause` | Yes | `get_herd_status`, wait out `withdrawalTicksRemaining` |
| Positive antibiotic screen / milk hold | `ANTIBIOTIC_SCREEN_POSITIVE` (1519–1530, 1756–1767), `MILK_HOLD` (1505–1517) | Yes | `manage_livestock action:milk_screen`, `standstill_status` |
| Failed cold start | `coldStartRiskPct` published in status; `MACHINE_COLD_EXPOSURE` notice | Condition loss only, no cash | `refuel` winter grade, `lay_up_machine` |
| Rejected repair | `INSUFFICIENT_SKILL`, `PARTS_UNAVAILABLE`, `INSUFFICIENT_CASH`, `REPAIR_ALREADY_PENDING`, `ALREADY_SETTLED` (`repairToolEntry`) | Yes — no ledger/parts/condition write before the once-key check | `hire_worker`, `manage_shop action:order_parts`, `borrow_operating_line` |
| Failed auction | `NEEDS_RELIST`, `AUCTION_CLOSED`, `LEASED_MACHINE`, `SALE_REQUIRES_LIEN_RELEASE` (`machinery-auction.ts`) | Fee posted once at `not_sold`; machine retained | `relist_machine_auction`, `release_lien` |
| Broken cooler / warm tank | `COOLER_UNAVAILABLE` (1488–1498), `COOLER_FAILURE`/`WARM_TANK` notice | No lot minted | `repair_machine`, `calibrate_equipment kind=thermostat` |

## Trace notes

- **Exposed/reachable.** All codes above are emitted by exactly one registered handler each; `TOOL_REGISTRY` asserts name uniqueness and `providerVisibleTools()` admits them; enabling tools are named in each refusal payload and validated against the installed tool-name set.
- **Executed/non-destructive.** Each early return precedes `postLedgerEntry`/`applyEffects`, inventory mutation and cow-state writes; the dump path (`SCC_DUMPED`) is the only intentional state change on refusal and it books no saleable lot.
- **Effective/observable.** `buildObservation`/`get_dairy_status`/`get_machinery_status` publish the prerequisites (cadence, milkings due/done, SCC, mastitis, withdrawal, tank temp, cold risk, service clocks, lease/lay-up state) and the next enabling tool. `Observation.parlourCrew` includes an `enablingTool` chosen from crew readiness, withdrawal, cadence or sale state.
- **Settled/durable.** Retry paths re-resolve persisted truth: `milkingWagePaidOrdinal` prevents double day-wage; `repairLedgerOnceKey`/`postOnceKeyedLedgerEntry` prevent double repair settlement; `hasLedgerOnceKey` guards fuel spill/leak; auction listing terminal states block double posting; dispatcher calls `assertStateInvariants` on post-invoke state.
- **Repeat/economical.** Guard paths fail safely; a failed milking never becomes saleable milk. No runtime probe, so "a fixed-seed 365-day run reaches terminal state without harness faults" is **not** claimed here.

Back to [pack index](README.md).
