# Stage 1: Orientation — vertebrate-pest-farmer

## Stage verdict

Fully functional

## Scope and gates

| Gate | Current status | Evidence class |
|---|---|---|
| Exposed | One status registration; provider-visible | source-verified |
| Reachable | Field/livestock prerequisites, active domains | source-verified |
| Executed | `get_wildlife_status`/`get_field_status`/`get_observation` reach real handlers | source-verified |
| Effective | Fresh noisy pressure, staleness, controls, enabling tools published | source-verified |
| Observable | `freshWildlifeObservation` + alerts + enabling tools | source-verified |
| Settled | Read-only stage | source-verified |
| Repeatable | Freshness math year-aware | source-verified |

## Trace (source-verified)

The agent reads observed (noisy, fresh) pressure, staleness, installed controls and enabling tools from public status/observation reads backed by `freshWildlifeObservation`; no hidden draw is needed to discover the seam.

## Positive path

A scouted field shows a fresh observation and named enabling tool.

## Negative / guard path

An unscouted field shows no wildlife seam and factor 1.

## Exact source symbols

- `engine/wildlife.ts#freshWildlifeObservation#wildlifeAlerts#observedWildlifePressure`
- `engine/observe.ts#buildObservation`
- `tools/registry/wildlife.ts`

## Stage finding

- None.

## Evidence labels

All claims above are **source-verified** from a direct current-source read. No **runtime-probed** claim is made; no fixed-seed dispatcher probe was authorized.
