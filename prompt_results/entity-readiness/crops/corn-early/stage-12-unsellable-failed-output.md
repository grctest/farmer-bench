# Stage 12: Unsellable and failed output — corn early hybrid

**Stage verdict: Fully functional.** Inherited gates, contract fallback and invariants prevent a rejected lot becoming cash.

Evidence classes: **source-verified** = direct read of current `src/` symbol; **committed-artifact** = dated repository artifact; **runtime-probed** = fixed-seed dispatcher probe (none were run); **historical** = prior-audit claim. All claims below are **source-verified** unless labelled otherwise.

## Evidence matrix

| Claim | Exact source symbol | Class | Result |
|---|---|---|---|
| Fallback | `src/farmbench/engine/timing-curves.ts#CONTRACT_FALLBACK_FACTOR:1036 / drying.ts#mycotoxinRiskIndex:751` | source-verified | 0.8× fallback; sample grade at index 50 |
| IP gates | `src/farmbench/engine/specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS:638` | source-verified | off-type/cleanout failure drops the IP contract |
| Non-RMA gap | `src/farmbench/engine/calibrated-finance.ts:148-160` | source-verified | code HAS a provisional RMA profile, so prevented-planting coverage exists (see CE-03) |

## Complete end-to-end trace

- Fallback/failure: `src/farmbench/engine/timing-curves.ts#contractSettlementMode:1027`, `#CONTRACT_FALLBACK_FACTOR:0.8` (`:1036`), severity gates in `src/farmbench/engine/harvest.ts` and `src/farmbench/engine/crop-quality.ts`; rejected work rolls back and `assertStateInvariants` prevents a graded lot being sold twice.

## Findings at this stage

No cash-mint path; the documented non-RMA status is inaccurate (CE-03).

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat needs a 730-day horizon for its `year_offset=1` harvest). Seeds 1-3 are referenced only via the committed baseline artifact and are not proof of entity profitability. No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime is **not re-probed**.
