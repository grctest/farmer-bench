# Verification — laying hen (current-source re-audit, 2026-11-28)

Seed/ruleset/scenario/horizon: not pinned by a runtime run. A fixed-seed dispatcher probe was **not** performed (no explicit operator authorization); all stage verdicts are **source-verified**. `bun test`, `lat check` and the full check chain were not run, per prompt §2.

Method: `TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → `invokeTool` → handler → engine mutation → Night/tick → observation → ledger/scoring → invariants; caller search for every named helper.

## Evidence matrix

| Claim | Evidence class | Source symbol | Result |
|---|---|---|---|
| `layer` resolves; 1,500 cap enforced live | source-verified | `catalog/animals.ts#parseAnimalCatalog`, `registry-livestock-sales.ts:1316`, `livestock-constants.ts:50` | pass |
| 60-hen starter is published convention | source-verified | `tools/livestock/livestock.ts:50`, `animals.json:8` | pass (now-fixed) |
| Range 1.12 premium; housed eggs lower | source-verified | `housing.ts#eggPremiumMultiplierFor`, registry sales | pass |
| `evaluateRation` / switch penalty / heat intake | source-verified | `livestock-ration.ts#SPECIES_RATIONS`, `#rationSwitchPenalty`, `livestock-tick.ts:236` | pass |
| 21-day incubation; photoperiod/molt/forced molt | source-verified | `poultry.ts:26,397,475`, `registry/poultry.ts:217-249` | pass |
| `collect_eggs` chore live, claim-once | source-verified | `species-husbandry.ts:65,115,233` | pass (now-fixed) |
| HPAI depopulation/zone/indemnity | source-verified | `livestock-disease.ts:27,35-38`, `livestock-reportable.ts:134-137,229-240` | operator-only (L-F1) |
| Observation egg figure = catalog constant | source-verified | `livestock-depth.ts:428-463`, `observe-alerts.ts:2166` | partial (L-F2) |
| `survivorsAfterDays` advisory | source-verified | `calibrated-livestock.ts:105-114`, `livestock.ts:8` | advisory (L-F4) |
| Ledger/NAV/invariants survive a tick | source-verified | `ledger.ts#postLedgerEntry`, `scoring.ts#computeNav:757`, `state/invariants.ts#assertStateInvariants` | pass (source) |

## What source cannot prove

Dispatcher reachability, idempotency, a `--seed 1` 365-day success, or flock profitability. Source arithmetic does prove the 45-day molt recovery and 126-day market curve fit the 365-day horizon. Committed artifacts (dated probe outputs, reference baselines) are **committed-artifact** only and were not used for current status.
