# Stage 10 — When to harvest, sell and cull, price by grade

**Verdict: Mostly functional.** Source-verified; runtime not re-probed. Findings HB-01, HB-03, HB-05.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| Sell honey at earned grade/multiplier; fulfil contracts at calibrated fee | `apiary-quality.ts:123/:650`, `bees.ts:1559-1562` | source-verified |
| Too-early harvest above moisture limit downgraded | `apiary-quality.ts:123` | source-verified |
| Queenless/mite-ridden/starved colony culled/requeened, not effective hive | `bees.ts:263/:667` | source-verified |
| Caller cannot override grade/fee; 25000 hive value is asset at acquisition | `markets.ts:1284-1287`, `registry-livestock-bees.ts:176-215` | source-verified |

## Full trace

- **Public tool/schema:** `manage_bees action=harvest/grade`; contract accept/fulfil; `sell_product`.
- **Registration/availability:** harvest requires grade gate; sale requires withdrawal clear.
- **Handler:** `honeyGradeFromHiveState` (`:650`) derives grade; calibrated fee at settlement (HB-05); caller grade ignored.
- **Engine mutation:** honey lot, cash/receivable, colony cull/requeen.
- **Scheduler/Night:** settlement at Night (`ledger.ts`, `tick.ts:80`).
- **Persisted state/invariants:** lot/contract state; `assertApiaryContracts`.
- **Observation/alert:** grade/withdrawal/contract deadlines in `buildObservation`.
- **Ledger/NAV:** multiplier × price, fee at calibrated band; hive value once.
- **Exact symbols:** `honeyGradeFromHiveState` `apiary-quality.ts:650`; `effectiveHives` `bees.ts:667`; `buy_livestock` bee rejection `registry-livestock-sales.ts:1419` (HB-03).
- **Evidence class:** source-verified; no runtime probe.

## §3 checks

Same grade/multiplier truth across outlets (pass). Breach penalty real (pass). No caller override (pass). Harvest labour unbinding (HB-01) and rejection code drift (HB-03) remain.
