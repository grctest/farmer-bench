# Movement-certificate farmer - agent-readiness v6 audit

Target: `prompt_results/agent-readiness-v6/movement-certificate-farmer/`
Prompt: `prompts/scenario-prompts/74-movement-certificate-farmer.md`
Mode: unattended source-only audit. No test suite, no live model provider, no dispatcher probe.
Ruleset/scenario/horizon: sole ruleset `realism_v1` (`src/farmbench/engine/run-config.ts#resolveRunConfig`), livestock detail defaults to `individual`, horizon 365 days / 1,460 ticks (`src/farmbench/core/calendar.ts#TICKS_PER_CROP_YEAR`). No run was executed; no seed, opening herd or NAV is claimed.

## Overall verdict

**Partially functional** (technical support). **Economic viability: not established** (source-only; no 365-day run).

Movement permits, certificates, standstill clocks, purchase-record retention and paginated reads are live and non-destructively gated. One Critical record-bound defect: the movement ledger can persist 257 rows against a 256-row invariant, crashing the night check after enough movements. The prior MV-02 remains open.

## Severity counts

| Severity | Count |
| --- | --- |
| Critical | 1 |
| High | 0 |
| Medium | 1 |
| Low | 2 |

## Documents

| Document | Stage | Findings |
| --- | --- | --- |
| [stage-1-orientation.md](stage-1-orientation.md) | Orientation | - |
| [stage-2-logging-certificates.md](stage-2-logging-certificates.md) | Logging and certificates | F1, F4 |
| [stage-3-arrival-discipline.md](stage-3-arrival-discipline.md) | Arrival discipline | F1 |
| [stage-4-standstill-quarantine.md](stage-4-standstill-quarantine.md) | Standstill and quarantine | - |
| [stage-5-verification.md](stage-5-verification.md) | Verification | F3 |
| [stage-6-sale-interplay.md](stage-6-sale-interplay.md) | Sale interplay | - |
| [stage-7-profit-repeatability.md](stage-7-profit-repeatability.md) | Profit and repeatability | F1, F3 |
| [findings-and-fixes.md](findings-and-fixes.md) | all findings with fixes and regression scenarios | all |
| [verification.md](verification.md) | method, evidence classes, limits | - |

## Prior-finding status

| Prior id | Claim | Status |
| --- | --- | --- |
| MV-01 | Two movement caps | **Nominally resolved but duplicated**: `src/farmbench/engine/livestock-cohorts.ts#MOVEMENT_RECORD_CAP` is a literal 256 with a "mirrors" comment, not a re-export of `src/farmbench/engine/livestock-movements.ts#HERD_MOVEMENT_CAP`. Recorded as F2 (Low). |
| MV-02 | No public verification action samples movements against chain-audit evidence | **Confirmed open** at the current owners (`src/farmbench/engine/chain-audit.ts#dutyEvidenceFor`, `#chainAuditReport`, `src/farmbench/tools/registry/foundation.ts#foundationToolEntries`). F3 (Medium). |
| MV-03 | Split ignored movement clear flags | **Resolved**: `IGNORED_MOVEMENT_CLEAR_FLAGS`/`ignoredMovementArgs` are one authority and the follow-up echoes `certificateId`. |

## Evidence classes

**source-verified**, **committed-artifact**, **runtime-probed**, **historical**. Source-only audit: runtime behaviour **not re-probed**.
