# 59 Stage 5 — Compaction pricing

Gate verdict: **Partial** (source-verified). `compactionUplift` is a state increment, not a price — prompt framing correct; code comments disagree with code (finding C59-4).

| Tool/schema | Registration | Handler | Mutation | Night caller | State | Observation | Ledger/NAV | File:symbol | Class | Gate |
|---|---|---|---|---|---|---|---|---|---|---|
| (internal, via plant/till completions) implement weight (stamped>catalog>caller), tyre kPa, lane, saturation/WFPS | engine | `compactionUplift` capped 0.25, wet>0.85 WFPS, lane ×0.5 | `field.compaction += uplift (+0.15 if saturation>0.85)` plant; till: `relieved+uplift`, `deepCompaction` | completion + per-tick `tillagePolicySettlement` relief; year carry `deepCompactionCarryover` ×0.9 | `compaction`, `deepCompaction` | soil report deep-compaction disclosure | no cash in uplift; cost = operation fuel/wear settlement + yield drag | `engine/soil-grading.ts#compactionUplift:97,#compactionYieldFactor:222,#soilGradingQualityFactor:534`; `engine/crop-completion.ts:1147-1197`; `engine/crop-operations.ts:1687-1809` | source-verified | Partial |

Yield channel: `compactionYieldFactor` floors 0.75 (max −25%) inside `soilGradingQualityFactor` at harvest. Cost channel: fuel/wear posted by order completion (policy-scaled), mud multipliers under override (stage 2). No caller can set compaction directly except via effectData weight/pressure fallbacks when no stamped/catalog weight exists (`crop-completion.ts:1140-1146` — caller advisory only then).
