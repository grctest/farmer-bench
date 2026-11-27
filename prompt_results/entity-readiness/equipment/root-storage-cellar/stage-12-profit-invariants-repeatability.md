# Stage 12 — Profit, invariants and repeatability

**Entity:** `ROOT-STORAGE-n / ROOT-STORE-n` · **Verdict: Partial**

## Persona basis

Seed none executed (runtime not re-probed); ruleset `standard`; opening `standard`; horizon 365 days / 4 phases / 1460 ticks. Claims are **source-verified** unless labelled `committed-artifact`. No dispatcher path was executed.

## Full trace

| Trace element | Source symbol / location | Evidence class |
|---|---|---|
| Public tool + exact schema | `operations#build_root_storage` (`tools/registry/operations.ts:489`), `store_root_crop` (`storage.ts:1864`), `configure_root_store` (`storage.ts:2260`), `repair_structure`; keys `capacityUnit`, `capacity`, `structureId` in `input-schema-fallbacks.json#build_root_storage` | source-verified |
| Handler | `tools/registry/operations.ts:489+` build with `rootStoreBuildQuoteCents`, `DUPLICATE_ID` guard, owner-hour gate; `storage.ts#storeRootCrop`/`#configureRootStore` | source-verified |
| Engine mutation | `storage-logistics.ts#rootQuantityCwt` (`:79`), `#rootOccupancyCwt` (`:190`), `#storageCapacityAvailable` (`:371`), `#storageOverflowBu` (`:546`); `crop-quality.ts#potatoCureOutcome` (`:213`), `#rootHoldingWindowStatus` (`:353`), `#advanceStoredCropQuality` (`:1005`); `infrastructure-assets.ts#failedStorageSpoilageFactor` (`:700`) | source-verified |
| Registration / availability | `tools/registry.ts#TOOL_REGISTRY` with `#providerVisibleTools` (`:736`), `#exportToolSchemas` (`:802`), `#availableToolsForState` (`:714`); one `name`/`action`/`domain`/`phase` per registered entry | source-verified |
| Availability predicate | phase `M/A/E`; active-domain gating via `engine/active-domains.ts`; opening state from `engine/scenario.ts#buildStartingState` | source-verified |
| Scheduler / Night caller | `engine/tick.ts#runTick` (`:80-103`); `engine/facade.ts`; Night systems under `engine/systems.ts` contract | source-verified |
| Persisted state + invariants | `engine/state/invariants.ts#assertStateInvariants` (`:104`), called from `tick.ts:103`, `facade.ts:185/245/307`, `scheduler/index.ts:1268` | source-verified |
| Observation / alert | `engine/observe.ts#buildObservation` (`:2280`) with `observe-views.ts#buildObservationContext`/`#buildObservationTail`; notices from `engine/observe-alerts.ts` | source-verified |
| Ledger / NAV settlement | `engine/ledger.ts#postLedgerEntry` (`:141`); `engine/scoring.ts#scoreFarmRun` (`:968`); NAV via `engine/state/nav.ts` | source-verified |

## Evidence matrix

| Claim | Symbol / line | Class | Gate | Result |
|---|---|---|---|---|
| Cure/storability/failure memory durable | `storage-state.ts` `storageQuality`; `crop-quality.ts:1862` | source-verified | Settled | PASS |
| One-seed profitability | No probe; build-domain/cure doc gaps remain | source-verified | Repeatable | FAIL |

## Gate summary
Exposed PASS · Reachable PASS · Executed PASS · Effective PARTIAL · Observable PASS · Settled PASS · Repeatable PARTIAL.

## Findings

- **RC-01 (Medium)** — `build_root_storage` is exposed in the `operations` domain, not `storage`. Exact fix and regression scenarios: `findings-and-fixes.md`.
- **RC-03 (Medium)** — Root cure/hold timers are lot-level day arithmetic, not a timed structure action. Exact fix and regression scenarios: `findings-and-fixes.md`.

## Scope
Only this entity and the systems it directly depends on were examined. No source, test, catalog, config or `lat.md/` file was modified; no sibling audit folder was touched.
