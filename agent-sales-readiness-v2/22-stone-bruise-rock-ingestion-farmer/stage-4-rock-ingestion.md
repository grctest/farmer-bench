# Stage 4 — Rock ingestion

The agent needs hitting rock without a trap to cause real damage and repair cost. **Partly works:** damage now posts real cash debits on every untrapped stony harvest, but there are two independent postings, the trap cannot be engaged, and the machine never loses condition.

## What works

- `rockIngestionOutcome({trapEngaged, rockPresent})` (`src/farmbench/engine/harvest.ts:290-301`) returns `damageCostCents = 25_000` and `downtimeDays = 2` when rock is present and no trap is engaged; constants are published at `:274-277`.
- `crop-completion.ts:967-974` computes it from `effectData.rockTrapEngaged ?? rockTrapEngaged ?? harvestMachine?.rockTrap?.engaged ?? false` and `field.stoneLoad > 0`; the deterministic bill is posted to `repairs`/`cash` at `:1283-1294` and `finance.cashCents` is refreshed at `:1296-1302`. [[lat.md/machinery-labor#Machinery wear]]
- A second, legacy stony-root-crop posting exists at `:1252-1282` using `stoneDamageProbability` and the dedicated `stones.damage` RNG stream. Both are real ledger entries, not notices.
- `stoneLoad` is seeded (`src/farmbench/engine/scenario.ts:442-445`), so rock events genuinely occur in a standard run.

## What is broken or missing for an AI agent

- **F-02:** no tool writes `rockTrapEngaged` or `machine.rockTrap.engaged`; a `src/farmbench/tools/**` search finds none and `input-schema-fallbacks.json` has no `rockTrap` key. `trapEngaged` is permanently false, so untrapped damage is unavoidable.
- **F-03:** the deterministic 25,000 bill and the probabilistic `8_500 × stoneLoad` bill can both fire for potato/sugar-beet, so the published constant does not equal the realized repair cost; neither path calls `repairMachine`, `applyMachineWear` or `repairQuoteCents`, so machine condition is unchanged.
- The harvest result does not report `rockIngestionDamageCents`, only `rockIngestionDowntimeDays` (`crop-completion.ts:1157-1159`), so an agent cannot reconcile the debit from the tool response.

## How to fix

1. Add a paid `configure_machine action='set_rock_trap'` tool (or a `rockTrapEngaged` argument on harvest work orders) with fallback-schema keys, and echo the chosen state in `get_machinery_status`.
2. Collapse to one engine-derived repair quote, call the repair system so condition degrades, and return the settled amount in the harvest result. [[lat.md/tool-domains#Schema fallbacks]]
3. Add an exploit test that an engaged trap produces zero damage and zero downtime under the same seed.

## Evidence

`src/farmbench/engine/harvest.ts:274-301`; `src/farmbench/engine/crop-completion.ts:967-974,1157-1159,1252-1302`; `src/farmbench/engine/soil-grading.ts:185-188`; `src/farmbench/engine/scheduler/work-orders.ts:136`. [[lat.md/machinery-labor#Machinery wear]] Probe unavailable (shared-mount EIO).
