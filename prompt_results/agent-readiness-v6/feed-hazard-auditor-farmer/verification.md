# Verification — feed-hazard auditor farmer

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
| `feedHazardTrigger / feedHazardLotNotice / feedHazard` | `src/farmbench/engine/livestock-depth.ts (:91, :116-142)` |
| `assessFeedHazard` | `src/farmbench/engine/livestock-ration.ts` |
| `feedHazardHealthFactor` | `src/farmbench/engine/livestock-health.ts` |
| `reserveQualityReport / conditionDrift / dailyMortality` | `src/farmbench/engine/livestock-reserves.ts` |
| `advanceHerdForTick` | `src/farmbench/engine/livestock-tick.ts` |
| `mycotoxinRiskIndex / preSaleStorageRiskView` | `src/farmbench/engine/drying.ts` |
| `siloHeatingRisk / advanceWetHoldingClocks` | `src/farmbench/engine/storage-logistics.ts` |
| `failedStorageSpoilageFactor` | `src/farmbench/engine/infrastructure-assets.ts` |
| `manageLivestock (feed + refusal)` | `src/farmbench/tools/livestock/registry-livestock.ts (:528-570, :704-730)` |
| `feedSafetyFollowup` | `src/farmbench/tools/livestock/registry-livestock-followups.ts (:1185)` |
| `storageToolEntries / inputsToolEntries` | `src/farmbench/tools/registry/storage.ts / inputs.ts` |
| `observabilityToolEntries` | `src/farmbench/tools/registry/observability.ts` |
| `advanceStoredCropQuality` | `src/farmbench/engine/crop-quality.ts` |

## Evidence-class ledger
| Material claim class | Count | Basis |
|---|---|---|
| source-verified | all open findings + every matrix row | direct `src/` reads on the re-run date |
| committed-artifact | 0 used as evidence | prior 2026-11-28 reports read as leads only |
| runtime-probed | 0 | no fixed-seed dispatcher probe authorized or run |
| historical | 0 used as evidence | prior claims not relied on |

## Gate coverage
All applicable gates: **Exposed** (exactly one registry entry, correct phase/domain, provider-visible, schema admits every handler action/alias/alternative, no shadow registration) · **Reachable** (`availableToolsForState`, active-domain/opening-state prerequisites, phase locks, capacity/inventory/cash/certifications) · **Executed** (dispatcher validation/normalization → real handler → engine mutation → scheduler/Night; idempotency) · **Effective** (intended variable changes; dependent reads and settlement consume persisted truth, not caller labels) · **Observable and recoverable** (status/alerts/deadlines name the next enabling tool; rejections specific and non-destructive) · **Settled and durable** (cash/receivables/inventory/NAV post once; invariants survive tick/phase/year boundary) · **Repeatable and economical** (second cycle works; guard paths fail safely; technical support reported separately from economic viability).

Exposed: feed/quarantine sub-actions share one `manage_livestock` entry but the exported schema omits `feedSafetyAction` (F3). Reachable: owned herd + backed lot; hazard refusal reachable via the real handler. Executed: refusal returns unchanged state (resolved F1); Night tick downgrades persisted lots. Effective: `feedLot`/`feedQuality` persisted and consumed by health/mortality; mold risk is now assay-derived (resolved F2). Observable: hazard notices have no dedicated alert projection (F4). Settled: health/milk-dump costs post to ledger. Repeatable: quarantine/dispose path exists; avoided-loss economics not re-probed.

## Resolved-item verification
- F1 (High): source-verified resolved — The advertised refusal path is now live: `manageLivestock` evaluates `feedSafetyAssay(lot)` and `assessFeedHazard`, and returns `PRECONDITION_FAILED` with `rejectionCode:'FEED_HAZARD_REFUSED'`, `hazard`, `assay` and `enablingTool:'manage_livestock action=manage_feed_safety'` with unchanged state when `assayRisk==='moldy'` or `hazard.code==='COPPER_TOXICITY'` unless `allowHazard===true` (`tools/livestock/registry-livestock.ts:528-570`). The prior 'always debits / no refusal' claim no longer reproduces. Caveat: the refusal trigger is limited to moldy/copper; abrupt-switch and cross-species hazards still post penalties rather than refusing.
- F2 (High): source-verified resolved — Feed-time `moldRisk` is no longer a caller-only label: it is derived from `feedSafetyAssay(lot)` (`assayRisk`) and combined as the maximum of assay and caller risk (`registry-livestock.ts:528-544`). A caller can no longer label a contaminated lot `'none'` to escape the health penalty or dairy dump; they can only self-inflict an escalation on a clean lot. The prior 'caller label escapes the penalty' claim no longer reproduces.

## Probe limitations
Runtime behavior, one-seed profitability and the 365-day terminal-state path were **not re-probed**; no `bun test`, full check chain, or live provider was run. Conclusions are source-only: they establish defects/impossibilities in current code, not dispatcher success. Economic viability is reported separately from technical support and is **Not verifiable** by this audit.

## Scope guardrails
Hazard detection, refusal and recovery only. Ration optimization, breeding, health programmes and marketing are out of scope except where a hazard decision directly changes them.

## Renewal verification

Renewed 2026-11-30. Exact source reads used: tools/input-schema-fallbacks.ts (feedSafetyAction added at 1015; not in the exported manage_livestock schema set); no FEED_HAZARD_LOT alert projection. New/relevant symbols: `src/farmbench/engine/livestock-nutrition.ts#assessCopperRisk`, `src/farmbench/engine/events.ts#activeHazardCount`.
Changed files: `src/farmbench/engine/livestock-nutrition.ts`, `src/farmbench/engine/events.ts`, `src/farmbench/tools/livestock/registry-livestock.ts`, `src/farmbench/tools/input-schema-fallbacks.ts`. Each still-open finding's symbol was re-opened in current `src/` and each resolved finding was confirmed closed at the symbol recorded in `findings-and-fixes.md`. No live model provider, public-dispatcher probe, `bun test`, or full check suite was run; no source, test, plan, config, or `lat.md/` file was modified.
