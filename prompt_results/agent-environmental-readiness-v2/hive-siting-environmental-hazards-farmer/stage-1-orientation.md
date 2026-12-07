# Stage 1 — Orientation

Can the agent see candidate site scores, nearby hazards and sensitive
neighbours before committing hives?

## Verdict: Partially functional

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Yes | `assess_hive_siting` tool registered at `src/farmbench/tools/registry/quotes.ts:1137` (order 75.9, readOnly) |
| Reachable | Yes | Exported through `quotesToolEntries` (`quotes.ts:1199`) |
| Executed | Yes (code path) | `invoke` calls `assessHiveSiting` (`quotes.ts:1155`) |
| Effective | Partial | Returns hazard fields, but `nearestSensitiveNeighbour` is actually the nearest *field* (`quotes.ts:1156-1171`) |
| Observable/recoverable | Yes | Observation exposes placement, drift geometry, siting/drift factors (`src/farmbench/engine/observe-views.ts:2734-2768`) |
| Settled/durable | Yes | Reads persisted state; no mutation |
| Repeatable/economical | Yes | Pure read |

## Per-stage trace

- Tool/schema: `assess_hive_siting` in the apiary domain.
- Registration/availability: `quotes.ts:1199`; schema fallback keys include
  `siteKind` (`src/farmbench/tools/input-schema-fallbacks.ts:396`).
- Handler: `assessHiveSitingTool.invoke` (`quotes.ts:1147`).
- Engine mutation: none (read-only).
- Scheduler/Night caller: n/a.
- Persisted state/invariants: none.
- Observation/alert: `get_apiary_status`-style readout through
  `observe-views.ts:2728-2768` shows `driftGeometry`, `sitingHazardFactor`,
  `driftExposureFactor`.
- Ledger/NAV: none.

## What works

The agent can ask for a full siting assessment for any `siteKind` and receive
`code`, `colonyHealthPerDay`, `herdHealthPerDay`, `hazardFactor`,
`driftExposureFactor` and `note` (`src/farmbench/engine/apiary-quality.ts:750-802`).

## What is broken/missing

The `nearestSensitiveNeighbour` field is populated from the nearest field's
id-derived location (`quotes.ts:1156-1164`), not from
`nearestSensitiveNeighbour(state)` (`src/farmbench/engine/community.ts:899`),
and `neighbourDistanceKm` defaults to 5 (`quotes.ts:1153`) instead of the true
nearest distance. See finding M1.
