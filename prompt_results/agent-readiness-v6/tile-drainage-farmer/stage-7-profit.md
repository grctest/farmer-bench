# Stage 7 — Profit

## Stage verdict: Not verifiable

Source reading establishes the cash postings and NAV treatment, but no persona-specific fixed-seed comparison of tiled, neglected, blocked and repaired fields exists; source-only audit cannot claim runtime profitability.

## Scope

Compare tiled, neglected, blocked-outlet and repaired fields through workable days, yield, crop sale gates, maintenance/repair cash, capital value and NAV.

## Evidence chain

| Gate | Finding | Evidence |
|---|---|---|
| Registry entry + phase | sale tools in `marketsToolEntries`, `install_tile`/`repair_tile` as above | source-verified |
| Provider schema/fallback/aliases | graded lot id `lot_id` normalized before `sell_spot` | source-verified |
| Dispatcher validation | `requireToolResultCode` and sale gates at dispatch | source-verified |
| Handler | `sellSpotLot` prices explicitly graded lots; crop products redirect from `sell_product` to `sell_spot`/`settle_elevator` | source-verified |
| Engine mutation | tile install/repair ledger debits `structures`; yield erosion factor in `yield.ts:336`; capital write-down in `scoring.ts#environmentalQualityBreakdown` | source-verified |
| Scheduler/Night caller | Night drainage and blowout passes described in stages 3-5 | source-verified |
| Persisted state/invariants | ledger cash equals `finance.cashCents`, reconciled by `assertStateInvariants` (invariants.ts:89) | source-verified |
| Observation | `get_drainage_status`, `get_profit_levers` list drainage-adjacent levers if published | source-verified |
| Ledger/NAV/scoring | `computeDetailedNav` (scoring.ts:1284), `scoreFarmRun`, `assertNavBreakdownReconciles`; committed reference seeds 1/2/3 = −2,095,172 / −3,531,137 / +1,315,119¢, flags match recomputed profit | committed-artifact |

## Positive path

A tiled, maintained field yields more saleable grain, repairs post real cash, and NAV includes structures at condition-valued basis; a second install/repair cycle is structurally reachable.

## Negative/guard path

A blocked-outlet or blown field loses effective drainage, incurs repair cost and remains less trafficable; neglecting waterway condition raises sediment loss. No claim is made that these deltas were measured at runtime.

## Findings

- **TD-05 (Medium):** no drainage-specific NAV or workable-days signal; the committed reference shows seed 1 unprofitable and does not isolate this persona. Fix: publish a paired tiled-vs-control counterfactual through `src/farmbench/runner/scenario-library.ts#runLensCounterfactual` and a reviewed profitability floor; do not hard-code a drainage premium.
- **TD-03 (Medium):** uncharged annual tile/waterway maintenance means the cost side of drainage profit is incomplete.

Source label: source-verified for mechanics; **committed-artifact** for `docs/reference/scripted-year-baseline.json`. No runtime probe was run.
