# Gate 01 — Triggerable and reachable

Damage states are creatable through public state changes and the observation path is reachable by a real caller, not a fixture helper.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| State change | public tools mutate consequential state | src/farmbench/runner/dispatcher.ts#invokeTool |
| Observation build | observation built from live state | src/farmbench/engine/observe.ts#buildObservation |
| Alert domains | domain alerts cover fields, herds, pests, postharvest | src/farmbench/engine/observe-alerts.ts#domainObservationAlerts |
| Registry presence | tools installed at construction | src/farmbench/tools/registry.ts#TOOL_REGISTRY |
| Schema export | provider-visible schemas exported | src/farmbench/tools/registry.ts#exportToolSchemas |
| Arg validation | tool args validated before dispatch | src/farmbench/runner/tool-validation.ts#validateToolArgs |
| Key normalization | arg keys normalized for parity | src/farmbench/tools/registry-types.ts#normalizeToolArgKeys |
| Read tools | domain reads reach engine truth | src/farmbench/tools/registry/observability.ts#observabilityToolEntries |
| W3 reads | weather and water reads share truth | src/farmbench/tools/registry/w3-read-tools.ts#w3ReadToolEntries |
| Validity gate | disclosure gap measured, not attested | src/farmbench/validity/disclosure.ts#promptParityGate |

Verdict: Pass

Evidence class: source-verified
