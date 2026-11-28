# Stage 4: Worst time to engage and lag consequences — market analyst

**Stage verdict: Fully functional.** Requests cannot be backdated and a stale or low-accuracy report cannot mint guaranteed profit.

Evidence classes: **source-verified** = direct read of current `src/` symbol; **committed-artifact** = dated repository artifact; **runtime-probed** = fixed-seed dispatcher probe (none were run); **historical** = prior-audit claim. All claims below are **source-verified** unless labelled otherwise.

## Evidence matrix

| Claim | Exact source symbol | Class | Result |
|---|---|---|---|
| No backdating | `src/farmbench/tools/registry/info-advice.ts:496-500` | source-verified | `observedAt` is current day; `provisionalLabelDay` only labels the lag, truth is never backdated |
| Stale signal rejection | `src/farmbench/engine/market-advice.ts#adviceSaleDecision:399-423` | source-verified | unknown → `UNKNOWN_ID`, expired → `STALE_ADVICE` |
| Bounded adjustment | `src/farmbench/engine/market-advice.ts:68,449-455` | source-verified | `ADVICE_SALE_PRICE_CAP_BPS=100` clamps drift to ±1% |

## Complete end-to-end trace

- Handler gates: topic validation → `INVALID_TOPIC` (`:296-312`), `adviceSource` unknown → `UNKNOWN_ID` (`:351-360`), dedupe by `adviceRequestKeys` → `DUPLICATE_ADVICE_REQUEST` (`:367-376`), cash gate → `INSUFFICIENT_FUNDS` (`:377-386`), 16-hour owner gate → `NO_OPERATOR` (`:387-398`); all codes registered in `src/farmbench/tools/tool-codes.ts`.
- Observation is built from current-day truth and explicitly `decisionUsable:false` (`:493-600`); only the due-day signal can settle (market-advice.ts:317-397).
- A sale after expiry is rejected before any ledger posting (`markets-tool-sell-spot.ts:130-147`).

## Findings at this stage

No defect; a late request buys a memo plus a capped signal, not guaranteed profit.

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat needs a 730-day horizon for its `year_offset=1` harvest). Seeds 1-3 are referenced only via the committed baseline artifact and are not proof of entity profitability. No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime is **not re-probed**.
