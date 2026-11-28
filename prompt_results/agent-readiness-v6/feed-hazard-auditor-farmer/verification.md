# Verification — feed-hazard auditor farmer

Evidence class policy (re-run 2026-11-28, current `src/` at `b22a8a34`):
- **source-verified** — traced directly in current `src/` on 2026-11-28; this is the basis of every material finding below.
- **committed-artifact** — a prior dated report (2026-11-27); a lead only, not proof that today's source behaves identically.
- **runtime-probed** — a fixed-seed public-dispatcher execution; none was authorized or run, so runtime behavior is **not re-probed**.
- **historical** — a prior-audit claim not re-established against current source.

Design context: 365-day horizon, four-phase day clock. Seed/ruleset/opening scenario/horizon are recorded where the design documents them, but **no run evidence is claimed**. `bun test`, the full check chain, and live model providers were not run. A source-only audit can establish a defect or an arithmetic impossibility; it cannot establish runtime success or one-seed profitability. Prior `agent-readiness*/` / `code-quality*/` reports were consulted only after current findings were formed.

## Dispatcher and shared-infrastructure chain
Dispatcher chain (source-verified): `TOOL_REGISTRY` (`tools/registry.ts:578`) → `providerVisibleTools` (`:736`) / `exportToolSchemas` (`:802`) → `availableToolsForState` (`:714`) → `validateToolArgs` (`runner/tool-validation.ts:39`) / `normalizeToolArgKeys` (`tools/registry-types.ts:325`) → `invokeTool` (`runner/dispatcher.ts:835`). `buildObservation` is at `engine/observe.ts:2377`; `postLedgerEntry` at `engine/ledger.ts:141`; `scoreFarmRun` / `computeDetailedNav` at `engine/scoring.ts:968` / `:1484`; `assertStateInvariants` at `engine/state/invariants.ts:106`.

## Symbol-location audit (current owners)
| Symbol | Current location |
|---|---|
| `feedHazardTrigger / feedHazardLotNotice / feedHazard` | `src/farmbench/engine/livestock-depth.ts (:108, :116-139)` |
| `assessFeedHazard` | `src/farmbench/engine/livestock-ration.ts` |
| `feedHazardHealthFactor` | `src/farmbench/engine/livestock-health.ts` |
| `reserveQualityReport / conditionDrift / dailyMortality` | `src/farmbench/engine/livestock-reserves.ts` |
| `advanceHerdForTick` | `src/farmbench/engine/livestock-tick.ts (:663)` |
| `mycotoxinRiskIndex / preSaleStorageRiskView` | `src/farmbench/engine/drying.ts` |
| `siloHeatingRisk / advanceWetHoldingClocks` | `src/farmbench/engine/storage-logistics.ts` |
| `failedStorageSpoilageFactor` | `src/farmbench/engine/infrastructure-assets.ts` |
| `manageLivestock` | `src/farmbench/tools/livestock/registry-livestock.ts (:524-703)` |
| `feedSafetyFollowup` | `src/farmbench/tools/livestock/registry-livestock-followups.ts:1179` |
| `storageToolEntries / inputsToolEntries` | `src/farmbench/tools/registry/storage.ts / inputs.ts` |
| `observabilityToolEntries` | `src/farmbench/tools/registry/observability.ts` |
| `advanceStoredCropQuality` | `src/farmbench/engine/crop-quality.ts` |

## Evidence-class ledger
| Material claim class | Count | Basis |
|---|---|---|
| source-verified | all findings + matrix rows | direct `src/` reads on the re-run date |
| committed-artifact | 0 used as evidence | prior 2026-11-27 reports read as leads only |
| runtime-probed | 0 | no fixed-seed dispatcher probe authorized/run |
| historical | 0 used as evidence | prior claims not relied on |

## Gate coverage
All applicable gates: **Exposed** (exactly one registry entry, correct phase/domain, provider-visible, schema admits every handler action/alias), **Reachable** (`availableToolsForState`, prerequisites, phase locks, capacity/cash), **Executed** (dispatcher validation/normalization → handler → engine; scheduler/Night callers live), **Effective** (persisted truth, not caller labels, consumed by dependents and every sale outlet), **Observable and recoverable** (status/alerts name the next enabling tool; rejections non-destructive), **Settled and durable** (ledger/NAV post once; invariants survive tick/phase/year), **Repeatable and economical** (second cycle works; technical support reported separately from economic viability).

Exposed: feed/quarantine sub-actions share one `manage_livestock` entry but the schema omits `feedSafetyAction` (F3). Reachable: requires livestock + owned lot; hazard sub-actions reachable only via permissive validation. Executed: feed handler debits/penalizes rather than refusing (F1); Night tick downgrades persisted lots. Effective: `feedLot`/`feedQuality` persisted and consumed by health/mortality; feed-time mold label is caller-supplied (F2). Observable: storage/hazard notices generic (F4). Settled: health/milk-dump costs post to ledger. Repeatable: quarantine/dispose path exists; avoided-loss economics not re-probed.

## Probe limitations
Runtime behavior, one-seed profitability, and the 365-day terminal-state path were **not re-probed**; no `bun test`, full check chain, or live provider was run. Conclusions are source-only: they establish defects/impossibilities in current code, not dispatcher success. Economic viability is reported separately from technical support and is **Not verifiable** by this audit.

## Scope guardrails
Hazard detection, refusal and recovery only. Ration optimization, breeding, health programmes and marketing are out of scope except where a hazard decision directly changes them.
