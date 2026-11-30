# Stage 5 — Health and biosecurity (honey bees, rerun3)

Verified current: varroa growth/treatment/withdrawal, queen failure/requeen recovery and baseline mortality advance from persisted state; treatment inside withdrawal blocks honey sale. Verdict: mostly functional.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Varroa clock | `bees.ts#updateColony`, `bees-mite-constants.ts`, peak day 190 | source-verified | pass |
| Treatment / withdrawal | `bees.ts` treatment state, `honeyWithdrawalUntilTick`, `livestock-health.ts#withdrawalTicksRemaining` | source-verified | pass |
| Queen failure / requeen | `bees.ts#updateColony`, `apiary-gates.ts#SPLIT_RECOVERY_DAYS=25` | source-verified | pass |
| No self-report of mites/queen | risk reads persisted colony state | source-verified | pass |

## Full trace

- **Tool/action:** `manage_bees action:treat/requeen/mite_check`.
- **Handler:** treats from persisted colony state; writes withdrawal deadline.
- **Night:** `updateColony` advances mites/queen/mortality.
- **Sale gate:** `honeyWithdrawalUntilTick` blocks honey lot.

## Findings / now-fixed

- No current finding at this stage.

## Renewal (current source, 2026-11-30)

**Stage 5 — Health and biosecurity (honey bees, rerun3)** is **mostly functional** against current source. Live symbols for this path include `bees.ts`, `apiary-quality.ts#driftExposureForPlacement/#extractionLabour/#honeyGrade`, `apiary-gates.ts#splitGate`, `certifications.ts#POLLINATOR_LOW_DRIFT_MIN_BUFFER_M`, `manage_bees`, `assertApiaryContracts`, `buildObservation`, `assertStateInvariants`. Mostly functional: HB-01 leaves paid bee chores with no qualified-worker binding. Evidence is **source-verified** by direct reads; no runtime provider, dispatcher probe or full test suite was run, so no `runtime-probed` claim is made.
