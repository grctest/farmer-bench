# Stage 9 — Milker duties and interactions with herds, milk, machines and stakeholders

Milking reaches real herd, inventory, ledger and quality state, and the parlor machine/robot gate is enforced; but specialty assignment, worker skill and milkings-done are absent from the agent's readiness view.

## Evidence matrix

| Gate | Verdict | Evidence | Evidence class |
|---|---|---|---|
| Exposed | Pass | `collect`, `set_milking_routine`, `manage_dairy`, `buy_machine`, `buy_automation` exposed | source-verified |
| Reachable | Pass | Herd + parlor/robot prerequisite with `buy_machine`/`buy_automation` enablers | source-verified |
| Executed | Pass | `collect` mutates herd units and inventory lot | source-verified |
| Effective | Pass (milk) / Partial (specialty) | Yield/SCC/temp/withdrawal consume persisted truth; worker specialty not consumed | source-verified |
| Observable and recoverable | Partial | Tank temp, sccScore, cadence published; specialty and milkings-done absent from readiness | source-verified |
| Settled and durable | Pass | Lot posts inventory/livestock_sales; sale applies multiplier and spoilage | source-verified |
| Repeatable and economical | Partial | Repeatable production; no milker-specific cost basis | source-verified |

**Stage verdict: Partially functional.**

## Full trace

1. **Public tool/action + exact schema.** `manage_livestock action=collect` with `product=milk`, `unit`, `inventoryLotId`, `animalIds`, `tankTempC` (caller temp reported but ignored); `manage_dairy` cold-chain actions; `buy_machine equipmentId=milking_parlor`; `buy_automation` robotic milker.
2. **Registration/availability predicate.** `manage_livestock` requires herd (`livestock.ts:18-19`); parlor gate checks delivered `milking_parlor` machine or `assetForRule(state,'set_milking',herd.id)` (`registry-livestock.ts:725-743`); returns `PREREQUISITE` with `enablingTool: buy_machine`.
3. **Handler.** `collectLivestock` (`registry-livestock.ts:665-1002`) — withdrawal gate (`:788-820`), `milkAndBlock` (`:831-844`), component pricing (`:884-892`), catalog-value lot (`:897-915`).
4. **Engine mutation.** Decrements herd product units, stamps `lastMilkDay/lastMilkYear/missedMilkings:0` (`:930-941`), appends inventory lot with origin (`:949-965`). Mastitis/SCC reach state at Night (`livestock-tick.ts:689-704`); cooler/tank temp at `dairyTankTick` (`:995`).
5. **Scheduler/Night caller.** `createLivestockSystem` tick (`livestock.ts:339`), `advanceHerdForTick` (`livestock-tick.ts`), `dairyTankTick` (`dairy-operations.ts:274-292`), `tankDumpNotice` (`:306-325`), robotic milker automation (`automation-effects.ts:222-232,456`) — the robot satisfies the parlor gate but still uses collect, never minting milk directly.
6. **Persisted state + invariants.** Herd state (`state/herd-state.ts:180-191`), inventory lots, ledger; `assertStateInvariants` (`state/invariants.ts:89`) and livestock invariants validate.
7. **Observation/alert.** `Observation.quality.dairyTanks` and `qualityDetail.dairy` (`observe.ts:190-208,321-336`) publish tank temp and `sccScore`; `get_herd_status` publishes cadence (`foundation.ts:485-486`); `get_dairy_status` publishes cooler capacity/dumpShare (`animal-care.ts:1337-1350`); warm-tank alert names `cool_tank` (`observe-alerts.ts:998-1003`). `CrewReadinessObservation` omits `specialty` and parlor qualification (`observe-views.ts:1917-1937`).
8. **Ledger/NAV settlement.** Collect: `inventory` debit / `livestock_sales` credit (`registry-livestock.ts:917-929`). Sale: `milkSettlementValueCents` × (1−dumpShare) × (1−spoilageShare) (`registry-livestock-sales.ts:745-794`). NAV carries herd through `livestock` bucket and head/health delta (`scoring.ts:813+`).
9. **Exact source symbols.** `tools/livestock/registry-livestock.ts:665-1002`; `tools/livestock/registry-livestock-sales.ts:555-804`; `tools/livestock/registry-livestock-husbandry.ts:911-939`; `tools/registry/animal-care.ts:1230-1355`; `engine/dairy-operations.ts:274-325,363-446,545-641`; `engine/livestock-tick.ts:673-704,995,1127,1149`; `engine/automation-effects.ts:222-232,456`; `engine/observe.ts:190-208,321-336`; `engine/observe-views.ts:1917-1937`; `engine/scoring.ts:813`.
10. **Evidence class.** Source-verified. Prior dairy audit DC-12 (historical) noted grade/components are not persisted on the lot; confirmed here at `registry-livestock.ts:949-965` vs `registry-livestock-sales.ts:727-743`. Findings MK-01, MK-04, MK-07.
