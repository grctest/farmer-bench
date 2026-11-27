# Stage 1 — Identity, catalog and acquisition

**Entity:** `grain_bin_hopper / grain_bin / silo` · **Verdict: Mostly functional**

## Persona basis

Seed none executed (runtime not re-probed); ruleset `standard`; opening `standard`; horizon 365 days / 4 phases / 1460 ticks. Claims are **source-verified** unless labelled `committed-artifact`. No dispatcher path was executed.

## Full trace

| Trace element | Source symbol / location | Evidence class |
|---|---|---|
| Public tool + exact schema | `manage_storage` (`tools/registry/storage.ts:1506`, actions `prep_bin`/`enter_bin`/`dry_batch`/`aerate`/`move`), `store_grain` (`:1538`), `bin_entry`, `repair_structure` (`tools/registry/machinery-repair.ts:297`); keys in `input-schema-fallbacks.json#manage_storage` | source-verified |
| Handler | `tools/registry/storage.ts#invoke` (`:1506-1529`) dispatches to `prepBin`, `enterBin`, `dryBatch`, `aerateStorage`, `moveStorageLot`; `tools/registry/machinery-repair.ts:297-395` structure branch | source-verified |
| Engine mutation | `engine/storage-logistics.ts#storageCapacityAvailable` (`:371`), `#binPrepSpoilageMultiplier` (`:276`), `#advanceWetHoldingClocks` (`:405`), `#siloHeatingRisk` (`:603`), `#binMixingSpoilageShare` (`:776`), `#grainQualityDecayBu` (`:557`); `engine/infrastructure-assets.ts#failedStorageSpoilageFactor` (`:700`); `engine/drying.ts#binEntryAllowed` (`:1000`), `#mycotoxinRiskIndex` (`:751`); `engine/crop-quality.ts#grainGradeAfterStorageDays` (`:1862`) | source-verified |
| Registration / availability | `tools/registry.ts#TOOL_REGISTRY` with `#providerVisibleTools` (`:736`), `#exportToolSchemas` (`:802`), `#availableToolsForState` (`:714`); one `name`/`action`/`domain`/`phase` per registered entry | source-verified |
| Availability predicate | phase `M/A/E`; active-domain gating via `engine/active-domains.ts`; opening state from `engine/scenario.ts#buildStartingState` | source-verified |
| Scheduler / Night caller | `engine/tick.ts#runTick` (`:80-103`); `engine/facade.ts`; Night systems under `engine/systems.ts` contract | source-verified |
| Persisted state + invariants | `engine/state/invariants.ts#assertStateInvariants` (`:104`), called from `tick.ts:103`, `facade.ts:185/245/307`, `scheduler/index.ts:1268` | source-verified |
| Observation / alert | `engine/observe.ts#buildObservation` (`:2280`) with `observe-views.ts#buildObservationContext`/`#buildObservationTail`; notices from `engine/observe-alerts.ts` | source-verified |
| Ledger / NAV settlement | `engine/ledger.ts#postLedgerEntry` (`:141`); `engine/scoring.ts#scoreFarmRun` (`:968`); NAV via `engine/state/nav.ts` | source-verified |

## Evidence matrix

| Claim | Symbol / line | Class | Gate | Result |
|---|---|---|---|---|
| Three distinct IDs | `scenario.ts:101-107` hopper bin, `:141-147` grain_bin/silo | source-verified | Exposed | PASS |
| 1000 bu / 70 / 800000¢ persisted | `scenario.ts:101-107` | source-verified | Settled | PASS |
| Storage domain exposed | `storageToolEntries` (`storage.ts:1502`) via `registry.ts:168` | source-verified | Exposed | PASS |
| Duplicate build guarded | `tools/registry/infrastructure.ts` registration checks | source-verified | Executed | PASS |

## Gate summary
Exposed PASS · Reachable PASS · Executed PASS · Effective PASS · Observable PASS · Settled PASS · Repeatable PARTIAL (GB-03).

## Findings

- **GB-03 (Medium)** — Published resale anchor is not the cash realisation for the bin structure. Exact fix and regression scenarios: `findings-and-fixes.md`.

## Scope
Only this entity and the systems it directly depends on were examined. No source, test, catalog, config or `lat.md/` file was modified; no sibling audit folder was touched.
