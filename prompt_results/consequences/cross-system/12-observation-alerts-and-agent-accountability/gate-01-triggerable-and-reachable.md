# Gate 1 - Triggerable and reachable

**Verdict: PASS**

A public state change can create the damage and the observation path is reached by real callers, not fixture-only helpers.

## Chain under test

Treated herd -> persisted withdrawal -> herd observation alert -> sale refusal -> buyer gate. This is the accountability chain the prompt section 2 names first: does the agent see the state before irreversible loss, and is the tool that resolves it real?

## Trace tuple

| Element | Value | Evidence class |
|---|---|---|
| Public tool/action and schema | `manage_livestock` (livestock mutation surface), `sell_product`/`send_to_processing` sale verbs; schemas from `src/farmbench/tools/registry.ts#exportToolSchemas` | source-verified (registry); committed-artifact (action tables `lat.md/tool-plumbing.md`) |
| Registration/availability predicate | `src/farmbench/tools/registry.ts#availableToolsForState` filters by phase, `available(state)`, `prerequisite` domain, external-labour policy and the nine `LIVESTOCK_ONLY_TOOLS`; `sell_product` is also admitted for processed/value-added inventory | source-verified (`registry.ts:1041-1088`) |
| Handler | `src/farmbench/tools/livestock/registry-livestock-sales.ts` sale handlers and `src/farmbench/tools/livestock/registry-livestock.ts#manageLivestock` | committed-artifact (handler map documented in `lat.md/tool-plumbing.md`); call sites of the gate source-verified |
| Engine mutation | `src/farmbench/engine/livestock-health.ts#recordTreatment` writes a bounded `TreatmentRecord` (`startedTick`, `withdrawalTicks`); `#withdrawalTicksRemaining` is `max(0, startedTick + withdrawal - currentTick)` | source-verified (`livestock-health.ts:145-186`) |
| Scheduler/Night caller | Night livestock tick `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` (documented); dispatcher commits the handler's returned state after `assertStateInvariants` | source-verified (dispatcher invariant commit `dispatcher.ts:1618-1640`); committed-artifact (tick wiring) |
| Persisted state | `HerdState.treatments` on the herd seam; invariant hub validates the herd seam on Night close | source-verified (record shape); committed-artifact (`lat.md/invariants.md`) |
| Observation/alert | `src/farmbench/engine/observe-alerts.ts#domainObservationAlerts` emits `withdrawal:<herdId>` with enabling tool `get_herd_status`; `src/farmbench/engine/observe.ts#buildObservation` merges it through `#mergeAlertsById` | source-verified (`observe-alerts.ts:3171-3175`; `observe.ts:4679-4687`) |
| Recovery action | `get_herd_status` reads the countdown; sale stays refused until withdrawal lapses (`checkLivestockSaleAllowed`) | source-verified (`livestock-health.ts:205-235`) |
| Buyer/disposal gate | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` in live outlets; enabling tool from `#livestockSaleEnablingTool` | source-verified (`livestock-sale-gate.ts:124,471`; outlet call sites listed in README) |
| Ledger/NAV settlement | Sale/cull postings through `src/farmbench/engine/ledger.ts#postLedgerEntry`; head/value removed once by `src/farmbench/engine/livestock-value.ts#removeHeadAndValue` | committed-artifact (`lat.md/scoring.md`, `lat.md/livestock-systems.md`); ledger balance invariant source-verified via docs |
| Exact source symbols | `recordTreatment`, `withdrawalTicksRemaining`, `checkLivestockSaleAllowed`, `domainObservationAlerts`, `mergeAlertsById`, `livestockSaleGate`, `livestockSaleEnablingTool` | source-verified |
| Evidence class | source-verified for the alert and gate call sites; committed-artifact for the Night tick wiring | - |

## Proof

- The alert is produced inside `domainObservationAlerts`, which `buildObservation` calls directly (`src/farmbench/engine/observe.ts:4682`), and `buildObservation` is called by the live `get_observation` handler (`src/farmbench/tools/registry/observe.ts:338`) and by `buildDayPrompt` through `cachedObservation` (`src/farmbench/providers/prompt.ts:523`). It is not a fixture-only helper.
- The sale gate is consulted by six live tool call sites outside tests (README list), so the refusal does not depend on the alert.
- Registration is not a placeholder: `providerVisibleTools` filters `placeholder !== true && agentSafe !== false`, and `get_herd_status` is a foundation read entry (`src/farmbench/tools/registry/foundation.ts`).

## Gaps

None for reachability. The propagation caveat (species-wide residue gate vs per-herd alert) is recorded at gate 4 as OBS-11.
