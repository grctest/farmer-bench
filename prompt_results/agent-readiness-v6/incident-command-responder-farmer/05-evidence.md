# Stage 5 - Evidence

`scoreEventResponse` is a pure grading function returned to the agent with an
explicit basis label. It has no ledger or state consumer, and the audit confirms
it is honestly advisory rather than settlement.

## Evidence matrix

| Gate | Public tool / action + schema | Registration and availability | Handler | Engine mutation | Night / scheduler caller | Persisted state and invariants | Observation / alert | Ledger / NAV | Exact source symbol | Evidence class |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Exposed | `respond_to_incident` result field `responseScore` / `responseBasis` | Order 95.2 | Registry invoke | Computes `scoreEventResponse({severity, stage}, contained ? 'mitigated' : 'monitored')` when severity is known | - | Nothing persisted | `responseBasis: 'ADVISORY_ONLY'` when severity is unknown; `'event'` plus a score otherwise | No posting | `src/farmbench/tools/registry/emergency-response.ts:66-92` | source-verified |
| Scoring rule | - | - | - | Base 1/0.6/0.3 by severity; mitigated = base, monitored = 0.6 x base, none = 0.4/0.2 x base by stage, ignored = 0; resolved/watch returns base | - | Pure | - | - | `src/farmbench/engine/events.ts#scoreEventResponse` | source-verified |
| Consumers | - | - | - | Grep finds no caller that posts cash or mutates state from the score; the only caller is the response tool result | - | - | - | - | `src/farmbench/tools/registry/emergency-response.ts:72-92` | source-verified |
| Real consequence | - | - | - | The real economics are the once-keyed action charge and the Night unmitigated loss (stages 3-4), not the score | - | - | - | - | `src/farmbench/engine/emergency-response.ts#respondToIncident`, `#advanceIncidentsNight` | source-verified |

## Walk decision

- `scoreEventResponse` is advisory-only unless a matching ledger or state
  mutation is proven: **confirmed** - no matching mutation exists, so it is
  advisory. The response tool labels the basis and the real costs are posted
  independently. Fully functional as an advisory readout: **yes**.

## Note

The prompt cites `src/farmbench/tools/registry/events.ts#computeNav`; no such
symbol exists. `computeNav` lives at `src/farmbench/engine/scoring.ts#computeNav`.
This is documentation drift only (F113-05).
