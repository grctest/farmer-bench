# Stage 2 — Prevention (biosecurity)

**Stage verdict:** Partially functional.

**Scope:** `husbandry_task task=vaccinate`, `schedule_health_programme`/`run_herd_diagnostic`, `manage_predation` register/install/hygiene/dispose; vaccine efficacy, barn hygiene, disposal method and predation introduction multipliers into disease risk.

## Evidence chain

| Link | Current symbol / entry | Evidence | Notes |
|---|---|---|---|
| Registry + phase | `src/farmbench/tools/registry/animal-care.ts#animalCareToolEntries`, `src/farmbench/tools/registry/herd-health.ts#herdHealthToolEntries`, `src/farmbench/tools/registry/predation.ts#predationToolEntries`, `src/farmbench/tools/livestock/livestock.ts#livestockToolEntries` | source-verified | M/A/E. |
| Provider schema / aliases | `src/farmbench/tools/input-schema-fallbacks.ts` (`task`, `pathogen`, `action`) | source-verified | Keys exposed. |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool` | source-verified | Routes to husbandry/predation handlers. |
| Handler | `src/farmbench/tools/registry/animal-care.ts` (286–337), `src/farmbench/tools/registry/predation.ts` | source-verified | Vaccinate uses cold-chain efficacy. |
| Engine mutation | `src/farmbench/engine/livestock-disease.ts#vaccinateHerd`, `#vaccinationCoverageFor` (42–66), `src/farmbench/engine/predation.ts#predationIntroductionMultiplier`, `#checkBarnHygiene`, `#installPredatorControl`, `#chooseDisposalMethod` | source-verified | Coverage now pathogen- and expiry-aware. |
| Scheduler / Night caller | `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick`, `src/farmbench/engine/predation.ts#advancePredationNight` | source-verified | Disease/predation Night passes. |
| Persisted state / invariants | `src/farmbench/engine/state/invariants-livestock.ts#assertPredationState`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | source-verified | Records bounded. |
| Observation | `src/farmbench/engine/observe-alerts.ts#herdDecisionProjection` (1364) | source-verified | Welfare/nutrition read. |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry` | source-verified | Vaccine/predation costs post. |

## Positive path

`vaccinationCoverageFor` now skips records for a non-matching pathogen and expired doses and scales by `efficacy` (livestock-disease.ts:42–66), closing the v4 count-only gap; `husbandry_task vaccinate` writes a record with cold-chain efficacy and `manage_predation` posts real costs.

## Negative / guard path

The `manage_livestock` tool description (livestock.ts:15–17) enumerates `inspect/feed/water/collect/treat/sell/movement/report_disease/standstill_status/depopulate/minerals/colostrum/breed/reserves/growth_curve` but omits `vaccinate`, and `LIVESTOCK_ACTION_HANDLERS` (registry-livestock.ts:1576–1583) has no such action; vaccination is reachable only through `husbandry_task` or a health diagnostic, so an agent following the advertised action list will not find it.

## Findings

- BS-03 (Low): `manage_livestock` vaccinate action not advertised — [findings-and-fixes.md](findings-and-fixes.md).
