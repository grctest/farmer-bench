# Stage 4 — Honey taint

**Prompt requirement:** does smoke affect `honeyGrade` or honey lots, or is taint absent from apiary quality?

## What works

- Taint is live and consequential: `settleApiaryWinterAndStorage` adds `smokeHoneyTaintRisk(smokeIndex, 1)` percent whenever `smokeIndex >= SMOKE_TAINT_ONSET_INDEX (55)`, capped at 100, and applies a small health debit proportional to index above onset (`src/farmbench/engine/bees-winter-storage.ts:87-100`; `apiary-quality.ts:45-46,72-85`). With 182 seed-1 days ≥55, taint rises quickly.
- `honeyGrade` downgrades tainted honey: any taint >0 moves A→B, >8 moves A/B→C, ≥25 forces `processing`, and `priceMultiplier` drops from 1.0 to 0.4 (`apiary-quality.ts:141-174`). `apiaryStorageQuality` combines taint with storage climate and persists the worst grade (`apiary-quality.ts:298-352`; `bees.ts:1116-1165` sets `honeyGrade`/`storedGrade`).
- Grade reaches NAV (`scoring.ts:226-234,343-349`) and sale prices (`market-sale-paths.ts#qualityAdjustedPriceCents`; [[lat.md/enterprise-economics#Chains and sale paths]]). `manage_bees grade` derives grade from state including taint (`registry-livestock-bees-actions.ts:1166-1205`).
- Observation surfaces `smokeTaintPct`, `storedGrade` and `storageLossPct` (`observe-views.ts:1464-1478`), and `apiary:smoke` alerts fire at onset (`bees.ts:646-654`).

## What is broken / missing for an AI agent

- **Taint is irreversible and has no mitigation lever.** `manageBeesStorage` accepts a caller-supplied `smokeTaintPct` defaulting to the colony's current value and never reduces it (`src/farmbench/tools/livestock/registry-livestock-bees-storage.ts:22-65`); it sets `storedGrade` from that tainted value. The tick then re-derives `storedGrade` from the accumulated taint every phase (`bees.ts:1163-1165`), overwriting any tool-set grade. Cool/dry storage cannot clean smoke-tainted honey in this model.
- Taint accumulates from the exogenous daily index regardless of whether the agent harvests, covers supers or curtails work — the persona's "keep honey untainted" goal is unachievable on seed 1.
- `honeyGradeFromHiveState` and `manage_bees grade` correctly reflect taint, but `get_apiary_quality`'s fallback grade path (`foundation.ts:541-548`) omits `smokeTaintPct`, so the quality tool can report a better grade than the tick/observation for the same colony.

## How to fix

1. Add a real mitigation: e.g. `manage_bees harvest` before a smoke day removes exposed supers, `manage_bees storage` with cool/dry conditions decays `smokeTaintPct` over time, or a paid `cover_supers` action that blocks accumulation for a window.
2. Make the grade tool's fallback use `smokeTaintPct` from state so all reads agree.
3. Add a seed-1 counterfactual: smoke-aware management keeps a materially higher fraction of grade-A honey and higher NAV than neglect.
