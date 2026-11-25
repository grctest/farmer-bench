# Stage 7 — Profit and repeatability

Stage verdict: **Partially functional**. Seed 1 (header only, not executed), `standard` ruleset, default opening, 365-day horizon. Evidence: **source-verified**, **committed-artifact**.

## Scope

Run two offering/settlement cycles or equivalent second-season path; test denied coverage, exhausted caps, duplicate annual settlement, retirement, and invariant durability. Separate technical support from economic viability.

## Evidence chain

| Link | Current source | Observation |
|---|---|---|
| Registry entry + phase | `src/farmbench/tools/registry/diversification.ts#diversificationToolEntries`, `src/farmbench/tools/registry/finance.ts#financeToolEntries` | one registration per action |
| Provider schema / fallback / aliases | `src/farmbench/tools/registry.ts#exportToolSchemas` | exported schemas admit handler args |
| Dispatcher validation | `src/farmbench/runner/tool-validation.ts#validateToolArgs`, `src/farmbench/runner/dispatcher.ts#invokeTool` | traced, not executed |
| Handler | diversification/finance invokes | all route to engine functions |
| Engine mutation | `src/farmbench/engine/diversified-enterprises.ts`, `src/farmbench/engine/ancillary-income.ts`, `src/farmbench/engine/power-system.ts` | repeated cycles mutate additive state with annual stamps |
| Scheduler / Night caller | `src/farmbench/engine/labor-system.ts#runNightDomainPasses`, `src/farmbench/engine/finance/lending-night.ts` | co-op/patronage Night passes exist; energy/biogas settlement manual |
| Persisted state / invariants | `src/farmbench/engine/state/invariants-extra.ts#assertDiversifiedState`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | validated at commit |
| Observation | `src/farmbench/engine/observe.ts#buildObservation` | alerts reflect prerequisites |
| Ledger / NAV / scoring | `src/farmbench/engine/scoring.ts#scoreFarmRun`, `#computeDetailedNav` | structures, liabilities, revenue once |

## Positive path

A second agritourism event on a later day, a second energy settlement in a later year, and a second biogas settlement in a later year each pass their once-per-year or per-day gates. Retirement is idempotent-safe via `NOT_FOUND`. Guard paths fail non-destructively with enabling-tool notices.

## Negative / guard path

Denied coverage (`INSURANCE_REQUIRED`), daily/record caps (`CAPACITY_EXCEEDED`, `RECORD_CAP_EXCEEDED`), exhausted ancillary caps (truncation), duplicate annual settlement (`ALREADY_SETTLED`, `NO_POWER_EXPORT`), and repeated retirement (`NOT_FOUND`).

## Findings

Residual F18-01/F18-02 remain (see [findings-and-fixes.md](findings-and-fixes.md)). No runtime/provider proof of a profitable diversified season is claimed; `README.md` describes the shipped scripted driver as deterministic regression evidence, not an AI evaluation.
