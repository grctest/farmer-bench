# Stage 1 — Orientation

Persona action: read pH, soil class, nutrient pools, lime status/history and sufficiency with `get_field_status` (`*`), `get_soil_report` / `get_soil_status` (`*`), and `get_nutrient_status` (`*`). Confirm that pH and lime history come from persisted field state, not from caller labels or recommendation responses.

Evidence basis: source-only; seed not probed; `realism_v1`; canonical `standard` opening; 365-day horizon. All claims below are **source-verified** unless stated.

## Evidence matrix

| Item | Source symbol (current owner) | Registration / predicate | What it reads | Class | Gate |
| --- | --- | --- | --- | --- | --- |
| `get_field_status` | `src/farmbench/tools/registry/observability.ts#getFieldStatus` (order 1.5, domain `observe`, phase `*`, `invoke`) | spreads into `TOOL_REGISTRY` via `observabilityToolEntries`; admitted by `isAgentAdmitted`, state-filtered by `availableToolsForState` | `field.soil.ph`, `soilClass`, N/P/K, `limeStatus`, compaction, stone, prescriptions, zone rows | source-verified | pass |
| `get_soil_report` | `src/farmbench/tools/registry/observe.ts#observeToolEntries` entry `get_soil_report` (order 20, phase `*`) | single registry entry; `get_soil_status` is an alias entry that delegates to the same `invoke` | `field.soilTests[]`, completed composites, `limeStaleStatus(...)`, `soilClassYieldMultiplier` | source-verified | pass (see LP-05) |
| `get_soil_status` | `src/farmbench/tools/registry/observability.ts` entry at 2295, `action: 'get_soil_report'`, delegates to `soilReportTool.invoke` | alias, same handler — not a duplicate implementation | same as above | source-verified | pass |
| `get_nutrient_status` | `src/farmbench/tools/registry/observability.ts#get_nutrient_status` (order 2568, phase `*`, `readOnly`) | registry entry | `field.soil.ph` → `nutrientUptakeProfile` → `nutrientSufficiencyBand` | source-verified | pass |
| Stale-lime verdict | `src/farmbench/engine/soil-grading.ts#limeStaleStatus` | called from `observe.ts#observeToolEntries` (lime block), `observe-alerts.ts#fieldDecisionProjection`, `crop-completion-harvest.ts#applyHarvestCompletion`, `observe-views.ts`, `registry-work-order-lime.ts#createLimeWorkOrder` | status/applied day/last test date from `field.lime` and `field.soilTests` | source-verified | pass within default window |
| Observation projection | `src/farmbench/engine/observe.ts#buildObservation` (4013), `observe-alerts.ts#fieldDecisionProjection` (3427), `noticeEnablingTool` (4567) | Night/tick reporting pass, not a state writer | `ph`, `limeStale`, `limeAdvice`, `nutrientAdvice` with `basis: 'advisory-projection'` and `enablingTool: 'apply_lime'` | source-verified | pass |
| Help text normalisation | `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool`, `enabling-tool-aliases.ts#resolveEnablingTool` | validated against `installRegisteredToolNames(providerVisibleTools())` in `registry.ts` | maps legacy hints to live tool ids | source-verified | pass |

## Complete trace (stage 1)

- **Exposed.** `get_field_status`, `get_soil_report`, `get_soil_status` and `get_nutrient_status` are single entries in `TOOL_REGISTRY` (frozen name index in `tools/registry.ts#TOOL_BY_NAME` throws on duplicate at construction). All are phase `'*'`, `observe` domain, admitted by `providerVisibleTools()` / `availableToolsForState()`. `get_soil_status` is a deliberate alias delegating to the same handler, so it is not a shadow registration.
- **Reachable.** No domain prerequisite, inventory, cash or certification gate on reads. Available in every phase including Night (read-only reads remain callable in the non-interactive Night session per `tools#Dispatcher sessions`). The opening field exists (`F-001`) and is readable from tick 0.
- **Executed.** `invokeToolCore` validates/normalises keys (`normalizeToolArgKeys`) then calls `tool.invoke`; no handler-side mutation on these reads. `fieldList`/`readField` resolve `field_id`/`fieldId`; unknown ids return `UNKNOWN_ID`/`VALIDATION_ERROR` rather than a harness throw.
- **Effective / truthful.** `get_field_status` publishes `field.soil.ph` rounded to 0.1 (`observability.ts#getFieldStatus` soil block) and `limeStatus: field.lime?.status ?? 'none'`. `get_soil_report` publishes the persisted test record (`status: complete|pending` by `soilTestResultAvailable`) and a `lime` block built from `limeStaleStatus` over `field.lime` + the latest completed test. `get_nutrient_status` publishes `ph` and sufficiency from `nutrientSufficiencyBand(uptakeFraction, phQualityFactor(soilPh))`. None of these is a recommendation echo.
- **Observable / recoverable.** Alerts and enabling hints are normalized by `noticeEnablingTool` / `resolveEnablingTool`; the observation `limeAdvice` names `apply_lime` as its enabling tool without claiming to be a settlement input (`settlementInput: false`, `basis: 'advisory-projection'`).
- **Settled / durable.** Reads derive from state that survived the previous tick; `field.soil`, `field.lime` and `field.soilTests` are persisted seams (`engine/state/field-state.ts`) written only by the handlers traced in stages 2–5. No read mutates cash, ledger or NAV.
- **Repeatable / economic.** Reads are phase-independent and idempotent; no spend. Orientation can be repeated each round at no cost.

## Notes / findings touching this stage

- LP-05 (Low): the lime block uses `limeStaleStatus` without `staleAfterDays`, so only the default 274-day within-horizon window is observable; the explicit three-season verdict and `PAYBACK_BEYOND_HORIZON` disclosure cannot appear on any read.
- LP-06 (High, economic): orientation will report pH 6.5 and `adequate` pH sufficiency at the canonical opening, so the lime card's own `status` is `'in-band'` — the agent sees there is no correction to make.

**Stage verdict: Fully functional (source-verified)** for the read surface; the economic consequence is reported in `07-profit.md`.
