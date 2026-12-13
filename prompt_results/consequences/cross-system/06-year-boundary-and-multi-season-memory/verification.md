# Verification

## Method

Source-only audit of `/workspace/farmer-bench` (git HEAD `688b1b415`). No test, lint, typecheck, `lat check`, dispatcher probe or provider was run.

## Authorized probe evidence

None. Runtime behaviour is **not re-probed**.

## Source-derived checks

| Check | Method | Result |
|---|---|---|
| Carryover anchors exist | `grep` for each named symbol | All present: `runTick`, `CANONICAL_SYSTEM_ORDER`, `endPhase`, `createStandardSystems`, `SEASON_HORIZON_DAYS`, `advanceWeedSeedbank`, `decayHerbicideCarryover`, `projectWeedSeedbank`, `compactionUplift`, `deepCompactionCarryover`, `DEEP_COMPACTION_CARRYOVER_ID`, `DEEP_COMPACTION_ENABLING_TOOL`, `COMPACTION_PROJECTION_ID`, `limeStalenessYieldFactor`, `soilMemoryYieldFactor`, `ROTATION_INTERVAL_YEARS`, `refinedRotationQualityFactor`, `advanceStoredCropQuality`, `PERENNIAL_PROFILES`, `establishBlock`, `recordBlockYield`, `harvestBlock`, `perennialBlockFactor`, `perennialBlockAlerts`, `postUncoveredObligation`, `upcomingObligationItems`, `applyOverdraftDistress`, `settleDueCollections`, `buyerStandingKey`, `adjustNeighbourStanding`, `communityStandingMultiplier`, `terminalSettlementPayout`, `navFor`, `terminalNavCents`, `perennialPaybackAlerts`, `deepCompactionCarryoverAlerts`, `settlementSweepsNight`, `assertFrostHarvestGateParity`, `frostHarvestGateForField` |
| Deep-compaction writer | `grep deepCompaction` across `src/` | Only tillage writes; no year-boundary writer of the carried factor (F1) |
| Alert labelling | read `observe-alerts.ts:2570-2605` | `basis: 'persisted-state'`, `settlementInput: true` on the computed factor (F1) |
| Notice year fallbacks | read `observe-alerts.ts:348,356`, `compliance.ts:892`, `community.ts:1278`, `insurance-engine.ts:1002` | Inconsistent defaults (F3) |
| Rotation window | read `field-history.ts:48`, `ROTATION_INTERVAL_YEARS` | History capped at 4 seasons; max interval 3 → sufficient |
| Disease countdown | read `livestock-disease.ts:212,256-258` | One decrement per pass; clear at ≤0 (F2 auditability) |
| Ledger once/balanced | read `ledger.ts:147-260` | Closed-period throw, balance, monotone ids, `onceKey` |
| Snapshot digest | read `snapshot-storage.ts:62,328-345` | Write hashes; read recomputes and rejects mismatch |
| NAV basis | read `state/nav.ts:navFor,terminalNavCents` | Basis-tagged holding vs forced |
| Implementation-map docs | directory listing | Four named documents absent |

## Replay and year-boundary assertions (source-derived, not executed)

- 730 days: all carryover fields use absolute ordinals, bounded counters or append-only history; no replay run.
- Seeds 2/3: deterministic ordering and seeded draws; no replay run.
- Day-365 boundary: no silent reset found in source; `HerdDiseaseState.daysRemaining` and notice-year fallbacks are the two auditability caveats.
- `realism_v1` zone/grid history was not exercised.

## Explicit non-re-probed statements

- No tool, dispatcher call or provider call was made.
- No test/lint/typecheck/`lat check` was run (batch rules).
- F1–F3 are static findings; runtime impact is inferred.
- Economic results are source conclusions, not measured runs.
