# Stage 1 — Orientation

Audit frame: `--seed 1` (recorded only, not executed) · `standard` · default opening (not probed) · 365 days. Labels: source-verified / committed-artifact / historical; runtime not re-probed.

## Trace and evidence matrix

| Gate | Current-source evidence | Exact source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | `get_contractor_market`, `quote_custom_job`, `get_reputation`, `get_community`, `get_machinery_status`, `get_profit_levers` resolve once. | src/farmbench/tools/registry.ts#TOOL_REGISTRY | source-verified | Pass (schema gap F26-02) |
| Reachable | Reads are phase `*`; quoting needs a published neighbour offer. | src/farmbench/tools/registry.ts#availableToolsForState | source-verified | Pass |
| Executed | `invokeTool` routes to handlers; `quoteCustomJob` derives terms from published offers. | src/farmbench/engine/custom-job-market.ts#quoteCustomJob | source-verified | Pass |
| Effective | Owner-hour requirements, deadlines and capacity come from state/catalog. | src/farmbench/engine/custom-job-market.ts#customJobOwnerHours | source-verified | Pass |
| Observable / recoverable | Standing and published offers are observable; service tools lack explicit fallback keys (F26-02). | src/farmbench/tools/input-schema-fallbacks.ts#COMMON_TOOL_ARG_KEYS | source-verified | Partial |
| Settled / durable | Read-only stage. | src/farmbench/engine/state/invariants.ts#assertStateInvariants | source-verified | Pass |
| Repeatable / economical | Repeatable reads; economics not verifiable. | README.md | committed-artifact | Not verifiable |

## Stage verdict

Partially functional: discovery works, but the two custom-job tools rely on the shared common key set rather than explicit schemas.

## Findings touching this stage

- **F26-02 (Low):** no per-tool fallback entry for `quote_custom_job`/`accept_custom_job`.

See [findings-and-fixes.md](findings-and-fixes.md).
