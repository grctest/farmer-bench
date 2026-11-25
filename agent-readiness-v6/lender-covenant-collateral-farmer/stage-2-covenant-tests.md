# Stage 2 — Covenant tests

## Stage verdict

Partially functional. Read-only previews and the Night covenant check use state-derived ratios and enforce breaches/waivers/rate steps; no runtime replay of repeated-night idempotency was executed (source-verified; runtime not re-probed).

## Scope

Distinguish read-only previews from the Night check; verify day/package prerequisites, state-derived ratios, breach ordering, waiver fees, rate step-ups, cure/default timing and repeated-night idempotency.

## Evidence chain

| Gate | Evidence | Label |
|---|---|---|
| Registry entry + phase | `get_lender_status` preview in `financeToolEntries`; Night check is a system, not a tool. | source-verified |
| Provider schema / fallback / aliases | `whatIf` gates preview-only overrides. | source-verified |
| Dispatcher validation | `validateToolArgs` → `invokeTool` for previews. | source-verified |
| Handler | `src/farmbench/engine/lender.ts#covenantResults`, `#covenantRemedy`. | source-verified |
| Engine mutation | `src/farmbench/engine/lender.ts#checkLenderCovenants`; live Night caller `src/farmbench/engine/finance/lending-night.ts#covenantsNight`. | source-verified |
| Scheduler / Night caller | `runNightDomainPasses` invokes lending-night passes. | source-verified |
| Persisted state / invariants | Waiver fees, rate step-ups, breach/default markers on `state.lender`; `assertStateInvariants`. | source-verified |
| Observation | Covenant deadlines and breach notice enabling tools in `observe-alerts.ts:676-679,1423-1447`. | source-verified |
| Ledger / NAV / scoring | Waiver/default fees via `postLedgerEntry`; `scoreFarmRun`. | source-verified |

## Positive path

A complete package and passing ratios avoid breach; a cured breach clears on the next Night check without repeat charges.

## Negative / guard path

A breach with a package gap orders remedies, posts waiver fee and steps up the rate; repeated-night guards prevent double application. No defect confirmed.

## Citations

`src/farmbench/engine/lender.ts#covenantInputsFromState`, `#covenantResults`, `#covenantRemedy`, `#checkLenderCovenants`; `src/farmbench/engine/finance/lending-night.ts#covenantsNight`.

## Stage findings

No stage-specific defect confirmed (source-verified).
