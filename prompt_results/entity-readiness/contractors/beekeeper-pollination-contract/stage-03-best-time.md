# Stage 3 - Best time to engage

Verdict: **Fully functional** for window mechanics (BEE-02: the quote is an upper bound).

## Evidence matrix

| Gate | Trace | Evidence |
|---|---|---|
| Bloom windows from crop state | start/end offsets from `gddTarget` vs `gddAccrued` and daily GDD; fallback nectar season | source-verified: `src/farmbench/tools/livestock/registry-apiary-contracts.ts:89-135` |
| Fallback nectar season | catalog `nectar_season_start_day/end_day` when no bloom window exists | source-verified: `registry-apiary-contracts.ts:136-205` |
| Offer start/end published | each offer carries `startDay`/`endDay`, `settlementRisk`, `requiredHives`, `acres` | source-verified: `registry-apiary-contracts.ts:108-135,170-205` |
| Cannot accept after bloom starts | `POLLINATION_WINDOW_ELAPSED` when the offer is observation-only or `startDay <= today` | source-verified: `registry-apiary-contracts.ts:410-430` |
| Bloom forecast visible before committing | the offer's start/end/risk string is returned by `offers` | source-verified: `registry-apiary-contracts.ts:236-260` |
| Accepted before bloom | invariant requires `acceptedDay < startDay` for the same year | source-verified: `src/farmbench/engine/state/invariants-livestock.ts:574-586` |
| Quoted fee is the settled amount | **no**: settlement discounts by coverage, forage, fallout and risk (BEE-02) | source-verified: `src/farmbench/engine/bees.ts:1740-1800` |
