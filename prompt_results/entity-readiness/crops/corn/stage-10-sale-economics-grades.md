# Stage 10: Sale economics by quality grade — corn (field)

**Stage verdict: Fully functional.** Every outlet pays the same settled truth; a caller price cannot override the grade.

Evidence classes: **source-verified** = direct read of current `src/` symbol; **committed-artifact** = dated repository artifact; **runtime-probed** = fixed-seed dispatcher probe (none were run); **historical** = prior-audit claim. All claims below are **source-verified** unless labelled otherwise.

## Evidence matrix

| Claim | Exact source symbol | Class | Result |
|---|---|---|---|
| Settled pricing | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents:205 / grade-discounts.ts#GRADE_DISCOUNTS` | source-verified | 460¢ spot; grades and moisture dockage applied by all outlets |
| Consumers | `src/farmbench/tools/registry/markets-tool-sell-spot.ts:522 / markets-specialty.ts:1299 / market-channels.ts:933 / logistics.ts:1627` | source-verified | sell_spot, sell_product, co-op/direct/food_hub and logistics all call `settledLotPriceCents` |
| Standing | `src/farmbench/engine/reputation.ts / negotiation.ts#counterpartyKind` | source-verified | buyer standing moves price/terms by published bands |

## Complete end-to-end trace

- Settlement/durability: graded lot priced by `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents:205` and `src/farmbench/engine/elevator.ts#buildSettlementTicket:871` in `sell_spot`, `sell_product`, co-op/direct/food-hub and logistics outlets; balanced `postLedgerEntry` (`src/farmbench/engine/ledger.ts`); `scoreFarmRun` (`src/farmbench/engine/scoring.ts`) values inventory/receivables; `assertStateInvariants` runs in `runTick` (`src/farmbench/engine/tick.ts:102-104`).
- `scheduleHaul:true` and the `sell_product` redirect both settle the graded lot through the same path.

## Findings at this stage

No defect.

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat needs a 730-day horizon for its `year_offset=1` harvest). Seeds 1-3 are referenced only via the committed baseline artifact and are not proof of entity profitability. No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime is **not re-probed**.
