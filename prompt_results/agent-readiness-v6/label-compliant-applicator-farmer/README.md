# label-compliant applicator farmer — agent-readiness audit (v6, re-run)

Overall verdict: **Partially functional**. Technical support is **partially functional — strict refusal can now derive from run state (ruleset/realm or labelPolicy), but the gate still trusts caller-supplied timing and buffer values at creation, `reiEntryOutcome` remains a dead shim, zone-acre lookup prefers `field.zones` for shared ids, and the blocking taxonomy now includes a fifth reason**. Economic viability is **Not verifiable by source alone**.

Re-run against current source: 2026-11-29, HEAD `b170effb` (prior audit snapshot `b22a8a34`, 2026-11-28).

Evidence class policy:
- **source-verified** — traced directly in current `src/` on 2026-11-29; this is the basis of every material finding below.
- **committed-artifact** — the prior dated report (`b22a8a34` / 2026-11-28); a lead only, not proof that today's source behaves identically.
- **runtime-probed** — a fixed-seed public-dispatcher execution; none was authorized or run, so runtime behavior is **not re-probed**.
- **historical** — a prior-audit claim not re-established against current source.

Design context: 365-day horizon, four-phase day clock. Seed/ruleset/opening scenario/horizon are recorded where the design documents them, but **no fixed-seed run evidence is claimed**. `bun test`, the full check chain, and live model providers were not run. A source-only audit establishes a defect or an arithmetic impossibility; it cannot establish runtime success or one-seed persona profitability. Prior `agent-readiness*/`, `code-quality*/`, sales and environmental reports were consulted only after current findings were formed.

## Persona
A label lawyer checking every product label for rate, crop, stage, buffer, drift, pollinator, re-entry and resistance rules before any application leaves the tank. The label gate is the whole edge.

## Scope
The label gate and its consequences only. Pest-threshold strategy, sprayer cleaning, ticket writing and marketing are out of scope except where a label decision directly changes them.

## Stage documents
| Stage | File | Technical verdict |
|---|---|---|
| Orientation | stage-1-orientation.md | Partially functional |
| Label table | stage-2-label-table.md | Fully functional |
| Gate checks | stage-3-gate-checks.md | Partially functional |
| Zone blocks | stage-4-zone-blocks.md | Partially functional |
| Rejection taxonomy | stage-5-rejection-taxonomy.md | Partially functional |
| Consequences | stage-6-consequences.md | Partially functional |
| Profit and repeatability | stage-7-profit-and-repeatability.md | Not verifiable |

## Supporting documents
- `findings-and-fixes.md` — ranked findings with open/resolved status, exact source-symbol fixes, positive/negative regression scenarios, and now-fixed items.
- `verification.md` — evidence classes, symbol-location audit, gate coverage and probe limitations.

## Key symbol index (current owners)
| Symbol | Current location |
|---|---|
| `CROP_PROTECTION_LABELS / checkApplicationLabel / applicationViolationReasons / LABEL_VIOLATION_CODE / protectionProductLabel` | `src/farmbench/engine/application-constraints.ts` |
| `CROP_STAGE_LADDER / stageAllowed / DRIFT_MIN_WIND_MPH / bufferMet / reiUntilTickFromHours / resistanceFactorAfterSpray` | `src/farmbench/engine/application-constraints.ts` |
| `REI_OVERRIDE_MODES` | `src/farmbench/engine/state/foundation-seams.ts` |
| `reiEntryBlocked / reiOverrideConsequence` | `src/farmbench/engine/application-constraints.ts` |
| `reiEntryOutcome (dead shim)` | `src/farmbench/engine/crop-interventions.ts (:359)` |
| `strictLabelPolicy / applySprayLabelChecks / checkZoneSprayBlocks / checkStandardSprayBlocks / BLOCKING_LABEL_REASONS / STRICT_BLOCKING_LABEL_REASONS` | `src/farmbench/tools/work-order-label-checks.ts (:276-312, :322-348, :463-464)` |
| `createSprayWorkOrder` | `src/farmbench/tools/registry-work-orders.ts` |
| `sprayLegalContextWithBuffer` | `src/farmbench/tools/work-order-planning.ts (:395-411, :461-482)` |
| `activateOperationWorkOrder` | `src/farmbench/tools/registry-work-order-activation.ts` |
| `resolveZoneRequest / acresForZoneCreate` | `src/farmbench/tools/registry-work-order-zones.ts (:66-79, :213-217)` |
| `fieldWorkToolEntries / sprayThresholdBlock / withRecordedSprayMode / w3ReadToolEntries` | `src/farmbench/tools/registry/field-work.ts, field-work-resistance.ts, w3-read-tools.ts` |
| `applySprayWorkOrder / sprayCoverageEfficacy / applySprayDriftComplaints` | `src/farmbench/engine/crop-operations.ts, crop-interventions.ts` |
| `driftComplaintRisk / recordNeighbourComplaint / driftDepositionFactor` | `src/farmbench/engine/community.ts, weather.ts` |
| `recordViolation / buildObservation / postLedgerEntry / scoreFarmRun / assertStateInvariants` | `src/farmbench/engine/compliance.ts, observe.ts (:2702), ledger.ts (:141), scoring.ts (:968), state/invariants.ts (:115)` |

## Re-run summary
Open findings carried forward (source-verified): **4**. Now-fixed/resolved since `b22a8a34`: **1** (L-01 (High)). Evidence labels: source-verified / committed-artifact / runtime-probed / historical (definitions above).

## Renewal (current source, 2026-11-30)

**Current verdict: Partially functional.** Re-audited against current `src/farmbench` (post-remediation working tree); earlier dates/commit metadata above are **historical** and prior status was never inherited.

**Core gaps (current):** Open findings: High 1, Medium 2, Low 1. Resolved since prior audit: none confirmed.

Runtime behavior was not re-probed; economic viability is not verifiable from source alone. Resolved findings and their exact closing symbols are listed in `findings-and-fixes.md`; the stage verdicts in the index above were renewed against current `src/`.
