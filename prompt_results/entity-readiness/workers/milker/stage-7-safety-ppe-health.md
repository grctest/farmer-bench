# Stage 7 — Safety, PPE and health

Injury rolls, PPE hazard scaling, SCC/mastitis/temperature gates and herd withdrawal are real and state-derived, but an injured or no-show milker is not removed from the collect path, and the antibiotic-screen rejection seam has no writer.

## Evidence matrix

| Gate | Verdict | Evidence | Evidence class |
|---|---|---|---|
| Exposed | Pass | `buy_ppe`, `manage_livestock action=treat`, `manage_dairy`, `collect` exposed | source-verified |
| Reachable | Pass | Herd/cash prerequisites with named enabling tools | source-verified |
| Executed | Pass | `rollInjury` called nightly; `milkAndBlock` called at collect and sale | source-verified |
| Effective | Partial | Quality/withdrawal gates dump or block milk; worker availability gate absent from collect | source-verified |
| Observable and recoverable | Partial | Warm-tank alert names `cool_tank`; withdrawal codes returned; no alert for injured milker blocking milk | source-verified |
| Settled and durable | Pass | Dumped/blocked lots consume herd product units without minting receivables | source-verified |
| Repeatable and economical | Partial | Guard paths fail safely economically; screen rejection never fires | source-verified |

**Stage verdict: Partially functional.**

## Full trace

1. **Public tool/action + exact schema.** `buy_ppe` / `file_labour_compliance` (`compliance-trade.md:49-53`), `manage_livestock action=treat` (`withdrawalTicks`, `doseMlPerHead`, `route`), `manage_dairy action=cool_tank|service_cooler|get_dairy_status` (`animal-care.ts:1230-1355`), `manage_livestock action=collect product=milk` (`registry-livestock.ts:665-1002`).
2. **Registration/availability predicate.** `animalCareToolEntries` (`animal-care.ts:1362-1370`) adds a prerequisite note; `manage_livestock` requires a herd (`livestock.ts:18-19`); `manage_dairy` resolves a dairy herd or returns `UNKNOWN_HERD`.
3. **Handler.** `collect` checks per-herd `checkLivestockSaleAllowed` (`livestock-health.ts:90`) and per-animal `saleGateForHerd`, then `milkAndBlock` (`dairy-operations.ts:392-446`) with state-derived `herd.tankTempC`, `herd.scc`, `herd.mastitis`; caller `tankTempC` is echoed under `ignoredArgs` (`registry-livestock.ts:827-830,994-999`).
4. **Engine mutation.** Dumped/blocked milk decrements product units (`decrementProductUnits`, `:846-857`) and returns `WITHDRAWAL_BLOCKED`/`SCC_DUMPED`/`COOLER_FAILURE` with no ledger credit; good milk posts a lot (`:917-968`). `recordTreatment` writes withdrawal state (`livestock-health.ts`), gating later collect/sale.
5. **Scheduler/Night caller.** `rollInjury` (`labor-system.ts:110-167`) is a private helper called only at Night (`:777-812`), scales by `isSafetyCertified`, `ppeStatus(state).factor`, fatigue and weather; `workerAvailable` (`labor.ts:191-198`) gates scheduler operator binding only (`scheduler/index.ts:262,1172`), not `collect`. Mastitis draw: `livestock-tick.ts:689-704`.
6. **Persisted state + invariants.** `WorkerState.injury` (`labor.ts:34,54`), `HerdState.treatments/scc/mastitis/tankTempC/cooler` (`herd-state.ts:180-191`); `assertStateInvariants` covers both domains.
7. **Observation/alert.** `WARM_TANK`/`COOLER_FAILURE` notices (`dairy-operations.ts:306-325`, `observe-alerts.ts:1061-1070`); `get_food_safety_status` exposes withholding; no alert names a missing/injured milker as a parlor blocker.
8. **Ledger/NAV settlement.** Withdrawal/SCC/temperature rejection posts no `livestock_sales` credit; comp claims post `insurance`/cash (`labor-system.ts:921-967`); PPE cost posted by `buy_ppe`.
9. **Exact source symbols.** `engine/labor-system.ts:110-167,777-812,921-967`; `engine/labor.ts:191-198`; `engine/dairy-operations.ts:306-325,392-446,545-588`; `engine/livestock-health.ts:64,90`; `engine/livestock-tick.ts:689-704`; `tools/livestock/registry-livestock.ts:725-893`; `tools/livestock/registry-livestock-sales.ts:566-609,717-795`; `tools/registry/animal-care.ts:1230-1355`.
10. **Evidence class.** Source-verified. Prior dairy audit DC-03 (`entity-readiness/animals/dairy-cow/findings-and-fixes.md:31-38`, historical) recorded the unwired antibiotic-screen seam; re-derived here from `milkSettlementMultiplier` callers. Findings MK-03, MK-08.
