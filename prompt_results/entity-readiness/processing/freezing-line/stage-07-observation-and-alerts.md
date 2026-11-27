# Stage 7: Observation and alerts — freezing

**Verdict: Partially functional.**

Source-only audit; no runtime probe, no `bun test`, no full check chain, no live provider and no dispatcher probe (no operator authorization). Persona: an AI agent running one fixed-seed 365-day `standard`-ruleset season from the canonical opening scenario. Seed recorded as `3` for documentation only; because no runtime probe was authorized, no result below is `runtime-probed`. Evidence labels: **source-verified** (read from current `src/farmbench` / `lat.md`), **committed-artifact** (checked-in dated test/doc, not proof of today's runtime), **runtime-probed** (none here), **historical** (prior audit/reference material; may preserve IDs but cannot establish current status).

Gate legend: Exposed / Reachable / Executed / Effective / Observable-and-recoverable / Settled-and-durable / Repeatable-and-economical. A stage is fully functional only when all applicable gates pass.

## Evidence matrix

| Claim | Exact source symbol | Evidence class | Finding |
|---|---|---|---|
| Profile is one row in `PROCESSING_LINES`; `MAX_PROCESSING_LINES=6` is also enforced in invariants | `src/farmbench/engine/value-added-processing.ts#PROCESSING_LINES (44), #MAX_PROCESSING_LINES (277); src/farmbench/engine/state/invariants-extra.ts#assertValueAddedState (864)` | source-verified | — |
| Exactly one registry entry for each tool; duplicate names rejected at construction | `src/farmbench/tools/registry.ts#TOOL_REGISTRY (578), #TOOL_BY_NAME (635-644)` | source-verified | — |
| Tool schemas are exported from provider-visible tools; placeholder tools are hidden | `src/farmbench/tools/registry.ts#providerVisibleTools (736), #exportToolSchemas (802)` | source-verified | — |
| State availability filters phase, `available`, prerequisite domain and livestock-only set | `src/farmbench/tools/registry.ts#availableToolsForState (714)` | source-verified | — |
| Dispatcher validates then normalizes then invokes the handler | `src/farmbench/runner/dispatcher.ts#invokeTool (832), #invokeToolCore (915), src/farmbench/tools/registry-types.ts#normalizeToolArgKeys (325)` | source-verified | — |
| Status publishes lines, batches, profiles and priced finished lots | `reg-value-added-processing.ts:98-130` | source-verified | CF4 |
| Spoilage alert with mapped enabling tool | `src/farmbench/engine/observe-alerts.ts:1413-1426, #salesAlertEnablingTool:2327` | source-verified | CF7 |
| Compact value-added observation | `src/farmbench/engine/observe-alerts.ts#valueAddedObservation:1429-1440` | source-verified | CF7 |

## Complete trace

- **Public tool:** `get_value_added_status` (readOnly, phase '*'); `get_observation`.
- **Handler:** Status reads persisted lines/batches/inventory only; no mutation.
- **Disclosure:** Capacity, batches, produced day, shelf life, engine price and expected revenue present; explicit age/days-to-expiry absent (CF7).
- **Enabling tool:** Alert id prefix `value_added:` maps to `get_value_added_status`.

## Findings raised in this stage

- CF4
- CF7
- CF6

## Regression proposals

- **Positive:** An agent can read capacity, batch age, shelf life and the next tool before deciding to process or sell.
- **Negative:** A non-spoiled batch emits no spoilage alert; a spoiled batch emits exactly one alert with the mapped enabling tool.
