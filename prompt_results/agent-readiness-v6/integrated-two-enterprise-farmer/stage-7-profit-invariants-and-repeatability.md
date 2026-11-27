# Stage 7 — Profit, invariants, and repeatability

Stage verdict: **Partially functional**. Seed 1 (header only, not executed), `standard` ruleset, default opening, 365-day horizon. Evidence: **source-verified**, **committed-artifact**.

## Scope

Keep both domains valid through the year, reconcile combined NAV and shared costs, and repeat the seam cycle; a coexistence count is not proof that cross-domain flow changed production or cash.

## Evidence chain

| Link | Current source | Observation |
|---|---|---|
| Registry entry + phase | all seam tools registered once | — |
| Provider schema / fallback / aliases | `src/farmbench/tools/registry.ts#exportToolSchemas` | schemas admit handler args |
| Dispatcher validation | `src/farmbench/runner/tool-validation.ts#validateToolArgs`, `src/farmbench/runner/dispatcher.ts#invokeTool` | traced, not executed |
| Handler | seam handlers | route to engine functions |
| Engine mutation | `src/farmbench/engine/tick.ts#runTick`, `src/farmbench/engine/active-domains.ts#activeDomains`, `src/farmbench/engine/systems.ts#createStandardSystems` | both domains advance in canonical order |
| Scheduler / Night caller | `src/farmbench/engine/labor-system.ts#runNightDomainPasses` | Night domain passes run |
| Persisted state / invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants`, `src/farmbench/engine/state/invariants-extra.ts#assertForageState`, `src/farmbench/engine/state/invariants-livestock.ts#assertApiaryContracts` | validated across ticks |
| Observation | `src/farmbench/engine/observe.ts#buildObservation` | both domains observable |
| Ledger / NAV / scoring | `src/farmbench/engine/scoring.ts#scoreFarmRun`, `#computeDetailedNav` | combined NAV, separate settlement |

## Positive path

A second forage cutting or a second apiary placement in a later window repeats the seam; each output settles through its own outlet and combined NAV includes both assets. Cross-domain flow is evidenced by persisted hives read in `pollinationFactor` and consumed hay lots in the feed path, not by a mere domain count.

## Negative / guard path

Guard paths fail safely: missing hives give neutral pollination, missing lots block feed, and sale gates reject cross-contaminated lots. State remains valid after each seam mutation.

## Findings

Residual F19-01 (pollination timing) and F19-02 (advisory forage budget) remain; see [findings-and-fixes.md](findings-and-fixes.md). No runtime/provider proof of a profitable season is claimed; `README.md` frames the shipped scripted driver as deterministic regression evidence, not an AI evaluation.
