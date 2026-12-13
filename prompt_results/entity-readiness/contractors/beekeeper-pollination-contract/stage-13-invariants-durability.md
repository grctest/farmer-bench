# Stage 13 - Invariants, guard paths and 365-day durability

Verdict: **Partially functional** (BEE-04: cross-year reservation; terminal-state durability not established).

## Evidence matrix

| Gate | Trace | Evidence |
|---|---|---|
| Invariants after acceptance | `assertApiaryContracts` checks ids, dates, colony liveness, acceptance before start, status and settlement kind | source-verified: `src/farmbench/engine/state/invariants-livestock.ts:557-620` |
| Invariants after `runTick` | included in `assertStateInvariants` | source-verified: `src/farmbench/engine/state/invariants.ts:156-160` |
| Across the year boundary | `yearIndex`, `acceptedYearIndex` persisted and validated | source-verified: `invariants-livestock.ts:574-586` |
| Over-capacity fails safely | `OVER_CAPACITY`, no state change | source-verified: `src/farmbench/tools/livestock/registry-apiary-contracts.ts:438-443` |
| Duplicate year fails safely | `DUPLICATE_YEAR`, no second deposit | source-verified: `registry-apiary-contracts.ts:452-470` |
| Insufficient colonies fails safely | `NO_LIVING_COLONIES` | source-verified: `registry-apiary-contracts.ts:438-447` |
| Wrong phase fails safely | dispatcher phase lock on `manage_bees` | source-verified: `lat.md/tool-domains.md:15`; registry phase metadata |
| Cross-year colony reservation | a next-year contract reserves colonies immediately (BEE-04) | source-verified: `src/farmbench/engine/bees.ts:778-792` |
| 365-day terminal state | not established: no run executed | runtime-probed: none |
| Money mint | none found: every cash leg has a matching once-key and a reversal on cancel | source-verified: `registry-apiary-contracts.ts:461-560`; `bees.ts:1880-1910` |
