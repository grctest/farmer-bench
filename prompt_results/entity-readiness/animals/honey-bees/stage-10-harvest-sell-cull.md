# Stage 10 — Harvest, sell, cull and price by grade

**Verdict: Mostly functional.** Grade/multiplier truth is persisted; withdrawal and bloom-spray gates apply. Runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| Harvest charges labour and writes a graded lot | `tools/livestock/registry-apiary-harvest.ts:193-329` | source-verified |
| Withdrawal blocks honey sale | `registry-apiary-harvest.ts:56`; `bees.ts:194` (`honeyWithdrawalUntilTick`) | source-verified |
| Grade/multiplier not caller-controlled at sale | `registry-livestock-sales.ts:511`, `:1284-1287` | source-verified |
| Pollination fee 5000 catalog / 6500–9000 calibrated / 7750 baseline | `apiary.json:9`; `calibrated-livestock.ts:306`, `:341-347` | source-verified |

## Full trace

- **Public tool / exact schema.** `manage_bees action=harvest`, `sell_livestock_product product=honey_extracted`; seller grade/price args ignored.
- **Handler / engine mutation.** Harvest checks withdrawal, computes grade from hive state, charges labour, creates lot; sale applies honey grade multiplier from the lot.
- **Night caller.** Apiary night tick.
- **State + invariants.** Lot grade/quantity and colony value persist; `assertApiaryContracts` validates.
- **Observation / alert.** Withdrawal/harvest-readiness alerts with enabling tools.
- **Ledger / NAV.** Graded honey cash and contract fees posted; 25000¢ hive value is acquisition-only.
- **Exact source symbols.** `harvestApiaryHoney` `registry-apiary-harvest.ts`; `honeyQualityMultiplier` `registry-livestock-sales.ts:511`; `calibratedPollinationFeeCentsPerHive` `calibrated-livestock.ts:341`.
- **Evidence class.** source-verified; no runtime probe.

## §3 specific checks

- Too-early harvest (high moisture) grades lower; too-late smoke/taint or residues downgrade. Pass.
- **HB-05 (Medium):** two fee authorities exist (catalog 5000 offer vs calibrated 7750 baseline / 6500–9000 band); settlement cites the calibrated band (`bees.ts:1560`). Both are intentional per source comments, but the brief should name which is authoritative at which stage.
