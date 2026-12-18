# Stage 9 - Observation and alerts

**Verdict: Partially functional.** Condition, load, service due and the theft
factors are disclosed through several live surfaces, and the "test-only
callers" claim is refuted. Gaps: `get_automation_status` lacks per-asset rule
binding and last Night run, `get_power_status` names the wrong enabling tool for
an outage, the camera worn threshold disagrees with the service-due authority,
and the automation desk's per-asset last run misses rule-driven executions.

Basis: seed `farmbench` · ruleset `realism_v1` · standard opening (10,000,000¢) ·
horizon 365 days / 1,460 ticks · no runtime probe (not re-probed).

## Evidence matrix

| Element | What the source shows | Evidence class |
|---|---|---|
| Tool/schema | `get_automation_status` (`*`), `get_power_status` (`*`), `get_security_status` (`*`, read-only), plus the observation returned by `get_observation`/prompt assembly. | source-verified |
| Registration / availability predicate | One entry each; read tools, no prerequisite. | source-verified |
| Handler | `operations.ts` orders 78/80; `farm-security.ts` order 96.5. | source-verified |
| Engine mutation | None: all are read-only projections. | source-verified |
| Scheduler / Night caller | Reads `extendedSystems.lastAutomationNight` written by `runNightAutomations`. | source-verified |
| Persisted state / invariants | Reads assets, rules, power, security controls and the last Night log; writes nothing. | source-verified |
| Observation | `projectAutomationView` (rules, assets with `ruleBound`, `lastRun`, load, labour, last Night); `projectInfrastructureView` (power, paused automation, perimeter factors); `v6ObservationViews().security` (camera count, worn count at ≤ 20, enabling tool). | source-verified |
| Ledger / NAV settlement | None (reads the theft factors, not the loss). | source-verified |
| Exact source symbol | `automationServiceObservation`, `automationAssetConditionAlerts`, `lowGeneratorReserveAlert`, `securityStatusView`, `projectAutomationView`, `projectInfrastructureView`, `v6ObservationViews` | source-verified |
| Evidence class | All rows source-verified; runtime not re-probed. | source-verified |

## Trace

- **Tool / schema.** Three status tools plus the observation. `get_power_status`
  takes an optional `generatedKwh`; the others take no required argument.
- **Registration / availability.** All phase `*`, so a camera can be inspected
  in any phase, including Night (read-only).
- **Handler.** See matrix.
- **Engine mutation.** None.
- **Scheduler / Night caller.** The last Night log is the only execution
  evidence.
- **Persisted state / invariants.** No writes.
- **Observation.** `get_automation_status` publishes rules, ruleAssets,
  assetEffects, exchange, assets (with `wornOut`, `serviceDue`, `enablingTool`),
  profiles, total load, backup capacity, labour, service summary, condition
  alerts and the security block (`camerasPowered`, `theftDeterrenceFactor`,
  `cameraEffect`, note). `get_power_status` publishes the power seam,
  `available`, generator data, switch condition, low-reserve alert, export
  quote, last Night executions and `enablingTool`.
- **Ledger / NAV.** No settlement here; the deterrent factor is visible before
  the theft settles.
- **Exact source symbol / evidence.** See matrix - source-verified.

## Stage checks

| Check | Result |
|---|---|
| `get_automation_status` discloses camera condition | PASS (`assets[].conditionPct`, `service`, `conditionAlerts`) |
| ... load | PASS (`totalLoadKw`) |
| ... rule | PARTIAL: rules are listed, but per-asset binding is not in the tool (only in the observation view) |
| ... last execution | PARTIAL: not in this tool; `get_power_status.lastNightExecutions` carries it |
| ... next tool | PASS: `service_automation` when due; buy hints in advisories |
| `get_power_status` discloses grid, generator, reserve, availability | PASS |
| `buildObservation` discloses the camera | PASS (`infrastructure.automation`, `infrastructure.perimeter`, `v6.security`) |
| Condition/service alerts exist and name an enabling tool | PASS (`automationAssetConditionAlerts`, `lowGeneratorReserveAlert`) |
| `automationServiceObservation` / `automationAssetConditionAlerts` / `lowGeneratorReserveAlert` are test-only | **REFUTED**: live callers are `operations.ts:917-918` (status), `operations.ts:1017` (power status), `observe-views.ts:2707` (automation view), `observe-views.ts:5080` (alert fan-in) and `observe-views.ts:5035` (generator reserve). |
| Camera worn threshold is single-sourced | FAIL (SC-14): 20 in `observe.ts`, 10 in `automation-assets.ts` |
| Per-asset last run matches the execution log | FAIL (SC-15): only `asset:<id>` is matched, rule-driven executions are stored under the rule id |

## Findings

- **SC-13 (Low):** wrong `enablingTool` in `get_power_status`; missing
  paused-automation detail there and missing binding/last-run in
  `get_automation_status`.
- **SC-14 (Low):** 20 vs 10 camera condition threshold.
- **SC-15 (Low):** `lastRun` lookup misses rule-driven executions.
