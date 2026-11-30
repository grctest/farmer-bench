# Findings and fixes — the NPC-competitor benchmark farmer (renewed analysis, 2026-11-30 current-source trace)

Audit control: seed **1** (recorded, **not executed**); ruleset `standard`; opening scenario `standard`; horizon 365 days / 1460 ticks. No runtime provider, dispatcher probe, or `bun test` run. All claims **source-verified** against current `src/farmbench`; catalog/reference artifacts are labelled **committed-artifact**. Regression scenarios are proposed, not executed. No fix was applied.

## Resolved since the prior audit

- **F109-01 (was High) — RESOLVED.** `shareArenaCapacity` (`runner/competitors.ts:226`) now has a live caller in `tools/registry/advanced-systems.ts:2053`, where `contractorSharePct = summary.contractorSource === 'npc_arena' ? sharedCapacity.farmContractorSharePct : 100` scales the published `remainingCapacityPct` and `quotedRateCents`. NPC contractor-capacity contention is applied to the live read, not only validity evidence. The dated "only caller is validity/competitors.ts" premise is stale.
- **Resolved:** live tick wired into dispatcher/facade; elevator-slot contention enforced in delivery gates (`competitorQueueBuForDay`); relative rank kept out of official score.

## Still open

### F109-02 — Medium — two DAILY_RETURN_BPS tables can drift

**source-verified.** `DAILY_RETURN_BPS` exists in both `engine/competitor-arena.ts:40` (2/3/5) and `runner/competitors.ts:21` (1/2/4) (verified). Live run state uses the engine table while fairness evidence (`validity/competitors.ts`) uses the runner table, so published standing/rank can drift from the run.

**Fix (exact symbol):** make one table canonical (export from `src/farmbench/engine/competitor-arena.ts#DAILY_RETURN_BPS`) and import it in `src/farmbench/runner/competitors.ts`, or have validity evidence read the live arena state.

**Positive regression:** same seed/catalog/day; assert evidence NAV path equals the live arena NAV path; **Negative regression:** change only one table; assert a drift-detection check fails.

