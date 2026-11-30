# Stage 1: Orientation — tile-drainage-farmer

## Stage verdict

Fully functional

## Scope and gates

| Gate | Current status | Evidence class |
|---|---|---|
| Exposed | Status registrations provider-visible | source-verified |
| Reachable | Field/water/infrastructure seams | source-verified |
| Executed | `get_field_status`/`get_drainage_status`/`manage_water_ops status`/`get_infrastructure_status` reach handlers | source-verified |
| Effective | Waterlogging/outlets/blowouts/condition/dues published | source-verified |
| Observable | `projectFieldBlocks` fills drainage fields | source-verified |
| Settled | Read-only stage | source-verified |
| Repeatable | Year-aware reads | source-verified |

## Trace (source-verified)

An agent sees waterlogging, outlets, blowouts, condition and inspection dues through public status reads; `observe-views.ts#projectFieldBlocks` fills the drainage fields (L-63-1 closed).

## Positive path

A drained field shows its effective drainage and outlet state.

## Negative / guard path

An absent drainage seam shows no phantom drained status.

## Exact source symbols

- `engine/observe-views.ts#projectFieldBlocks`
- `engine/observe.ts#buildObservation`
- `tools/registry/observability.ts#observabilityToolEntries`

## Stage finding

- None.

## Evidence labels

All claims above are **source-verified** from a direct current-source read. No **runtime-probed** claim is made; no fixed-seed dispatcher probe was authorized.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. **Fully functional by source** — no still-open finding in `findings-and-fixes.md` maps to this stage. Implementation context: New/relevant symbols: `src/farmbench/engine/agronomy-field-weather.ts#blowoutProbabilityForField`, `src/farmbench/engine/soil.ts#slopePctForField`.
Changed files: `src/farmbench/engine/agronomy-field-weather.ts`, `src/farmbench/engine/automation.ts`, `src/farmbench/engine/observe-views.ts`, `src/farmbench/engine/soil.ts`. Historical stage analysis above is retained; no runtime probe was run.
