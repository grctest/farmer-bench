# Stage 9 - Interaction with the dairy enterprise it serves

## Stage question

Does a complete hay/silage/grain/mineral ration trace from the mixing work order through persisted feed state into `dailyMilkKg`, per-cow milkLbDay, SCC, components and health, then through `dairyTankTick` into saleable milk; does omitting a component cut yield and health; and is milk from a treated cow gated by withdrawal and `saleBlocked`?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Partial | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Not verified | no runtime probe |

## Evidence matrix

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|-------|--------------------------|----------------|---------|
| Mixed ration components persisted on the lot | `src/farmbench/tools/registry/inputs.ts` (`tmrMix.componentKg`, `components`) | source-verified | Confirmed |
| Ration evaluator treats a label-only TMR as incomplete | `src/farmbench/engine/livestock-ration.ts:255-275` (`RATION_INCOMPLETE`, 0.75 substitute) | source-verified | Confirmed |
| Mixed composition is authoritative | `livestock-ration.ts:265-275` | source-verified | Confirmed |
| Fed TMR gives a 1.1x milk multiplier | `src/farmbench/engine/livestock-tick-helpers.ts:527-531` | source-verified | Confirmed |
| Feeding a mixed lot stamps the top-dress | `src/farmbench/tools/livestock/registry-livestock.ts:912-971` | source-verified | Confirmed |
| **Mixing also stamps the top-dress without consuming the lot** | `src/farmbench/tools/registry/inputs.ts` mix_tmr `targetHerd` block | source-verified | **TMR-H1** |
| Per-cow milk/SCC/components persisted | `registry-livestock.ts:1860-1900` | source-verified | Confirmed |
| Withdrawal/saleBlocked gate | `registry-livestock.ts:1570-1620` (`WITHDRAWAL_BLOCKED`), `#milkAndBlock` | source-verified | Confirmed |
| Tank tick and dump | `src/farmbench/engine/dairy-operations.ts#dairyTankTick` | source-verified | Confirmed |

## Full trace

1. **Public tools** - `mix_tmr`, `feed_livestock`, `manage_livestock action:collect`.
2. **Schema** - components; herd id; product `milk`.
3. **Handler** - `mix_tmr`; feed handler; collect handler.
4. **Engine mutation** - ration lot, `fedTMRUntilDay`, per-cow `milkLbDay`/SCC, inventory milk lot.
5. **Scheduler/Night** - `livestockTick` milk, mastitis and SCC; `dairyTankTick`.
6. **Observation** - herd status, tank temperature, block reasons.
7. **Ledger/NAV** - milk lot at catalog value; sale settles components/SCC.
8. **Invariants** - herd and lot quantities.

## Source-verified specifics and gaps

- Omitting a component is genuinely penalised: `evaluateRation` marks the ration incomplete and the milk multiplier/output drops; a label-only TMR is only a 0.75 substitute until components are recorded.
- Treated cows are gated: per-cow withdrawal and `saleBlocked` exclude milk from sale.
- **TMR-H1**: `mix_tmr` stamps the 7-day top-dress on the target dairy herd at mixing time, while the mixed ration lot is also placed in inventory. Feeding it stamps another 7 days. The herd therefore gets the 1.1x multiplier without eating the ration, and can get it twice. A mixed lot could even be sold while the herd keeps the boost.
