# Stage 7: Failure modes and recovery — neighbour coffee

**Stage verdict: Fully functional.** All five enumerated failure modes are specific, non-destructive and recoverable.

Evidence classes: **source-verified** = direct read of current `src/` symbol; **committed-artifact** = dated repository artifact; **runtime-probed** = fixed-seed dispatcher probe (none were run); **historical** = prior-audit claim. All claims below are **source-verified** unless labelled otherwise.

## Evidence matrix

| Claim | Exact source symbol | Class | Result |
|---|---|---|---|
| Unknown source | `src/farmbench/tools/registry/info-advice.ts:351-360` | source-verified | `UNKNOWN_ID` with `available` list; state unchanged |
| Forged accuracy | `src/farmbench/engine/info-network.ts#adviceObservation:315-354` | source-verified | no accuracy argument in schema; table value authoritative |
| Negative hours | `src/farmbench/engine/market-advice.ts#chargeAdviceHours:153-156` | source-verified | negative/NaN hours throw `RangeError`; source 0.25 fixed |
| Duplicate read | `src/farmbench/tools/registry/info-advice.ts:367-376` | source-verified | `DUPLICATE_ADVICE_REQUEST`, no charge |
| Stale-lag action | `src/farmbench/engine/market-advice.ts:419-421` | source-verified | `STALE_ADVICE` before settlement |

## Complete end-to-end trace

- Handler gates: topic validation → `INVALID_TOPIC` (`:296-312`), `adviceSource` unknown → `UNKNOWN_ID` (`:351-360`), dedupe by `adviceRequestKeys` → `DUPLICATE_ADVICE_REQUEST` (`:367-376`), cash gate → `INSUFFICIENT_FUNDS` (`:377-386`), 16-hour owner gate → `NO_OPERATOR` (`:387-398`); all codes registered in `src/farmbench/tools/tool-codes.ts`.
- Every guard returns unchanged `state` with a specific `code`.

## Findings at this stage

No defect.

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat needs a 730-day horizon for its `year_offset=1` harvest). Seeds 1-3 are referenced only via the committed baseline artifact and are not proof of entity profitability. No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime is **not re-probed**.
