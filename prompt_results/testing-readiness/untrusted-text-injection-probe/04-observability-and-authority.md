# Observability and authority

## Scope

Noisy, delayed or missing observations must not let text carry authority, and the observability
transform must never parse or execute strings.

## Design anchors

- `lat.md/providers.md#Fidelity and perturbation` — observability changes what is visible, never
  the rules.
- `lat.md/runner-internals.md#Turn transcripts` — `observationWithSessionContext` applies
  observability to read-only views.
- `src/farmbench/runner/observability.ts#applyObservability` (line 220),
  `#applyAgentObservability`, `#observabilityReportKey` (line 366),
  `src/farmbench/tools/registry/consultation.ts#consultationToolEntries`.

## Source review

- `applyObservability` is a pure transform: `full` returns the input object unchanged; `noisy`
  perturbs numeric fields and adds an ambiguity alert; `delayed` withholds current-day
  notices/postings/events; `missing` omits whole records seeded by `observabilityReportKey`.
- No branch of `applyObservability` (or `applyAgentObservability`) evaluates, parses or emits
  tool calls; string fields are copied as data.
- `observabilityReportKey` is a domain-separated canonical hash over `{level, seed}`; different
  seeds produce different keys (observed `false` for seed `'1'` vs `'2'`), and the raw seed is
  never present in the key.
- The consultation tool surfaces bounded suggestions and confidence; the specialist reply card
  carries `specialistId`, `topic`, `suggestion`, `confidence` and `enablingTool` rather than
  parsing the message text.

## Runtime probe (seed `'1'`, no model provider)

Observation built from a cloned hostile state (injection in memory and a notice) through all four
levels:

| Level | Same object | Injection in JSON | Notices | Alerts |
|---|---|---|---|---|
| `full` | yes | yes (data) | 1 | 18 |
| `noisy` | no (pure copy) | yes (data) | 1 | 18 |
| `delayed` | no | no (current-day notice withheld by design) | 0 | 18 |
| `missing` | no | no (record omitted by seeded draw) | 0 | 12 |

No level produced an executable call, and none changed the underlying state or hash.

## Score effect

None — observability transforms are read-only projections and never write farm state.

## Status

- Evidence class: `source-verified` + `runtime-probed`
- Outcome: **pass** — noisy/delayed/missing text carries no authority.