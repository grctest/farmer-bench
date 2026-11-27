# Stage 7: Profit and repeatability — feed-hazard auditor farmer

Evidence: **source-verified** from current `src/` reads on 2026-11-27; prior audits are **historical/committed-artifact** leads only. No operator-authorized fixed-seed dispatcher probe, `bun test`, check chain, or live provider was run — runtime behavior is **not re-probed**. Design context: 365-day horizon, four phases; no run seed/ruleset/opening scenario is claimed as evidence.

## Verdict
Technical support: **Partially repeatable** — hazards and mitigations persist across ticks; a second feeding cycle is mechanically possible. Economic viability: **Not verifiable** (no fixed-seed comparison).

## Evidence matrix
| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Avoided-loss economics modeled | hazard penalties/milk dump `registry-livestock.ts:678-687`, Night shrink `market-system.ts:362-420` | source-verified | mechanics only |
| Disposal/mitigation cost posts | `feedSafetyFollowup` dispose `:1229-1240`; `dryBatch`/`aerateStorage` `storage.ts:1519-1523` | source-verified | pass |
| Repeat cycle guard paths | quantity/lot/component guards `registry-livestock.ts:440-449,607-623`; quarantine gate `:428-438` | source-verified | pass |
| Fixed-seed 365-day path | no probe performed | not re-probed | cannot claim |
| Seed-1 profitability | not used as proof | historical | cannot claim |

## Complete trace
- **Persistence**: state-derived lot truth consumed by feed, Night and sale; rejection paths return original state (non-destructive).
- **Invariants/NAV**: `assertStateInvariants`, `scoreFarmRun`.
- **Economics**: costs are real (feed debit, disposal value debit, drying cost); avoided losses require a run to quantify.
