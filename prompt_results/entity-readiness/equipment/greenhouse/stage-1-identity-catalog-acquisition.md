# Stage 1 — Identity, catalog and acquisition

**Entity:** `greenhouse seam / protected structures` · **Verdict: Mostly functional**

## Persona basis

Seed none executed (runtime not re-probed); ruleset `standard`; opening `standard`; horizon 365 days / 4 phases / 1460 ticks. Claims are **source-verified** unless labelled `committed-artifact`. No dispatcher path was executed.

## Full trace

| Trace element | Source symbol / location | Evidence class |
|---|---|---|
| Public tool + exact schema | `manage_greenhouse` (`tools/registry/greenhouse.ts:38-241`, one tool, actions enable/disable/service/climate/scout/beneficials/status); `sell_structure`; keys `action`, `fieldId`, `mode`, `setpointC`, `beneficialId` in `input-schema-fallbacks.json#manage_greenhouse` | source-verified |
| Handler | `tools/registry/greenhouse.ts#invoke` switch (`:57-237`) → `enableGreenhouseClimate` `:60`, `setGreenhouseClimate` `:95`, `scoutGreenhouse` `:112`, `releaseBeneficials` `:164`, `serviceGreenhouseClimate` `:74` | source-verified |
| Engine mutation | `engine/greenhouse-climate.ts#enableGreenhouseClimate` (`:90`), `#disableGreenhouseClimate` (`:128`), `#setGreenhouseClimate` (`:148`), `#greenhouseDiseaseFactor` (`:196`), `#greenhouseSettlementDiseaseFactor` (`:246`), `#advanceGreenhouseNight` (`:313`), `#scoutGreenhouse` (`:410`), `#releaseGreenhouseBeneficials` (`:454`); `engine/labor-system.ts:698`, `engine/agronomy.ts:1174` | source-verified |
| Registration / availability | `tools/registry.ts#TOOL_REGISTRY` with `#providerVisibleTools` (`:736`), `#exportToolSchemas` (`:802`), `#availableToolsForState` (`:714`); one `name`/`action`/`domain`/`phase` per registered entry | source-verified |
| Availability predicate | phase `M/A/E`; active-domain gating via `engine/active-domains.ts`; opening state from `engine/scenario.ts#buildStartingState` | source-verified |
| Scheduler / Night caller | `engine/tick.ts#runTick` (`:80-103`); `engine/facade.ts`; Night systems under `engine/systems.ts` contract | source-verified |
| Persisted state + invariants | `engine/state/invariants.ts#assertStateInvariants` (`:104`), called from `tick.ts:103`, `facade.ts:185/245/307`, `scheduler/index.ts:1268` | source-verified |
| Observation / alert | `engine/observe.ts#buildObservation` (`:2280`) with `observe-views.ts#buildObservationContext`/`#buildObservationTail`; notices from `engine/observe-alerts.ts` | source-verified |
| Ledger / NAV settlement | `engine/ledger.ts#postLedgerEntry` (`:141`); `engine/scoring.ts#scoreFarmRun` (`:968`); NAV via `engine/state/nav.ts` | source-verified |

## Evidence matrix

| Claim | Symbol / line | Class | Gate | Result |
|---|---|---|---|---|
| Field seam, not structure asset | `withClimate` (`greenhouse-climate.ts:80-87`) | source-verified | Exposed | PASS |
| One provider-visible registration | `greenhouseToolEntries` via `registry.ts:129` | source-verified | Exposed | PASS |
| Enable writes persisted state + duplicate guard | `greenhouse-climate.ts:100-115` | source-verified | Executed | PASS |
| Protected structures distinct IDs | `state.extendedSystems.protectedStructures` (`:134`) | source-verified | Settled | PASS |
| Cover prerequisite | `PREREQUISITE` when no `field.protectedStructure` (`:97-99`) | source-verified | Reachable | PARTIAL |

## Gate summary
Exposed PASS · Reachable PARTIAL (G2-01) · Executed PASS · Effective PASS · Observable PASS · Settled PASS · Repeatable PARTIAL.

## Findings

- **G2-01 (Medium)** — `enableGreenhouseClimate` requires a `protectedStructure` prerequisite. Exact fix and regression scenarios: `findings-and-fixes.md`.
- **G2-04 (Low)** — `manage_greenhouse` is one `field_work` tool with an internal action switch. Exact fix and regression scenarios: `findings-and-fixes.md`.

## Scope
Only this entity and the systems it directly depends on were examined. No source, test, catalog, config or `lat.md/` file was modified; no sibling audit folder was touched.
