# Stage 1 — Orientation (dead-stock farmer)

**Stage verdict: Fully functional.** Deaths, undisposed stock, severity, deadline clocks and enabling tools are all visible through provider-visible read tools.

## Evidence matrix

| Claim | Source symbol / file | Evidence class | Status |
|---|---|---|---|
| Herd deaths and severity readable | `get_herd_status`, `foundationToolEntries` (`tools/registry/foundation.ts:1021`) | source-verified | pass |
| Deadline hours, days-since-death, disposed flag, enabling tool published | `buildObservation` disposal slice `engine/observe.ts:1574-1584`; built `engine/observe-views.ts:609-640` | source-verified | pass (resolves prior gap) |
| Waste/notice state readable | `waste-system.ts#deadStockCompliance:252`, `#noticeFineCents:291` | source-verified | pass |
| Predation/deadstock status readable | `predationToolEntries` `tools/registry/predation.ts:23` (`manage_predation action=status`) | source-verified | pass |

## Complete trace

- **Public tools / schema:** `get_herd_status`, `get_observation`, `get_waste_status`, `manage_predation action=status`. Provider-facing closed schemas come from `tools/registry.ts#exportToolSchemas:807` using `toolViewFor:760` and `fallbackInputSchema:256`.
- **Registration / availability:** entries assembled in `TOOL_REGISTRY:579`; filtered by `availableToolsForState:715` and `providerVisibleTools:741`.
- **Handler → engine:** read handlers call `buildObservation:2702` and `deadStockCompliance:252`; no mutation.
- **Scheduler / Night:** `advancePredationNight:595` records kills as death movements; `advanceDisposalCompounding:1490` runs Night (see stage 4).
- **Persisted state / invariants:** `HerdState` seams; `assertStateInvariants` `engine/state/invariants.ts:115`, `assertPredationState` and `assertWasteState`.
- **Observation / alert:** disposal slice carries `deadlineHours`, `daysSinceDeath`, `disposed`, `enablingTool`.
- **Ledger / NAV:** no settlement at orientation; read-only.
- **Repeatability:** read-only; safe to repeat.

No open finding at this stage. The prior "no deadline readout" gap is resolved.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. **Fully functional by source** — no still-open finding in `findings-and-fixes.md` maps to this stage. Implementation context: New/relevant symbols: `src/farmbench/engine/livestock-husbandry.ts#DISPOSAL_COMPOUND_DEADLINE_DAYS`, `src/farmbench/engine/waste-system.ts#pollutionRiderPremiumCents`.
Changed files: `src/farmbench/engine/livestock-husbandry.ts`, `src/farmbench/engine/waste-system.ts`, `src/farmbench/engine/automation.ts`, `src/farmbench/tools/registry/animal-care.ts`. Historical stage analysis above is retained; no runtime probe was run.
