# Gate 3 - Progressive and bounded

**Verdict: Pass.** Missed-session loss, SCC uplift, tank warming, spoilage and dump share all accumulate under explicit clamps with integer quantities and cents.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action and schema | Repeated missed milkings, unserviced cooler, untreated mastitis, long-held milk |
| Registration/availability predicate | Dairy herd with a milkable unit |
| Handler | Night tick plus sale path |
| Engine mutation | `missedMilkings`, `scc`, `mastitis`, `tankTempC`, `productUnits`, milk-lot multiplier |
| Scheduler/Night caller | `advanceHerdForTick`; `dairyTankTick`; `milkSettlementMultiplier` at sale |
| Persisted state | Herd dairy fields and milk lots |
| Observation/alert | `WARM_TANK`, `COOLER_FAILURE`, SCC welfare issue, withdrawal, `DRY_OFF` |
| Recovery action | Milking, treatment, cooler service, cool-down, dry-off |
| Buyer/disposal gate | `milkAndBlock`, `milkOutletBlock`, `milkSettlementMultiplier` |
| Ledger/NAV settlement | Dump loss, sale revenue, treatment and service costs |
| Exact source symbol | `missedMilkingFactor` (`dairy-operations.ts:171`), `tankDumpShare` (`:642`), `milkSpoilageShare` (`:722`), `milkSettlementMultiplier` (`:1232`) |
| Evidence class | source-verified |

## Clamps

- `missedMilkingFactor = max(0, 1 - missed*0.15)` with at most 3 missed sessions in the tick, floor 0.55 (`dairy-operations.ts:171-176`, `livestock-tick.ts:1037`).
- Tank temperature is bounded to `[TANK_TEMP_TARGET_C, ambient]` (`nextTankTempC:245-249`); `tankDumpShare` is 0 at `<=4 C`, 1 at `>=9 C`, linear between (`:642-655`).
- Spoilage share is clamped to `[0,1]` (`milkSpoilageShare:735-737`).
- SCC price adjustment is clamped into the component/SCC multiplier bounds (`milkSettlementMultiplier:1254-1273`); a rejected screen returns `netMultiplier = 0` and a sale refusal.
- Mastitis SCC uplift per helper is capped at `MASTITIS_RISK_SCC_UPLIFT_CAP = 600` (`dairy-operations.ts:1024,1070-1074`).
- Lactation yield is zero at day 0 and past day 305 (`lactationCurveFraction:145-153`).
- Milk product units on a bound tank are capped by tank capacity in litres (`livestock-tick.ts:585-595`).

## Progression

Each missed session removes 15% of the next collection and cannot be repaid: `collect` resets `missedMilkings`, and the yield for that collection was already scaled. Untreated mastitis raises SCC, which drags components and the SCC discount and can cross the 400k rejection line. In a warm tank, `nextTankTempC` adds passive ambient gain every tick and the cooler removes at most its capacity; spoilage then scales with warmth times hours uncollected, and at 9 C the whole tank dumps. The `scc` decay at `livestock-tick.ts:1025` is a documented free-recovery caveat (finding L-02).
