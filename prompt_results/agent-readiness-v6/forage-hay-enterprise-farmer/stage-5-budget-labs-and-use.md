# Stage 5 — Budget, labs, and use

Stage verdict: **Fully functional**. Seed 1 (header only, not executed), `standard` ruleset, default opening, 365-day horizon. Evidence: **source-verified**.

## Scope

`manage_forage action=budget`, `manage_forage action=test`, `forageCoverDays`, and optional `mix_tmr`/`manage_livestock action=feed`: delayed RFV result, inventory revaluation, feed consumption, and budget effects without a second feed ledger.

## Evidence chain

| Link | Current source | Observation |
|---|---|---|
| Registry entry + phase | `src/farmbench/tools/registry-work-order-forage.ts#forageToolEntries` (`budget`, `test`) | one `manage_forage` registration |
| Provider schema / fallback / aliases | `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` | `targetHeadDays`, `lotId/lot_id`, `note/budget` admitted |
| Dispatcher validation | `src/farmbench/runner/tool-validation.ts#validateToolArgs` | typed validation |
| Handler | `budget`/`test` cases | call `setForageBudget`/`testForageLot`; test returns only `{id}` |
| Engine mutation | `src/farmbench/engine/forage.ts#setForageBudget`, `#forageCoverDays`, `#testForageLot`, `src/farmbench/engine/forage-constants.ts#FORAGE_TEST_TURNAROUND_DAYS`, `src/farmbench/engine/livestock-nutrition.ts#dailyForageAllowanceKgPerHead` | paid test scheduled, budget recorded, revaluation at Night |
| Scheduler / Night caller | `src/farmbench/engine/forage.ts#advanceForageNight` via `src/farmbench/engine/labor-system.ts#runNightDomainPasses` | resolves lab results after 3-day turnaround |
| Persisted state / invariants | `src/farmbench/engine/state/invariants-extra.ts#assertForageState`, `MAX_FORAGE_TESTS = 24` | bounded tests |
| Observation | `manage_forage status` `pendingTests`, `testedRfv`, `coverDays`, `budget` | results and budget visible |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#computeDetailedNav` | test cost posted; lot value revalued once |

## Positive path

`testForageLot` charges `FORAGE_TEST_COST_CENTS` and schedules a result at `clock + FORAGE_TEST_TURNAROUND_DAYS`; `advanceForageNight` resolves a seeded RFV and revalues the lot's `valueCentsPerKg` by an rfv factor clamped 0.6–1.2. `setForageBudget` records head-days and `forageCoverDays` reports coverage using `dailyForageAllowanceKgPerHead`; `manage_livestock action=feed` consumes the same hay inventory pool.

## Negative / guard path

Over-cap tests or missing lots return `RECORD_CAP_EXCEEDED`/validation codes. The delayed result is not available immediately, so sale uses the untested RFV of 100 until resolved.

## Findings

No stage-specific finding.
