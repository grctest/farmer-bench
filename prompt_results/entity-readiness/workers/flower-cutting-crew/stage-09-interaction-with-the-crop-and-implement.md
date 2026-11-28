# Stage 9 — Interaction with the crop and implement

## Claim under audit

Does `applyCropWorkOrderCompletion`/`applyFieldOperationCompletion` actually complete the cut when the crew and a crop-scoped flower cutter are bound, with persisted grade/bunch state, and do the qualification gates jointly refuse an unqualified crew?

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `crop-completion.ts#applyFlowerHarvestCompletion:1250-1429` | source-verified | gate `flowerStandHarvestReady:1272-1282`; grade/bunches persisted (`:1366-1429`) |
| `flower-contract.ts#flowerHarvestReady`, `#flowerCutWindowAllows` | source-verified | shared cut-window/cycle gate |
| `crop-completion.ts:1347-1365` | source-verified | bunches from yield × acres; value from `workerSkillFactor` |
| `catalog/data/equipment.json:741` `flower_cutter` | source-verified | implement crop scope enforced at `scheduler/machine-capability.ts:654-657` |
| `scheduler/index.ts#operatorQualifiedForOperation:270` | source-verified | generic `harvest`→`machine_operator` mapping (F-02) |
| Runtime probe | not re-probed | no dispatcher probe authorized |

## End-to-end trace

| Gate | Public tool / action + schema | Registration & availability | Handler → engine mutation | Night / scheduler caller | Persisted state / invariant | Observation / alert | Ledger / NAV / standing | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Executed | flower harvest work order | scheduler tools | cut completed, lot created, `cutsThisYear` incremented | crop work-order activation | `state.fields`, `state.inventory`, `harvestLog` | work-order + harvest notices | grade/bunch value via skill | `crop-completion.ts:1250-1429` | source-verified |
| Qualification | implement + operator | scheduler | crop-scoped implement enforced; operator generic | activation | `order.operatorId` | n/a | n/a | `machine-capability.ts:654-657`, `scheduler/index.ts:241` | source-verified |

The crop side is genuinely implemented: cut windows, persisted counters, grade/bunch lots and mass conversion are real and new. The implement `flower_cutter` crop scope is enforced. But the operator side uses the generic `harvest` operation, so a combine-capable `machine_operator` can be bound and no cut-specific specialty gate exists (F-02); fatigue/skill survive into the next cut only through value, not hours (F-01/F-06).

## Verdict

**Partially functional (source)** — crop/implement side strong, crew binding weak. Runtime not re-probed.

## Regression scenarios

Positive: a crewed cut inside a window persists grade/bunches and increments `cutsThisYear`. Negative: an unqualified hand completes a cut; test must fail after F-02 fix.

## Audit frame

Seed `farmbench-audit-052`, ruleset `standard`, default opening, horizon 365 days / 1460 ticks. No runtime probe.
