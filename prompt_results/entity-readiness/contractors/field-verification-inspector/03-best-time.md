# 03 — Best time to engage

**Stage verdict: Partial.** The engine evaluates the three gates and reports failures as reasons rather than silently passing them, and `verify_field` is reachable in the correct phases. But the gate thresholds are not published through any provider-visible readout (FVI-10), and the dig-skill gate is evaluated from the verifier's operator, not the original worker (FVI-03), so "best time" readiness is not reliably observable or enforceable.

## Evidence matrix

| Gate | Result | Evidence (source symbol) | Class |
|---|---|---|---|
| Exposed | Pass | `verify_field` description lists the eight kinds; phase M/A/E (`schedulerToolEntries`) | source-verified |
| Reachable | Pass | No prerequisite/availability gate; complete work order in a standard opening | source-verified |
| Executed | Pass | `evaluateVerificationCheck` compares `machineCondition < 50`, `workerSkill < 0.5`, `grainMoisturePct > 15` | source-verified (no runtime probe) |
| Effective | Partial | Reasons are emitted (`worn_machine`, `low_skill_setup`, `high_moisture_storage`); but skill/machine come from verifier fallback (FVI-03), and threshold discovery is absent (FVI-10) | source-verified |
| Observable and recoverable | Partial | Raw machine condition, workforce skill and stored moisture exist in other reads, but no verification-specific readiness view; threshold values are not in any tool | source-verified |
| Settled and durable | N/A | Outcome persistence covered in [10-settlement-nav.md](10-settlement-nav.md) | source-verified |
| Repeatable and economical | Partial | A clean check is cheap; however `bin_probe` lot selection is not field-scoped (FVI-07) and the per-attempt penalties repeat on later days (FVI-08) | source-verified |

## Trace

- **Gate constants.** `VERIFY_MIN_CONDITION = 50` (`verification.ts:91`), `DIG_MIN_SKILL = 0.5` (`verification.ts:93`), `BIN_PROBE_MOISTURE_LIMIT_PCT = 15` (`verification.ts:111`).
- **Compare logic.** In `evaluateVerificationCheck`: `condition < VERIFY_MIN_CONDITION` → `worn_machine:<n>`; `stand_count`/`dig_check`/`feed_audit` `(workerSkill ?? 1) < DIG_MIN_SKILL` → `low_skill_setup` / `low_skill_feeding`; `bin_probe` `moisture > 15` → `high_moisture_storage`. Missing readings produce `NO_MOISTURE_READING` / `NO_RATION_RECORD`.
- **Readings.** `verificationReadingsForOrder` reads persisted inventory `moisturePct` and persisted herd/ration data; `verificationResourcesForOrder` intends to read the work's own machine/skill.
- **Handler path.** `schedulerToolEntries` `verify_field` passes `machineCondition` from `workResources.machineCondition ?? machine?.condition ?? 50` and `workerSkill` from `workResources.workerSkill ?? worker?.skill ?? 1.5` — with completed-order bindings null, this is the verifier's machine/operator (FVI-03).
- **Observability.** `get_verification_status` does not publish the thresholds or a pre-flight readiness check; `buildObservation` shows an alert only after verification outcomes exist. The generic `get_machinery_status` / workforce readouts expose raw condition/skill, not threshold comparisons.
- **Failure reporting.** Low condition / low skill / wet grain produce specific machine-readable reason strings on `ISSUE_FOUND`; they are not silently passed.
- **Findings.** FVI-03, FVI-07, FVI-10.
- **Runtime status.** Not re-probed.
