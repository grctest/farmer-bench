# Gate 1 — Exposed

**Verdict: Pass** [source-verified]. No runtime probe.

| Check | Current source reality | Symbol | Class |
|---|---|---|---|
| Exactly one registry entry per field tool | `TOOL_REGISTRY` builds a name index and throws on duplicates; `hire_worker`, `pay_payroll`, `coach_worker`, `manage_workforce`, `soil_test`, `scout_field`, `get_soil_report` each appear in one `OrderedToolDefinition` array | `tools/registry.ts#TOOL_BY_NAME:907–917`; `registry/labor.ts`, `labor-payroll.ts`, `labor-performance.ts`, `workforce.ts`, `field-work.ts` | source-verified |
| Correct phase/domain | `hire_worker` `labor`/`M/A/E`; `pay_payroll` `labor`/`M/A/E`; `soil_test` `field_work`/`*`; performance tools `labor` | per-tool definitions | source-verified |
| Provider-visible | `isAgentAdmitted` (no placeholder, `agentSafe !== false`); `providerVisibleTools()` = admitted registry + aliases | `registry.ts#isAgentAdmitted:962`, `#providerVisibleTools:968–969` | source-verified |
| Schema admits handler args/aliases | Generated fallback keys include every worker id alias; `soil_test` uses `schemaWithExtraArgs('soil_test','field_work',{samplingConditions})`, which unions fallback keys + extras | `schema-extras.ts#schemaWithExtraArgs:17–42`; `field-work.ts:1039–1067` | source-verified |
| No placeholder/shadow registration | `nonPlaceholderTools()` filters `placeholder === true`; none of the field tools is a placeholder | `registry.ts:1091–1093` | source-verified |

See [stage-01](stage-01-identity-and-hire.md) and [stage-09](stage-09-duties-and-state-interactions.md) for full traces. No finding at this gate.
