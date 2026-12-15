# Prompt: field entrance (FarmBench individual-entity audit)

You are auditing FarmBench for agentic readiness under **one narrow entity: the `field_entrance` infrastructure asset (due every 180 days)**. The question is whether **one field entrance** is simulated end to end: registration, the 180-day inspection, condition decay, night failure and the field it blocks, construction repair, weather damage, observation, NAV write-down and the work-order interaction that makes a failed entrance stop fieldwork.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md` and `lat.md/tools.md` as the current implementation map (`lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md` and `lat.md/navigation.md` are absent from this checkout); do not read `plans/` or `deferred/` to establish current status.

Focus especially on:

- `lat.md/land-water.md` — Drainage; Farm utilities; Farm security; Parcels and ownership.
- `lat.md/scoring.md`, `lat.md/finance-night.md` — Structure write-downs, failed-storage spoilage and Night posting.
- `lat.md/environmental-systems.md` — Infrastructure damage and storm outage integration.
- `lat.md/machinery-labor.md`, `lat.md/tool-catalog.md` — `construct` work, infrastructure and security tools.
- `lat.md/state-model.md`, `lat.md/invariants.md`, `lat.md/simulation.md` — State, observation and tick ordering.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders and the public tool surface are supposed to work, and what a complete field entrance entity is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent playing a full 365-day season responsible for a field entrance. Choose and record a fixed seed, ruleset, opening scenario and horizon. The agent inspects on the 180-day clock, watches condition and overdue days, books a construction repair, and verifies a blocked work order becomes executable again. The entrance is decaying physical state, not a scheduling strategy.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, sales or environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility such as a harvest window falling outside the horizon, but it cannot prove that a dispatcher path succeeds.

## 3. Trace the entire end-to-end operational loop for field entrance (infrastructure asset)

Classify a stage as **fully functional** only when all applicable gates pass:

- **Exposed** — exactly one registry entry; correct phase/domain; provider-visible; exported schema admits every handler action, argument, alias and required alternative; no placeholder or shadow registration.
- **Reachable** — `availableToolsForState`, active-domain/opening-state prerequisites, phase locks, capacity, inventory, cash, certifications and enabling tools let a correct agent arrive without hidden state or caller-forged values.
- **Executed** — dispatcher validation, normalization and idempotency route to the real handler; synchronous actions mutate state; work orders bind qualified resources or queue with an actionable activation path; scheduler/Night systems actually run.
- **Effective** — the intended production, quality, risk, compliance or economic variable changes; dependent reads and settlement consume persisted truth rather than caller labels; every sale outlet enforces the same gates.
- **Observable and recoverable** — observations, status tools, alerts, deadlines and opportunities disclose state, prerequisites and the next enabling tool; rejection codes are specific and non-destructive; retry and recovery paths work.
- **Settled and durable** — cash, receivables, inventory and NAV post once; invariants and snapshots survive the next tick, phase and year boundary; scoring includes the relevant assets and liabilities.
- **Repeatable and economical** — a second cycle or equivalent season path works, guard paths fail safely, and a fixed-seed 365-day run can reach terminal state without harness faults. Report technical support and economic viability separately; neither generic reference profitability nor one seed establishes entity profitability.

For each stage record the public tool/action and exact schema, registration and availability predicate, handler, engine mutation, scheduler/Night caller, persisted state and invariants, observation/alert, ledger/NAV settlement, exact source symbol, and evidence class. A helper, constant, state field or notice without a live caller is not an implemented loop.

Walk every one of these infrastructure asset-specific stages and decide whether the described reality is actually present, reachable and consequential:

1. **Identity, registration and discovery.** The asset kind is `field_entrance` (the gate point where a lane meets a field). Verify `INFRASTRUCTURE_ASSET_KINDS` includes `field_entrance`, `addInfrastructureAsset` assigns `dueDay = input.dueDay ?? infrastructureDueDay(kind)` = 180 days and `infrastructureRegistrationCostCents` at the published basis, `assertInfrastructureState` bounds it (1–365 day, 0–100 condition, ≤100 assets), and `get_infrastructure_status` exposes its condition and due day. Check the asset id is unique and no caller can forge a longer due day.

2. **Inspection and condition decay.** Verify `inspectInfrastructureAsset` uses `min(0.95, ((100−condition)/100)×0.3 + overdue×0.002)` with the seeded `machinery` stream `infrastructure:<id>`; on a failed draw it sets `failed`/`failedYearIndex`/`failedDay` and applies the `max(0, conditionPct − 15)` loss to a newly failed asset. Confirm `advanceInfrastructureNight` applies the same loss on a Night-detected failure, and that a passed inspection updates `lastInspectedDay`/`lastInspectedYearIndex`. Check the due-day clock advances across a year boundary.

3. **Night failure and notices.** Verify `advanceInfrastructureNight` (called from `automation.ts`) applies the risk `min(0.9, ((100−condition)/100)×0.2 + overdueDays×0.002)` to uninspected overdue assets and emits `INFRASTRUCTURE_FAILED`/`INFRASTRUCTURE_INSPECTION_DUE` notices. A silent failure or a notice with no state change is a finding.

4. **Field blocking and work gating.** Verify `infrastructureBlocksField`, `failedInfrastructureKinds`/`failedInfrastructureCount` and their live consumers (`housing.ts`, `src/farmbench/tools/registry/field-work-irrigation-gates.ts`, `src/farmbench/engine/scheduler/index.ts`) block work when a failed field_entrance has a matching `fieldId` or no field scope, and that the rejection is specific and clears when the asset is repaired.

5. **Build, repair and condition restoration.** Verify `repairInfrastructureAsset` sets condition to 100 and `failed:false`, `clearLinkedStorageFailure` does the same for a linked asset, `CONSTRUCT_CONDITION_GAIN_PCT = 10` and `applyStructureConstruction` (idempotent on `lastConstructWorkOrderId`) restore condition from a real `construct` work order, and that a failed job does not grant condition for free.

6. **Interaction with the enterprise it serves.** Search for a live consumer of this field_entrance's condition: `structureProvidesService` is called only for barn/shed and `failedStorageSpoilageFactor` only for a linked bin, silo or flower cooler. If no live read consumes the `field_entrance` condition, record that as the finding rather than assuming the interaction exists; if one does, require it to change persisted service state and not only publish a notice.

7. **Storm, flood and weather damage.** Verify `applyStructureWeatherDamage` caps storm damage at `MAX_STORM_STRUCTURE_DAMAGE_PCT = 40` and flood exposure at `MAX_FLOOD_EXPOSURE_DAMAGE_PCT = 15` for `STRUCTURE_DAMAGE_EVENT_IDS`, and that a damaged field_entrance feeds the same condition and service gates rather than a parallel book.

8. **Observation and alerts.** Verify `get_infrastructure_status`, `buildObservation` and the inspection/failure alerts disclose each field_entrance's condition, due day, overdue days and failed state, and the next enabling tool (`inspect_infrastructure_asset`, `repair_infrastructure_asset`, a `construct` work order); hidden due dates are agent friction.

9. **NAV, write-down and scoring.** Verify `computeNav`/`computeDetailedNav` apply the single-authority structure write-down owned by `applyStructureWeatherDamage`, that `FAILED_BIN_SPOILAGE_STEP = 0.25` and `failedStorageSpoilageFactor` reach the sale side, and that a failed field_entrance reduces NAV once and is restored on repair.

10. **Failure modes and recovery.** Enumerate overdue inspection, failed asset, blocked field, lost housing/storage capacity, raised spoilage, storm damage at the cap and a lien-blocked sale. Verify each rejection is specific and non-destructive and leaves an actionable path; verify a rejected repair does not mint condition or cash.

11. **Profit, invariants and repeatability.** Reconcile a fixed-seed 365-day year for field_entrance: registration, inspection and repair costs against the field access, storage protection, housing, power or theft loss it prevents. Repeat a second year to prove condition, due day and failure history persist and `assertStateInvariants` holds. Report technical support and economic viability separately.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick.

Specifically verify:

- `src/farmbench/engine/infrastructure-assets.ts#INFRASTRUCTURE_ASSET_KINDS`, `#infrastructureDueDay`, `#addInfrastructureAsset`, `#assertInfrastructureState` — that `field_entrance` is a bounded, registered, uniquely identified asset.
- `src/farmbench/engine/infrastructure-assets.ts#inspectInfrastructureAsset`, `#advanceInfrastructureNight`, `#repairInfrastructureAsset`, `#clearLinkedStorageFailure`, `#applyStructureConstruction` — that inspection, night failure, repair and construction are live with the exact formulas.
- `src/farmbench/engine/infrastructure-assets.ts#infrastructureBlocksField`, `#failedInfrastructureKinds`, `#structureProvidesService`, `#failedStorageSpoilageFactor`, `#barnCapacityLossHead`, `#applyStructureWeatherDamage` — that failure really blocks work and changes downstream state.
- `src/farmbench/engine/power-system.ts#powerAvailable`, `#generatorUsable`, `#advancePowerNight`, `src/farmbench/engine/farm-security.ts#theftDeterrenceFactor`, `src/farmbench/tools/registry/infrastructure.ts` — that the utility/security seams and tools are exposed once with complete schemas.
- `src/farmbench/engine/tick.ts#runTick`, `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/scoring.ts#computeNav`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants` — that asset state, notices and NAV survive the tick and year boundary.

## 5. Scope guardrails

Keep scope on the single `field_entrance` asset and the service it provides. Audit machinery, buildings, storage, crops and security only where a field_entrance action directly depends on them. Note that the power-continuity NAV bucket `extendedSystems.power.availabilityFactor` is derived by `src/farmbench/engine/power-system.ts#derivePowerAvailabilityFactor`; confirm its consumer before crediting it. A structural failure that changes only a notice is the finding the audit exists to expose.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/entity-readiness/infrastructure/field-entrance/` under `prompt_results/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash or money mint), High (advertised capability dead, materially misleading, economically exploitable or major compliance gap), Medium (partial mechanic, hidden state or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

- Re-derived from current source; dated audit IDs are cross-checked against today's `src/` and not re-reported as open.
- New: `src/farmbench/engine/infrastructure-service.ts#fieldInfrastructureServiceFactor` is the general derate authority; `src/farmbench/engine/infrastructure-assets.ts#COLD_STORE_FLOOD_PROTECTION_FACTOR` is the flood-protection factor.
- Changed files: `src/farmbench/engine/events.ts`, `src/farmbench/engine/infrastructure-assets.ts`, `src/farmbench/engine/infrastructure-service.ts`, `src/farmbench/engine/scheduler/index.ts`, `src/farmbench/engine/observe-views.ts`, `src/farmbench/tools/registry/infrastructure.ts`, `src/farmbench/tools/registry-work-orders.ts`.
- Resolved since audit: `src/farmbench/engine/events.ts` passes `assetIds` to storm damage and wires `STRUCTURE_DAMAGE_EVENT_IDS`; construct work orders are `construct_infrastructure` keyed by `assetId` with binding validated in `src/farmbench/tools/registry/infrastructure.ts`.
- Resolved since audit: `protect_flood_assets` admits infrastructure asset ids and echoes `protectedInfrastructureAssetIds`; `lastDueNoticeYearIndex` suppresses repeat due notices; `src/farmbench/engine/infrastructure-service.ts#infrastructureAssetNavCents` delegates to the single NAV pricer.
- Resolved since audit: registration records `conditionPct:100` (closing the cash/NAV asymmetry), the failed-asset field block names ids/kinds with `repair_infrastructure_asset` in `src/farmbench/engine/scheduler/index.ts`, and `src/farmbench/engine/observe-views.ts` honours `notice.enablingTool`.
- Resolved since audit: `src/farmbench/engine/infrastructure-service.ts#fieldInfrastructureServiceFactor` persists a general field derate, so service no longer depends only on tile drainage.
- Verified present: `src/farmbench/engine/infrastructure-service.ts#infrastructureDueDay` and the tile-drainage 0.8 failure floor are live.
- Remaining caveat: no fixed-seed entity-level economics evidence exists; the projection's `assets` rows carry fewer fields than `get_infrastructure_status`.
- Preserve the stages and deliverables above unchanged; use these citations when re-auditing current behavior.
