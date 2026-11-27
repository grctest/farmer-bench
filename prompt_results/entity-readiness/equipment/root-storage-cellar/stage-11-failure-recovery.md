# Stage 11 — Failure modes and recovery

**Entity:** `ROOT-STORAGE-n / ROOT-STORE-n` · **Verdict: Mostly functional**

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
| Duplicate build / overfill / unit mismatch | `DUPLICATE_ID` (`operations.ts`), `storageOverflowBu` (`storage.ts:372`), `INVALID_ROOT_UNIT` (`:2281`) | source-verified | Executed | PASS |
| Invariants conserve cwt | `invariants.ts:104` via `tick.ts:103` | source-verified | Settled | PASS |

## Gate summary
Exposed PASS · Reachable PASS · Executed PASS · Effective PASS · Observable PASS · Settled PASS · Repeatable PARTIAL (RC-01/RC-02).

## Findings

- **RC-01 (Medium)** — `build_root_storage` is exposed in the `operations` domain, not `storage`. Exact fix and regression scenarios: `findings-and-fixes.md`.
- **RC-02 (Low)** — `repairStructureToolEntries` is a filter alias, not the live repair registration. Exact fix and regression scenarios: `findings-and-fixes.md`.

## Scope
Only this entity and the systems it directly depends on were examined. No source, test, catalog, config or `lat.md/` file was modified; no sibling audit folder was touched.
