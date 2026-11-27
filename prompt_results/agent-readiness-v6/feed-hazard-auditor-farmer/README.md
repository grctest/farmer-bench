# Feed-hazard auditor farmer — agent-readiness audit (v6)

Overall verdict: **Partially functional**. Technical support: **partially functional** — hazard assessment, state-derived Night downgrades, drying/aeration and a quarantine/dispose workflow all exist, but the feed action does not refuse hazards and the feed-time mold label is caller-supplied. Economic viability: **Not verifiable** by source alone.

Evidence: **source-verified** from current `src/` reads on 2026-11-27; prior audits are **historical/committed-artifact** leads only. No operator-authorized fixed-seed dispatcher probe, `bun test`, check chain, or live provider was run — runtime behavior is **not re-probed**. Design context: 365-day horizon, four phases; no run seed/ruleset/opening scenario is claimed as evidence.

Scope: hazard screening, refusal, and recovery only. Ration optimization, breeding, health programmes and marketing are out of scope except where a hazard decision changes them.

## Stages
| # | Stage | File | Technical verdict |
|---|---|---|---|
| 1 | Orientation | stage-1-orientation.md | Partially functional |
| 2 | Triggering | stage-2-triggering.md | Not functional (refusal) |
| 3 | Health cuts | stage-3-health-cuts.md | Partially functional |
| 4 | Condition and mortality | stage-4-condition-and-mortality.md | Partially functional |
| 5 | Quarantine and replacement | stage-5-quarantine-and-replacement.md | Partially functional |
| 6 | Mycotoxin path | stage-6-mycotoxin-path.md | Partially functional |
| 7 | Profit and repeatability | stage-7-profit-and-repeatability.md | Not verifiable |

Supporting: findings-and-fixes.md, verification.md.

## Key current symbol owners
`feedHazardTrigger`/`feedHazardLotNotice`/`feedHazard` → `engine/livestock-depth.ts`; `assessFeedHazard` → `engine/livestock-ration.ts`; `feedHazardHealthFactor` → `engine/livestock-health.ts`; `reserveQualityReport`/`conditionDrift`/`dailyMortality` → `engine/livestock-reserves.ts`; `advanceHerdForTick` → `engine/livestock-tick.ts`; `mycotoxinRiskIndex`/`preSaleStorageRiskView`/`siloHeatingRisk` → `engine/drying.ts`; `advanceWetHoldingClocks` → `engine/storage-logistics.ts`; `failedStorageSpoilageFactor` → `engine/infrastructure-assets.ts`; quarantine workflow → `tools/livestock/registry-livestock-followups.ts#feedSafetyFollowup`.
