# Stage 12: Unsellable and failed output — winter wheat

**Stage verdict: Fully functional.** 16% gate, sprout/DON sample grade, contract fallback and invariants prevent cash minting.

Evidence classes: **source-verified** = direct read of current `src/` symbol; **committed-artifact** = dated repository artifact; **runtime-probed** = fixed-seed dispatcher probe (none were run); **historical** = prior-audit claim. All claims below are **source-verified** unless labelled otherwise.

## Evidence matrix

| Claim | Exact source symbol | Class | Result |
|---|---|---|---|
| Fallback | `src/farmbench/engine/timing-curves.ts#CONTRACT_FALLBACK_FACTOR:1036 / drying.ts#mycotoxinRiskIndex:751` | source-verified | 0.8x fallback; sample grade at index 50 |
| Un-vernalized stand | `src/farmbench/engine/crop-quality.ts / crop-completion.ts` | source-verified | a stand that never matures produces no grain or straw lot |
| Invariants | `src/farmbench/engine/state/invariants.ts` | source-verified | no phantom lot across the year boundary |

## Complete end-to-end trace

- Fallback/failure: `src/farmbench/engine/timing-curves.ts#contractSettlementMode:1027`, `#CONTRACT_FALLBACK_FACTOR:0.8` (`:1036`), severity gates in `src/farmbench/engine/harvest.ts` and `src/farmbench/engine/crop-quality.ts`; rejected work rolls back and `assertStateInvariants` prevents a graded lot being sold twice.

## Findings at this stage

No cash-mint path.

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat needs a 730-day horizon for its `year_offset=1` harvest). Seeds 1-3 are referenced only via the committed baseline artifact and are not proof of entity profitability. No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime is **not re-probed**.
