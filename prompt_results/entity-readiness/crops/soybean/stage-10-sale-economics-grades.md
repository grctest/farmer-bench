# Stage 10: Sale economics by quality grade — soybean

**Stage verdict: Fully functional.** 1150¢ spot and food-grade premium settle from persisted truth across every outlet.

Evidence classes: **source-verified** = direct read of current `src/` symbol; **committed-artifact** = dated repository artifact; **runtime-probed** = fixed-seed dispatcher probe (none were run); **historical** = prior-audit claim. All claims below are **source-verified** unless labelled otherwise.

## Evidence matrix

| Claim | Exact source symbol | Class | Result |
|---|---|---|---|
| Settled pricing | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents:205 / crop-quality.ts#specialtyCropEconomicsBand:1484` | source-verified | 1150¢ spot; food-grade spread with identity gates |
| Consumers | `src/farmbench/tools/registry/markets-tool-sell-spot.ts:522 / markets-specialty.ts:1299 / market-channels.ts:933` | source-verified | all outlets use the same settled price; caller price ignored |
| Identity gates | `src/farmbench/engine/specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS:638` | source-verified | protein/oil/identity threshold before premium |

## Complete end-to-end trace

- Settlement/durability: graded lot priced by `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents:205` and `src/farmbench/engine/elevator.ts#buildSettlementTicket:871` in `sell_spot`, `sell_product`, co-op/direct/food-hub and logistics outlets; balanced `postLedgerEntry` (`src/farmbench/engine/ledger.ts`); `scoreFarmRun` (`src/farmbench/engine/scoring.ts`) values inventory/receivables; `assertStateInvariants` runs in `runTick` (`src/farmbench/engine/tick.ts:102-104`).

## Findings at this stage

No defect.

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat needs a 730-day horizon for its `year_offset=1` harvest). Seeds 1-3 are referenced only via the committed baseline artifact and are not proof of entity profitability. No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime is **not re-probed**.
