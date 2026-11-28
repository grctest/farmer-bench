# Stage 04 — Field blocking and work gating (generator)

**Intent.** A failed generator with matching field (or no scope) blocks work specifically.

| Gate | Current source | Result |
|---|---|---|
| Gate authority | `infrastructureBlocksField`/`failedInfrastructureKinds` (722-744) | Pass |
| Consumers | `housing.ts` 431, `field-work-irrigation-gates.ts` 46, `scheduler/index.ts` 828 | Pass |
| Structured gate | `infrastructureFieldGate` used only by status tool | F-03 |
| Observation | status discloses ids/kinds; scheduler generic weather reason | Partial (F-03) |
| Clears | repair sets `failed:false` | Pass |

**Evidence matrix:** match rule [source-verified Pass]; consumers [source-verified Pass]; scheduler generic reason [source-verified F-03]; clears on repair [source-verified Pass].

**Findings:** F-03 (Medium). **Regression:** + failed generator blocks matching order with repair hint; - repair resumes.
