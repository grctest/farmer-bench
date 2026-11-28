# Stage 10: Sale economics by quality grade — corn early hybrid

**Stage verdict: Fully functional.** IP spread aliases from corn and every outlet pays settled truth; the -4% seed cost is upfront.

Evidence classes: **source-verified** = direct read of current `src/` symbol; **committed-artifact** = dated repository artifact; **runtime-probed** = fixed-seed dispatcher probe (none were run); **historical** = prior-audit claim. All claims below are **source-verified** unless labelled otherwise.

## Evidence matrix

| Claim | Exact source symbol | Class | Result |
|---|---|---|---|
| Settled pricing | `src/farmbench/engine/crop-quality.ts#specialtyCropEconomicsBand:1484 / market-sale-paths.ts#settledLotPriceCents:205` | source-verified | 460¢ spot; ~+50¢ IP spread; 2% off-type tolerance |
| Consumers | `src/farmbench/tools/registry/markets-tool-sell-spot.ts:522 / markets-specialty.ts:1299 / market-channels.ts:933` | source-verified | all outlets use the same settled price |
| Trait economics | `src/farmbench/engine/varieties.ts:42-51` | source-verified | seed cost 9408 vs 9800 (-4%), yield 0.96 and disease 0.55 flow into the realised lot |

## Complete end-to-end trace

- Settlement/durability: graded lot priced by `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents:205` and `src/farmbench/engine/elevator.ts#buildSettlementTicket:871` in `sell_spot`, `sell_product`, co-op/direct/food-hub and logistics outlets; balanced `postLedgerEntry` (`src/farmbench/engine/ledger.ts`); `scoreFarmRun` (`src/farmbench/engine/scoring.ts`) values inventory/receivables; `assertStateInvariants` runs in `runTick` (`src/farmbench/engine/tick.ts:102-104`).

## Findings at this stage

No defect.

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat needs a 730-day horizon for its `year_offset=1` harvest). Seeds 1-3 are referenced only via the committed baseline artifact and are not proof of entity profitability. No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime is **not re-probed**.
