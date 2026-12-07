# Stage 5 — Harvest and identity

Tools: `harvest_field` (`*`), `record_isolation` (`M/A/E`), `sample_lot` (`M/A/E`), `file_specialty_document` (`M/A/E`). Setup: seed 42, current ruleset, "standard diversified farm", 365 days; runtime not re-probed.

## Evidence matrix

| Gate | Result | Evidence class | Source |
| --- | --- | --- | --- |
| Exposed | All three identity tools registered with schemas | source-verified | `src/farmbench/tools/registry/markets-specialty.ts:560,625,698`; `registry.ts:327,331` |
| Reachable | Sampling requires a real lot; isolation requires field or lot | source-verified | `markets-specialty.ts:641,728` |
| Executed | Sample and isolation persist identity evidence onto lot/field | source-verified | `markets-specialty.ts:625-756` |
| Effective | Identity gates read persisted distance/off-type/cleanout, not caller pass labels | source-verified | `src/farmbench/engine/specialty-contracts.ts#specialtyIdentityGates:1200-1266` |
| Observable/recoverable | Missing evidence names `sample_lot`/`get_specialty_terms` | source-verified | `markets-specialty.ts:756` |
| Settled/durable | Lot provenance persists across ticks | source-verified (design) | `lat.md/state-seams.md` |
| Repeatable/economical | N/A at this stage; lot-level | not re-probed | — |

## Trace

- **Tool/schema:** `record_isolation` (distanceM + fieldId/lotId), `sample_lot` (lotId; measured off-type etc.), `harvest_field` (settings/header).
- **Registration/availability:** harvest `*`; identity tools `M/A/E`.
- **Handler:** markets-specialty handlers + harvest completion.
- **Engine mutation:** specialty identity record on lot/field; crop stand settled.
- **Scheduler/Night caller:** harvest work order; no identity Night writer.
- **Persisted state/invariants:** identity record (isolationDistanceM, offTypePct, cleanout hours, refuge, audit).
- **Observation/alert:** identity failures returned with enabling tool.
- **Ledger/NAV:** harvest creates inventory value.
- **Source symbol:** `src/farmbench/engine/specialty-contracts.ts#specialtyIdentityGates`, `#cleanoutEvidenceStatus`.

## Verdict

Technically functional on read evidence: gates are computed from persisted evidence and a 0/0 cleanout log is `no_evidence`. Early-corn hybrids are blocked from the `ip_corn` premium unless the sampled off-type is within tolerance.
