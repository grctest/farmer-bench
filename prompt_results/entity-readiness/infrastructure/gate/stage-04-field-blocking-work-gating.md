# Stage 04 — Field blocking and work gating (gate)

**Intent.** A failed gate with matching field (or no scope) blocks work with a specific clearing rejection.

| Gate | Current source | Result |
|---|---|---|
| Gate authority | `infrastructureBlocksField` / `failedInfrastructureKinds` (infrastructure-assets.ts 722-744): field match or unscoped | Pass |
| Live consumers | `housing.ts` line 431 (`PASTURE_ASSET_FAILED`), `field-work-irrigation-gates.ts` line 46, `scheduler/index.ts` line 828 | Pass |
| Structured gate | `infrastructureFieldGate` (infrastructure-service.ts 266-290) used only by status tool | F-03 |
| Observation | Status tool discloses ids/kinds/scope/enabling tool; scheduler emits generic weather reason | Partial (F-03) |
| Clears | `repairInfrastructureAsset` sets `failed:false` | Pass |

**Evidence matrix:** match rule [source-verified Pass]; housing/field-work consumers [source-verified Pass]; scheduler generic reason 824-849 [source-verified F-03]; clears on repair line 513 [source-verified Pass].

**Findings:** F-03 (Medium). **Regression:** + failed gate blocks matching order with ids + repair hint; - unscoped asset blocks all fields; repair resumes.
