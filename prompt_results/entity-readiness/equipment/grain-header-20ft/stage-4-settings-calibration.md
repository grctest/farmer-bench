# Stage 4 — Settings and calibration

**Entity:** `grain_header_20ft` · **Verdict: Partial**

## Persona basis

Seed none executed (runtime not re-probed); ruleset `standard`; opening `standard`; horizon 365 days / 4 phases / 1460 ticks. Claims are **source-verified** unless labelled `committed-artifact`. No dispatcher path was executed.

## Full trace

| Trace element | Source symbol / location | Evidence class |
|---|---|---|
| Public tool + exact schema | `configure_machine` / `buy_machine` / `get_machinery_status` (`tools/registry/machinery.ts`, `machinery-configure.ts:38+`); `harvest_field` (`registry-work-order-harvest.ts`); keys `headerId`, `machineId`, `groundSpeedKph`, `mismatchOverride` in `tools/input-schema-fallbacks.json` | source-verified |
| Handler | `tools/registry/machinery-configure.ts#invoke` (`:226-699`) with `checkMachineConfigure` at `:229`; `tools/registry-work-order-harvest.ts` (`:219-404`); activation `tools/registry-work-order-activation.ts:1442-1472` | source-verified |
| Engine mutation | `engine/machinery.ts#checkMachineConfigure` (`:701-794`), `#headerCoversCrop` (`:797-802`), `#applyMachineWear` (`:232`), `#breakdownHazard` (`:266`), `#withRecomputedResale` (`:453`); `engine/harvest.ts#combineLossFromSettings` (`:248`), `#headerMismatchOutcome` (`:347`); `engine/machinery-system.ts#applyCombineLoss` (`:1164`) | source-verified |
| Registration / availability | `tools/registry.ts#TOOL_REGISTRY` with `#providerVisibleTools` (`:736`), `#exportToolSchemas` (`:802`), `#availableToolsForState` (`:714`); one `name`/`action`/`domain`/`phase` per registered entry | source-verified |
| Availability predicate | phase `M/A/E`; active-domain gating via `engine/active-domains.ts`; opening state from `engine/scenario.ts#buildStartingState` | source-verified |
| Scheduler / Night caller | `engine/tick.ts#runTick` (`:80-103`); `engine/facade.ts`; Night systems under `engine/systems.ts` contract | source-verified |
| Persisted state + invariants | `engine/state/invariants.ts#assertStateInvariants` (`:104`), called from `tick.ts:103`, `facade.ts:185/245/307`, `scheduler/index.ts:1268` | source-verified |
| Observation / alert | `engine/observe.ts#buildObservation` (`:2280`) with `observe-views.ts#buildObservationContext`/`#buildObservationTail`; notices from `engine/observe-alerts.ts` | source-verified |
| Ledger / NAV settlement | `engine/ledger.ts#postLedgerEntry` (`:141`); `engine/scoring.ts#scoreFarmRun` (`:968`); NAV via `engine/state/nav.ts` | source-verified |

## Evidence matrix

| Claim | Symbol / line | Class | Gate | Result |
|---|---|---|---|---|
| Published windows persisted | `COMBINE_SETTING_WINDOWS` constant `machinery.ts:1353-1359` | source-verified | Reachable | FAIL |
| Out-of-window settings debit once | `crop-completion.ts:1873-1890` + `machinery-system.ts:1231-1248` | source-verified | Settled | PASS |
| Settings observable | `tools/registry/machinery.ts:762` | source-verified | Observable | PASS |

## Gate summary
Exposed PASS · Reachable PARTIAL (GH-01) · Executed PASS · Effective PASS · Observable PASS · Settled PASS · Repeatable PARTIAL.

## Findings

- **GH-01 (Medium)** — Combine setting windows are a frozen constant and the live gate is looser. Exact fix and regression scenarios: `findings-and-fixes.md`.

## Scope
Only this entity and the systems it directly depends on were examined. No source, test, catalog, config or `lat.md/` file was modified; no sibling audit folder was touched.
