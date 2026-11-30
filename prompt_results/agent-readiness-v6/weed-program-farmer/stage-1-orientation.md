# Stage 1 — Orientation (weed-program farmer)

Stage verdict: **Fully functional by source.** Evidence: **source-verified**; runtime not re-probed.

## Scope
`get_field_status`, `scout_field`, `scout_field_visit focus=weed`, `get_scouting_history`: seedbank, carryover, spray history, resistance, crop stage, scouting precision.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | Field/scouting/history reads registered once. | source-verified |
| Reachable | Provider-visible under `registry.ts:741,715`. | source-verified |
| Executed | Dispatcher `invokeTool:901` routes reads. | source-verified |
| Effective | Seedbank projection wired to status (`observability.ts:427`); resistance via `fieldMoaResistance:300`. | source-verified |
| Observable/recoverable | `buildObservation:2702` surfaces weed pressure and enabling tools. | source-verified |
| Settled/durable | Read-only; seedbank persists in field state. | source-verified |
| Repeatable/economical | Pure reads; no runtime probe. | source-verified (not runtime-probed) |

## Complete trace
- **Tool/action/schema:** `get_field_status`, `scout_field`, `scout_field_visit(focus=weed)`, `get_scouting_history`.
- **Registration/availability:** observability/field-work/info-economy entries; `TOOL_REGISTRY:579`.
- **Handler:** field/status/scouting read handlers.
- **Engine mutation:** none.
- **Scheduler/Night caller:** seedbank advanced Nightly by `soil.ts#advanceWeedSeedbank:1135`.
- **Persisted state/invariants:** field seedbank/carryover/history; `assertStateInvariants:115`.
- **Observation/alert:** `observe.ts:2702`.
- **Ledger/NAV:** none at read time.
- **Exact symbols:** `src/farmbench/tools/registry/observability.ts:427`; `src/farmbench/engine/agronomy.ts:300`; `src/farmbench/engine/soil.ts:1135,1159`; `src/farmbench/engine/observe.ts:2702`.

## Positive path
Scout weed focus and open status; assert seedbank, carryover and resistance are visible before another pass.

## Negative / guard path
Open status on an unscouted field; assert enabling tool `scout_field`/`scout_field_visit`.

## Findings raised in this stage
None. L-41-3 (seedbank projection) is fixed via the live status caller.

## Evidence caveat
Source-only at HEAD `b170effb`; runtime **not re-probed**. Persona params as in README.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional — no still-open finding in `findings-and-fixes.md` maps to this stage. Current relevant symbols: `src/farmbench/engine/application-constraints.ts#weedChargeMemo`, `src/farmbench/engine/application-constraints.ts#WEED_CHARGE_MEMO_MARKER`, `src/farmbench/engine/soil.ts#projectWeedSeedbank`, `src/farmbench/engine/pests.ts#weedSpeciesTreatmentChargeCents`. Historical stage analysis above is retained; no runtime probe was run.
