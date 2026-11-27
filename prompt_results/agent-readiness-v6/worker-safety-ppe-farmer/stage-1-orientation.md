# Stage 1 — Orientation (worker-safety and PPE farmer)

**Stage verdict: Fully functional (technical).** All four status reads are provider-visible, phase `'*'`, and state-derived; `get_safety_status` now discloses PPE stock, heat factor and strain exposure. No runtime probe; source-verified.

**Recorded context (not probed):** seed `1` example, `standard` ruleset, horizon 365 days.

## Evidence matrix

| Public tool/action | Exact schema / aliases | Registration & availability | Handler → engine mutation | Night / settlement | Observation / recovery | Evidence class & source |
|---|---|---|---|---|---|---|
| `get_safety_status` | read | `observeToolEntries` `src/farmbench/tools/registry/observe.ts:1359` | `hazards`, `ppeStock`, `heatFactor`, `strainExposure`, `enablingTool:'buy_ppe'` (:1381-1387) | — | names enabling tool | source-verified |
| `get_labour_compliance_status` | read | `complianceToolEntries` `src/farmbench/tools/registry/compliance.ts` | filing/coverage/payroll truth | Night compliance pass | deadlines | source-verified |
| `get_wellbeing_status` | read | `observeToolEntries` | owner/worker wellbeing | Night wellbeing pass | recovery guidance | source-verified |
| `get_bin_safety_status` | read | `src/farmbench/tools/registry/infrastructure.ts` | bin oxygen/crust/harness/observer state | — | `enablingTool` hints | source-verified |
| `get_observation` | read, paged | `observeToolEntries` order 0 | `buildObservation` (`src/farmbench/engine/observe.ts:2280`) | — | v6 observation views include PPE readiness (`lat.md/v6-remediation.md`) | source-verified |

## Complete trace

Each status entry resolves through the single `TOOL_REGISTRY` (`src/farmbench/tools/registry.ts:578`) and is provider-visible because `placeholder !== true` (:736). `invokeTool` normalizes aliases and validates before invoking at `dispatcher.ts:1434`. `get_safety_status` derives its heat factor from live `weather.tMaxC` via `heatInjuryFactor` (`src/farmbench/engine/safety-system.ts:73`) and per-worker strain via `workerStrainExposure` (:42), so the readout and Night rolls share one authority. No caller-supplied hazard label is trusted.

## Findings raised in this stage

- None. WSP-6 is closed in current source.
