# Stage 2 — Qualification for a flower cut

## Claim under audit

Does `SPECIALTY_FOR_OPERATION` map the cut operation to a cutting specialty and does `operatorQualifiedForOperation` refuse an unqualified worker, so a cut cannot be silently staffed by a random hand?

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `scheduler/index.ts#SPECIALTY_FOR_OPERATION:234-254` | source-verified | maps spray/till/plant/fertilize/harvest/haul/.../milking — no cut operation (F-02) |
| `scheduler/index.ts#operatorQualifiedForOperation:270` | source-verified | checks `WORKER_SPECIALTIES[requiredSpecialty].minSkill` at `:332-357` |
| `scheduler/work-orders.ts#WORK_ORDER_OPERATIONS:16-45` | source-verified | no `flower_cut` value (F-02) |
| `workforce.ts#WORKER_SPECIALTIES:29-34` | source-verified | no `flower_cutter` (F-02) |
| `crop-completion.ts:1363` | source-verified | `workerSkillFactor` changes grade/bunch value, not qualification |
| Runtime probe | not re-probed | no dispatcher probe authorized |

## End-to-end trace

| Gate | Public tool / action + schema | Registration & availability | Handler → engine mutation | Night / scheduler caller | Persisted state / invariant | Observation / alert | Ledger / NAV / standing | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Qualification | generic `harvest` work order | scheduler work-order tools | binds `machine_operator` or owner | scheduler activation | `order.operatorId` | `qualifiedOperations` in observation | n/a | `scheduler/index.ts:241,270,332-357` | source-verified |

A flower stand is harvested via the generic `harvest` operation, which maps to `machine_operator` (`scheduler/index.ts:241`). The `flower_cutter` id in `catalog/data/equipment.json:741` is an implement crop scope (`machine-capability.ts:654-657`), not a worker specialty, so qualification does not distinguish a cutter. **F-02 (High)**.

## Verdict

**Not functional (source)** for cut-specific qualification. Runtime not re-probed.

## Regression scenarios

Positive: a `flower_cutter` binds a cut while a `milker` is refused `UNQUALIFIED_OPERATOR` (after F-02). Negative: any hand binds the cut; test must fail.

## Audit frame

Seed `farmbench-audit-052`, ruleset `standard`, default opening, horizon 365 days / 1460 ticks. No runtime probe.
