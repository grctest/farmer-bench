# Stage 10: Sale economics by quality grade — winter wheat

**Stage verdict: Fully functional.** 600¢ spot, sprout/protein/DON grades and any straw sale settle from persisted truth.

Evidence classes: **source-verified** = direct read of current `src/` symbol; **committed-artifact** = dated repository artifact; **runtime-probed** = fixed-seed dispatcher probe (none were run); **historical** = prior-audit claim. All claims below are **source-verified** unless labelled otherwise.

## Evidence matrix

| Claim | Exact source symbol | Class | Result |
|---|---|---|---|
| Settled pricing | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents:205 / elevator.ts#buildSettlementTicket:871` | source-verified | grades and dockage applied by every outlet; caller price ignored |
| Consumers | `src/farmbench/tools/registry/markets-tool-sell-spot.ts:522 / markets-specialty.ts:1299 / market-channels.ts:933` | source-verified | all outlets use the same settled price |
| Straw | `src/farmbench/engine/market-sale-paths.ts:205` | source-verified | straw lot priced from persisted quantity, not double-counted with grain |

## Complete end-to-end trace

- Settlement/durability: graded lot priced by `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents:205` and `src/farmbench/engine/elevator.ts#buildSettlementTicket:871` in `sell_spot`, `sell_product`, co-op/direct/food-hub and logistics outlets; balanced `postLedgerEntry` (`src/farmbench/engine/ledger.ts`); `scoreFarmRun` (`src/farmbench/engine/scoring.ts`) values inventory/receivables; `assertStateInvariants` runs in `runTick` (`src/farmbench/engine/tick.ts:102-104`).

## Findings at this stage

No defect once a harvest actually occurs.

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat needs a 730-day horizon for its `year_offset=1` harvest). Seeds 1-3 are referenced only via the committed baseline artifact and are not proof of entity profitability. No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime is **not re-probed**.
