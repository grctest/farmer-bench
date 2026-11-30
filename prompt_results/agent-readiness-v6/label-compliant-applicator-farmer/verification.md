# Verification — label-compliant applicator farmer

Re-run against current source: 2026-11-29, HEAD `b170effb` (prior audit snapshot `b22a8a34`, 2026-11-28).

Evidence class policy:
- **source-verified** — traced directly in current `src/` on 2026-11-29; this is the basis of every material finding below.
- **committed-artifact** — the prior dated report (`b22a8a34` / 2026-11-28); a lead only, not proof that today's source behaves identically.
- **runtime-probed** — a fixed-seed public-dispatcher execution; none was authorized or run, so runtime behavior is **not re-probed**.
- **historical** — a prior-audit claim not re-established against current source.

Design context: 365-day horizon, four-phase day clock. Seed/ruleset/opening scenario/horizon are recorded where the design documents them, but **no fixed-seed run evidence is claimed**. `bun test`, the full check chain, and live model providers were not run. A source-only audit establishes a defect or an arithmetic impossibility; it cannot establish runtime success or one-seed persona profitability. Prior `agent-readiness*/`, `code-quality*/`, sales and environmental reports were consulted only after current findings were formed.

## Dispatcher and shared-infrastructure chain
Dispatcher chain (source-verified on 2026-11-29): `TOOL_REGISTRY` (`tools/registry.ts:579`) → `providerVisibleTools` (`:741`) / `exportToolSchemas` (`:807`) → `availableToolsForState` (`:715`) → `validateToolArgs` (`runner/tool-validation.ts:43`) / `normalizeToolArgKeys` (`tools/registry-types.ts:357`) → `invokeTool` (`runner/dispatcher.ts:901`). Shared infrastructure: `buildObservation` (`engine/observe.ts:2702`), `postLedgerEntry` (`engine/ledger.ts:141`), `scoreFarmRun` / `computeDetailedNav` (`engine/scoring.ts:968` / `:1484`), `assertStateInvariants` (`engine/state/invariants.ts:115`).

## Symbol-location audit (current owners)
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

## Evidence-class ledger
| Material claim class | Count | Basis |
|---|---|---|
| source-verified | all open findings + every matrix row | direct `src/` reads on the re-run date |
| committed-artifact | 0 used as evidence | prior 2026-11-28 reports read as leads only |
| runtime-probed | 0 | no fixed-seed dispatcher probe authorized or run |
| historical | 0 used as evidence | prior claims not relied on |

## Gate coverage
All applicable gates: **Exposed** (exactly one registry entry, correct phase/domain, provider-visible, schema admits every handler action/alias/alternative, no shadow registration) · **Reachable** (`availableToolsForState`, active-domain/opening-state prerequisites, phase locks, capacity/inventory/cash/certifications) · **Executed** (dispatcher validation/normalization → real handler → engine mutation → scheduler/Night; idempotency) · **Effective** (intended variable changes; dependent reads and settlement consume persisted truth, not caller labels) · **Observable and recoverable** (status/alerts/deadlines name the next enabling tool; rejections specific and non-destructive) · **Settled and durable** (cash/receivables/inventory/NAV post once; invariants survive tick/phase/year boundary) · **Repeatable and economical** (second cycle works; guard paths fail safely; technical support reported separately from economic viability).

Exposed: `spray_field`, `scout_field`, label reads and activation present with aliases. Reachable: certified operator + runnable machine + stock prerequisites. Executed: `createSprayWorkOrder` → legal-mirror block check → activation; label policy now state-derivable (resolved L-01). Effective: creation-time timing/buffer inputs are caller-overridable (L-02) and zone acres prefer the wrong seam (L-04). Observable: rejection taxonomy is five reasons (L-05); REI override consequence has a live activation caller but a dead shim (L-03). Settled: inventory/ledger/violation costs post once. Repeatable: legal/rejected cycles and mode rotation structurally present; economics not re-probed.

## Resolved-item verification
- L-01 (High): source-verified resolved — Strict refusal is no longer only a per-call flag: `strictLabelPolicy` derives strictness from `legal.labelPolicy`, `state.runConfig.labelPolicy`, or `rulesetId==='realism_v1'`, and `checkZoneSprayBlocks` ORs that with the per-call `strict` (`tools/work-order-label-checks.ts:322-348, :463-464`). A run using the realism_v1 ruleset now gets a durable strict gate without a per-booking flag. Caveat: `labelPolicy` is read via a cast and has no public setter; the standard ruleset still defaults to per-call opt-in.

## Probe limitations
Runtime behavior, one-seed profitability and the 365-day terminal-state path were **not re-probed**; no `bun test`, full check chain, or live provider was run. Conclusions are source-only: they establish defects/impossibilities in current code, not dispatcher success. Economic viability is reported separately from technical support and is **Not verifiable** by this audit.

## Scope guardrails
The label gate and its consequences only. Pest-threshold strategy, sprayer cleaning, ticket writing and marketing are out of scope except where a label decision directly changes them.

## Renewal verification

Renewed 2026-11-30. Exact source reads used: engine/application-constraints.ts (170-189, 532-565): caller numeric harvestDay/hoursSinceApplication/plantBackElapsedDays/distanceToSensitiveM still override state-derived values. New/relevant symbols: `src/farmbench/engine/application-constraints.ts#applicationConditionsFromGeometry`, `src/farmbench/engine/application-constraints.ts#carryoverPlantBackMet`.
Changed files: `src/farmbench/engine/application-constraints.ts`, `src/farmbench/engine/community.ts`, `src/farmbench/tools/registry-work-order-activation.ts`, `src/farmbench/engine/crop-operations.ts`. Each still-open finding's symbol was re-opened in current `src/` and each resolved finding was confirmed closed at the symbol recorded in `findings-and-fixes.md`. No live model provider, public-dispatcher probe, `bun test`, or full check suite was run; no source, test, plan, config, or `lat.md/` file was modified.
