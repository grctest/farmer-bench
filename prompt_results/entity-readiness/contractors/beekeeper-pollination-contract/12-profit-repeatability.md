# Stage 12 - Profit and repeatability

**Gate (Repeatable/Economical):** a second cycle works, guard paths fail safely, and a fixed-seed 365-day run can reach terminal state without harness faults. Technical support and economic viability are reported separately; neither generic reference profitability nor one seed establishes entity profitability.

## Fixed audit parameters (recorded, not executed)

| Parameter | Value |
|---|---|
| Seed | `contractors-beekeeper-pollination-contract` (the entity suite's fixed seed; no probe was run) |
| Ruleset | `realism_v1` - the single shipped ruleset, zones and grid on (`src/farmbench/engine/run-config.ts:233`; `SPATIAL_DEFAULTS`) |
| Opening scenario | `buildStartingState(catalog)` on the default home-place farm, day 1 year 0, one field, empty apiary, 10,000,000c cash (`src/farmbench/engine/scenario.ts:772-790`) |
| Horizon | 365 days / 4 phases / 1,460 ticks |

No dispatcher probe was authorised or run, so no runtime outcome is claimed.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Second year produces a fresh offer | `yearIndex` is embedded in the offer id and bid draw; a contract for the current year shifts the next generation to the following year, and past-year contracts do not match (`src/farmbench/tools/livestock/registry-apiary-contracts.ts:144-152`, `:168-178`) | source-verified |
| One contract per year holds | Global year shift; duplicate deposit once-key; same-year overlap invariant (`registry-apiary-contracts.ts:148-152`, `:452-466`; `src/farmbench/engine/state/invariants-livestock.ts:851-867`) | source-verified |
| Guard paths fail safely | Every reject path returns the original state (`registry-apiary-contracts.ts:255-466`); settlement is once-keyed (`src/farmbench/engine/bees.ts:1910-1951`) | source-verified |
| Fee is partial-coverage double-scaled | `settlement = fee x fulfilled x feeFactor`, and `feeFactor` contains `coverage = fulfilled/requiredHives` (`src/farmbench/engine/bees.ts:1776-1807`), so for a 100-acre pumpkin field (`requiredHives = 100`) with the 30-colony cap the per-hive payout is ~`7,750 x 0.85 x 0.3 = 1,976c`, not 7,750c | source-verified arithmetic |
| Pollination swing on 100 ac pumpkin | Potential = 25,000 lb/ac x 4c/lb = 100,000c/ac (`src/farmbench/catalog/data/crops/pumpkin.json:59-67`); factor spans 0.85 (no hives) to 1.15 (full coverage, forage 1) (`src/farmbench/engine/bees.ts:703-712`); 30 hives on 100 ac gives 0.94 at forage 1, a +0.09 absolute swing (~900,000c over 100 ac) | source-verified arithmetic |
| Honey opportunity cost | Rented colonies have zero nectar flow in-window (`src/farmbench/engine/bees.ts:1294-1304`); calibrated surplus is 55-75 lb/hive/year at 500c/lb local or 220c/lb bulk (`src/farmbench/engine/calibrated-livestock.ts:505-516`) | source-verified arithmetic (window share not established) |
| Hive capital | 25,000c per colony, 30-colony cap (`src/farmbench/catalog/data/apiary/apiary.json:8-10`) | source-verified |
| Direction makes profit non-comparable | Accepted contracts pay the farm (`rent-out`), so any "profit" includes the fee as income while the pollination benefit is consumed internally (`registry-apiary-contracts.ts:491`; `src/farmbench/engine/bees.ts:1819-1824`) | source-verified |
| 365-day run outcome | Not executed under the operator constraints; no terminal-state, harness-fault or money-mint claim can be made | not re-probed |

## Trace

- **Public tool/action and exact schema:** `manage_bees action=offers` / `accept_contract` / `inspect_contracts`.
- **Registration and availability predicate:** `manage_bees`, `M/A/E`, no state gate.
- **Handler:** `manageApiaryContracts`; settlement in `createApiarySystem`.
- **Engine mutation:** contract/seams/deposit; yearly settlement.
- **Scheduler/Night caller:** apiary tick every phase.
- **Persisted state and invariants:** contracts accumulate across years; `assertApiaryContracts`.
- **Observation/alert:** offers per year; settled contract fields; no yearly alert.
- **Ledger/NAV settlement:** deposit + final leg; apiary asset value.
- **Exact source symbols:** `calibratedPollinationFeeCentsPerHive`, `CALIBRATED_APIARY`, `pollinationFactor`, `requiredHivesPerAcre`, `pollinationSettlementOnceKey`.
- **Evidence class:** source-verified arithmetic; runtime not re-probed.

## Assessment

**Not verifiable (runtime) and economically not established.** The repeat cycle exists in source - a new year generates a new offer id and the once-keys are year-scoped - but no fixed-seed 365-day run was executed, so terminal state, harness faults and money minting remain unprobed. The source arithmetic also shows that the advertised per-hive fee is not what a capped apiary earns (coverage is applied twice), while the pollination swing is much larger than the fee; and because the accepted direction pays the farm instead of charging it, any measured profit is not comparable to the intended "contract pollination from the beekeeper" service.
