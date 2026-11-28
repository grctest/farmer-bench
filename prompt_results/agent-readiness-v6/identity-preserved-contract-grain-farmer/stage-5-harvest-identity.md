# Stage 5 — Harvest and identity

Audit frame: `--seed 1` (recorded only, not executed) · `standard` · default opening (not probed) · 365 days. Labels: source-verified / committed-artifact / historical; runtime not re-probed.

## Trace and evidence matrix

| Gate | Current-source evidence | Exact source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | `harvest_field`, `record_isolation`, `sample_lot`, `file_specialty_document` resolve once. | src/farmbench/tools/registry.ts#TOOL_REGISTRY | source-verified | Pass |
| Reachable | Harvest requires mature, trafficable field; identity tools require a real lot/field. | src/farmbench/engine/soil.ts#isTrafficable | source-verified | Pass |
| Executed | `applyCropWorkOrderCompletion` writes lot provenance; `sample_lot` persists measured identity. | src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion | source-verified | Pass |
| Effective | `maltingBarleyQuality`, `specialtyIdentityGates`, `cleanoutEvidenceStatus` and `stewardshipAudit` derive gates from state; caller pass labels/hours are ignored. | src/farmbench/engine/specialty-contracts.ts#specialtyIdentityGates; src/farmbench/engine/crop-quality.ts#maltingBarleyQuality | source-verified | Pass |
| Observable / recoverable | Failed gates are specific; named specialty delivery deadline is not published (F25-01). | src/farmbench/tools/registry/markets-specialty.ts#specialtyContractDeadlines | source-verified | Partial |
| Settled / durable | Lot/field provenance persists; invariants at commit. | src/farmbench/engine/state/invariants.ts#assertStateInvariants | source-verified | Pass |
| Repeatable / economical | Second conforming/failed lot cycle available; profitability not verifiable. | README.md | committed-artifact | Not verifiable |

## Stage verdict

Partially functional: identity truth is state-derived, but the delivery deadline is unobserved (F25-01).

## Findings touching this stage

- **F25-01 (Medium):** `specialty_delivery` deadline with enabling tool is missing from observation.

See [findings-and-fixes.md](findings-and-fixes.md).
