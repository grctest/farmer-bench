# Stage 04 — Field blocking and work gating (pump)

**Intent.** A failed pump with matching field (or no scope) blocks work specifically.

| Gate | Current source | Result |
|---|---|---|
| Gate authority | `infrastructureBlocksField`/`failedInfrastructureKinds` (722-744): field match or unscoped | Pass |
| Consumers | `housing.ts` 431, `field-work-irrigation-gates.ts` 46, `scheduler/index.ts` 828 | Pass |
| Structured gate | `infrastructureFieldGate` used only by status tool | F-03 |
| Observation | status discloses ids/kinds/scope; scheduler generic weather reason | Partial (F-03) |
| Clears | `repairInfrastructureAsset` sets `failed:false` | Pass |

**Evidence matrix:** match rule [source-verified Pass]; consumers [source-verified Pass]; scheduler generic reason [source-verified F-03]; clears on repair [source-verified Pass].

**Findings:** F-03 (Medium). **Regression:** + failed pump blocks matching order with ids/repair hint; - repair resumes.
