# Stage 12: Unsellable and failed output — corn (field)

**Stage verdict: Fully functional.** Fallbacks, severity gates and invariants prevent a rejected lot becoming cash or a graded lot selling twice.

Evidence classes: **source-verified** = direct read of current `src/` symbol; **committed-artifact** = dated repository artifact; **runtime-probed** = fixed-seed dispatcher probe (none were run); **historical** = prior-audit claim. All claims below are **source-verified** unless labelled otherwise.

## Evidence matrix

| Claim | Exact source symbol | Class | Result |
|---|---|---|---|
| Contract fallback | `src/farmbench/engine/timing-curves.ts#contractSettlementMode:1027/#CONTRACT_FALLBACK_FACTOR:1036` | source-verified | 0.8× spot/feed fallback when no buyer signed |
| Quality gates | `src/farmbench/engine/drying.ts#mycotoxinRiskIndex:751 / crop-quality.ts#grainGradeAfterStorageDays:1863` | source-verified | index near 50 → sample grade at every grain outlet |
| Invariants | `src/farmbench/engine/state/invariants.ts / invariants-extra.ts` | source-verified | no double sale, no cash mint from a rejected lot |

## Complete end-to-end trace

- Fallback/failure: `src/farmbench/engine/timing-curves.ts#contractSettlementMode:1027`, `#CONTRACT_FALLBACK_FACTOR:0.8` (`:1036`), severity gates in `src/farmbench/engine/harvest.ts` and `src/farmbench/engine/crop-quality.ts`; rejected work rolls back and `assertStateInvariants` prevents a graded lot being sold twice.

## Findings at this stage

The storage-flag gap (CR-01) softens, but does not create, the spoilage fallback.

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat needs a 730-day horizon for its `year_offset=1` harvest). Seeds 1-3 are referenced only via the committed baseline artifact and are not proof of entity profitability. No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime is **not re-probed**.
