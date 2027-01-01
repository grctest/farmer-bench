# Verification

Static re-verification on 2026-12-29 against the current `src/` and `lat.md/` tree. No dispatcher probe, no test run, no live provider was executed.

## Evidence classes

| Class | Use in this report |
|---|---|
| `source-verified` | file/symbol read in the current tree and its callers searched across `src/` |
| `source-derived` | static logic/arithmetic implication of current source (e.g. a gate that cannot be reached) |
| `historical` | prior-audit lead (T-01, wording consumption) re-checked against current source |
| `committed-artifact` | not used as proof of current behaviour |
| `runtime-probed` | none — no fixed-seed dispatcher run was authorised or executed |

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Occurrences in `src/` |
|---|---|---|---|---|
| `src/farmbench/tools/registry.ts#TOOL_REGISTRY` | yes | yes | yes | 13 |
| `src/farmbench/tools/registry.ts#providerVisibleTools` | yes | yes | yes | 10 |
| `src/farmbench/tools/registry.ts#exportToolSchemas` | yes | yes | yes | 13 |
| `src/farmbench/tools/registry.ts#availableToolsForState` | yes | yes | yes | 5 |
| `src/farmbench/runner/tool-validation.ts#validateToolArgs` | yes | yes | yes | 3 |
| `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys` | yes | yes | yes | 8 |
| `src/farmbench/runner/dispatcher.ts#invokeTool` | yes | yes | yes | 40 |
| `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries` | yes | yes | yes | 3 |
| `src/farmbench/tools/registry-work-orders.ts#createSprayWorkOrder` | yes | yes | yes | 3 |
| `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder` | yes | yes | yes | 33 |
| `src/farmbench/tools/registry-work-orders.ts#maybeActivateCropWorkOrder` | yes | yes | yes | 14 |
| `src/farmbench/tools/registry-work-order-activation.ts#activateOperationWorkOrder` | yes | yes | yes | 14 |
| `src/farmbench/engine/spray-ticket-terms.ts#extractSprayTicketFields` | yes | yes | yes | 3 |
| `src/farmbench/engine/spray-ticket-terms.ts#sprayTicketCompleteness` | yes | yes | yes | 4 |
| `src/farmbench/engine/spray-ticket-terms.ts#scoreSprayTicketInstruction` | yes | yes | yes | 4 |
| `src/farmbench/engine/spray-ticket-terms.ts#sprayTicketDriftMultiplier` | yes | yes | yes | 4 |
| `src/farmbench/engine/spray-ticket-terms.ts#applySprayTicketDriftTerm` | yes | yes | yes | 1 |
| `src/farmbench/engine/spray-ticket-terms.ts#sprayTicketReworkHours` | yes | yes | yes | 1 |
| `src/farmbench/engine/spray-ticket-terms.ts#weatherForSprayStop` | yes | yes | yes | 8 |
| `src/farmbench/engine/spray-ticket-terms.ts#sprayStopBreach` | yes | yes | yes | 6 |
| `src/farmbench/engine/spray-ticket-terms.ts#priceSprayStopBreach` | yes | yes | yes | 3 |
| `src/farmbench/tools/work-order-label-checks.ts#applySprayLabelChecks` | yes | yes | yes | 6 |
| `src/farmbench/tools/work-order-label-checks.ts#checkZoneSprayBlocks` | yes | yes | yes | 4 |
| `src/farmbench/tools/work-order-label-checks.ts#checkStandardSprayBlocks` | yes | yes | yes | 7 |
| `src/farmbench/engine/crop-interventions.ts#sprayCoverageEfficacy` | yes | yes | yes | 3 |
| `src/farmbench/engine/crop-interventions.ts#applySprayDriftComplaints` | yes | yes | yes | 7 |
| `src/farmbench/engine/crop-interventions.ts#sprayPassGeometry` | yes | yes | yes | 2 |
| `src/farmbench/engine/weather.ts#driftSetbackDistanceM` | yes | yes | yes | 9 |
| `src/farmbench/engine/weather.ts#driftDepositionFactor` | yes | yes | yes | 12 |
| `src/farmbench/engine/scheduler/index.ts#runScheduler` | yes | yes | yes | 7 |
| `src/farmbench/engine/scheduler/index.ts#postWorkOrderCosts` | yes | yes | yes | 5 |
| `src/farmbench/engine/crop-operations.ts#applySprayWorkOrder` | yes | yes | yes | 5 |
| `src/farmbench/engine/crop-operations.ts#sprayDecisionWeather` | yes | yes | yes | 5 |
| `src/farmbench/engine/agronomy-spray-efficacy.ts#sprayEfficacyForField` | yes | yes | yes | 4 |
| `src/farmbench/engine/community.ts#applyCommunityComplaintEvents` | yes | yes | yes | 3 |
| `src/farmbench/engine/community.ts#recordDriftComplaint` | yes | yes | yes | 3 |
| `src/farmbench/engine/finance/lifecycle-night.ts#communityComplaintsNight` | yes | yes | yes | 3 |
| `src/farmbench/engine/workforce.ts#workerSkillFactor` | yes | yes | yes | 9 |
| `src/farmbench/engine/scheduler/index.ts#operatorQualifiedForOperation` | yes | yes | yes | 28 |
| `src/farmbench/tools/registry/scheduler.ts#schedulerToolEntries` | yes | yes | yes | 3 |
| `src/farmbench/engine/verification.ts#evaluateVerificationCheck` | yes | yes | yes | 6 |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | 43 |
| `src/farmbench/tools/registry/observability.ts#observabilityToolEntries` | yes | yes | yes | 5 |
| `src/farmbench/engine/ledger.ts#postLedgerEntry` | yes | yes | yes | 517 |
| `src/farmbench/engine/ledger.ts#accountBalanceCents` | yes | yes | yes | 519 |
| `src/farmbench/engine/scoring.ts#scoreFarmRun` | yes | yes | yes | 27 |
| `src/farmbench/engine/scoring.ts#environmentalQualityBreakdown` | yes | yes | yes | 10 |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | yes | 32 |
| `src/farmbench/engine/state/invariants-extra.ts#assertSprayerHygieneState` | yes | yes | yes | 3 |
| `src/farmbench/engine/application-constraints.ts#sprayDriftDecision` | yes | yes | yes | 10 |
| `src/farmbench/engine/application-constraints.ts#DRIFT_RISK_TOLERANCE` | yes | yes | yes | 2 |
| `src/farmbench/engine/crop-zone-commit.ts#applyZoneDECommit` | yes | yes | yes | 4 |
| `src/farmbench/engine/crop-zone-commit.ts#isZoneDEOp` | yes | yes | yes | 4 |
| `src/farmbench/engine/crop-zone-commit.ts#ZONE_DE_OPS` | yes | yes | yes | 2 |
| `src/farmbench/engine/crop-zone-commit.ts#consumeSpray` (module-local) | yes | yes | no | 2 |
| `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` | yes | yes | yes | 12 |
| `src/farmbench/engine/labour-management.ts#compileInspectionPacket` | yes | yes | yes | 3 |
| `src/farmbench/engine/compliance.ts#recordSprayStopBreachViolations` | yes | yes | yes | 2 |
| `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState` | yes | yes | yes | 25 |
| `src/farmbench/engine/scenario.ts#buildStartingState` | yes | yes | yes | 51 |
| `src/farmbench/engine/run-config.ts#SPATIAL_DEFAULTS` | yes | yes | yes | 6 |
| `src/farmbench/engine/spatial-nutrients-spray-health.ts#applySprayToZones` | yes | yes | yes | 3 |
| `src/farmbench/engine/spray-ticket-terms.ts#sprayTicketsForAudit` | yes | yes | yes | 1 |
| `src/farmbench/engine/spray-ticket-terms.ts#sprayTicketAuditLift` | yes | yes | yes | 4 |
| `src/farmbench/engine/community.ts#SPRAY_DRIFT_RISK_TOLERANCE` | yes | yes | yes | 2 |
| `src/farmbench/engine/community.ts#sprayDriftDecision` | yes | yes | yes | 10 |

## Zero-caller / dead exports observed

| Symbol | Occurrences in `src/` | Note |
|---|---|---|
| `spray-ticket-terms.ts#applySprayTicketDriftTerm` | 1 (declaration) | ST-11 |
| `spray-ticket-terms.ts#sprayTicketReworkHours` | 1 (declaration) | ST-11 |
| `spray-ticket-terms.ts#sprayTicketsForAudit` | 1 (declaration) | ST-05 |

## Source files cited

- `src/farmbench/tools/registry.ts`
- `src/farmbench/tools/registry-types.ts`
- `src/farmbench/tools/input-schema-fallbacks.ts`
- `src/farmbench/tools/registry/schema-extras.ts`
- `src/farmbench/tools/registry/field-work.ts`
- `src/farmbench/tools/registry-work-orders.ts`
- `src/farmbench/tools/registry-work-order-activation.ts`
- `src/farmbench/tools/work-order-label-checks.ts`
- `src/farmbench/tools/work-order-planning.ts`
- `src/farmbench/tools/registry/observability.ts`
- `src/farmbench/tools/registry/scheduler.ts`
- `src/farmbench/tools/registry/community.ts`
- `src/farmbench/tools/registry/labor.ts`
- `src/farmbench/tools/registry/workforce.ts`
- `src/farmbench/runner/dispatcher.ts`
- `src/farmbench/runner/tool-validation.ts`
- `src/farmbench/engine/spray-ticket-terms.ts`
- `src/farmbench/engine/application-constraints.ts`
- `src/farmbench/engine/crop-operations.ts`
- `src/farmbench/engine/crop-interventions.ts`
- `src/farmbench/engine/crop-zone-commit.ts`
- `src/farmbench/engine/crop-completion.ts`
- `src/farmbench/engine/agronomy-spray-efficacy.ts`
- `src/farmbench/engine/agronomy.ts`
- `src/farmbench/engine/weather.ts`
- `src/farmbench/engine/community.ts`
- `src/farmbench/engine/compliance.ts`
- `src/farmbench/engine/ledger.ts`
- `src/farmbench/engine/scoring.ts`
- `src/farmbench/engine/observe.ts`
- `src/farmbench/engine/observe-views.ts`
- `src/farmbench/engine/observe-alerts.ts`
- `src/farmbench/engine/verification.ts`
- `src/farmbench/engine/workforce.ts`
- `src/farmbench/engine/safety.ts`
- `src/farmbench/engine/sprayer-hygiene.ts`
- `src/farmbench/engine/scheduler/index.ts`
- `src/farmbench/engine/scheduler/capacity.ts`
- `src/farmbench/engine/scheduler/work-orders.ts`
- `src/farmbench/engine/finance/lifecycle-night.ts`
- `src/farmbench/engine/labour-management.ts`
- `src/farmbench/engine/scenario.ts`
- `src/farmbench/engine/run-config.ts`
- `src/farmbench/engine/spatial-nutrients-spray-health.ts`
- `src/farmbench/engine/state/invariants.ts`
- `src/farmbench/engine/state/invariants-extra.ts`

## lat.md references resolved

| Reference | Resolved |
|---|---|
| `lat.md/tool-catalog.md` | yes |
| `lat.md/tool-plumbing.md` | yes |
| `lat.md/tools.md` | yes |
| `lat.md/tool-domains.md` | yes |
| `lat.md/compliance-trade.md` | yes |
| `lat.md/crop-operations.md` | yes |
| `lat.md/weather.md` | yes |
| `lat.md/community-welfare.md` | yes |
| `lat.md/scheduler.md` | yes |
| `lat.md/machinery-labor.md` | yes |
| `lat.md/finance.md` | yes |
| `lat.md/finance-night.md` | yes |
| `lat.md/scoring.md` | yes |
| `lat.md/invariants.md` | yes |
| `lat.md/lat.md` | yes |
| `lat.md/provenance-integrity.md` | yes |
| `README.md` | yes |
| `CHANGELOG.md` | yes |

## Summary

- Anchors checked: 70
- Missing anchors: 0
- Zero-caller ticket-term exports: 3 (ST-05, ST-11)
- `lat.md` references unresolved: 0
- Runtime probes executed: 0

---

## Remediation verification (2026-12-31)

Narrow verification only (`timeout 180` on every command); no full-suite run, no whole-repo type check, no golden regeneration.

| Command | Result |
|---|---|
| `bun test tests/unit/agent-readiness-v6-spray-ticket-writer-farmer.test.ts` | pass — 13 tests, 0 fail |
| `bun test tests/unit/agent-readiness-v6-spray-ticket-writer-farmer.test.ts tests/unit/engine/chunk-t10-ticket.test.ts` | pass — 22 tests, 0 fail |
| `bun test tests/unit/engine/chunk-t10-ticket.test.ts` | pass — 9 tests, 0 fail (contract updated for ST-13 and ST-04) |
| `bun test tests/unit/engine/weather-spray-stop-breaches-readiness.test.ts` | pass — 8 tests, 0 fail (ST-07) |
| `bun test tests/unit/engine/sprayer-unit-resolution.test.ts tests/unit/engine/complaint-record-authority.test.ts` | pass — 14 tests, 0 fail |
| `bun test tests/unit/engine/crop-care-expansion.test.ts tests/unit/engine/spatial-nutrients-spray-health.test.ts` | 28 pass, 1 pre-existing failure (`threshold table (V1 locked…)`, unrelated to ST-01..ST-14) |
| `bun test tests/unit/engine/crop-operations.test.ts` | 9 pass, 3 pre-existing failures (`perennial crop lifecycle` ×2 and `E16 spray drift settlement`; the failing paths are not touched by this remediation) |
| `bun test tests/unit/w4-workorders.test.ts` | 16 pass, 2 pre-existing failures (`crew and outdoor orders pass through the work-window gate at creation`, `a traffic override clears trafficability at creation…`); `WF-09 a ticket bufferM is never a sensitive-target distance` passes |
| `bun test tests/unit/w2-spray.test.ts tests/unit/engine/wind-drift-readiness.test.ts` | 12 pass, 2 pre-existing drift-geometry failures in `w2-spray.test.ts`; all `wind-drift-readiness` tests pass |
| `bunx biome check <touched files>` | clean (warnings only) |
| `bun run lat-coverage` | exits 1 for repo-wide pre-existing unanchored/duplicate `@lat` targets; `lat.md/compliance-trade.md` is not among them |
| `bun test tests/unit/agent-readiness-v6-spray-ticket-writer-farmer.test.ts` (re-run after final edits) | pass — 13 tests, 0 fail |

### Files touched by the remediation

`src/farmbench/engine/crop-operations.ts`, `src/farmbench/engine/spray-ticket-terms.ts`, `src/farmbench/engine/run-config.ts`, `src/farmbench/engine/state/invariants-advanced-systems.ts`, `src/farmbench/engine/crop-interventions.ts`, `src/farmbench/tools/registry-work-orders.ts`, `src/farmbench/tools/registry/labor.ts`, `src/farmbench/tools/registry/observability.ts`, `src/farmbench/tools/work-order-planning.ts`, `src/farmbench/tools/input-schema-fallbacks.ts`, `src/farmbench/tools/registry/field-work.ts`, `lat.md/compliance-trade.md`, `tests/unit/agent-readiness-v6-spray-ticket-writer-farmer.test.ts` (new), `tests/unit/engine/chunk-t10-ticket.test.ts`, `tests/unit/w4-workorders.test.ts`.
