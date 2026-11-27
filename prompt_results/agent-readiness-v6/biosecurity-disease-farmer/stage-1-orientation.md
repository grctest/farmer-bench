# Stage 1 — Orientation (biosecurity)

**Stage verdict:** Fully functional.

**Scope:** `get_herd_status`, `get_livestock_movements`, `manage_livestock action=inspect`/`standstill_status`/`standstill`; disease, quarantine, arrival standstill, certificate, treatment and withdrawal reads.

## Evidence chain

| Link | Current symbol / entry | Evidence | Notes |
|---|---|---|---|
| Registry + phase | `src/farmbench/tools/registry/foundation.ts#foundationToolEntries` (`get_herd_status`, `get_livestock_movements`), `src/farmbench/tools/livestock/livestock.ts#livestockToolEntries` | source-verified | Reads provider-visible `*`/M/A/E. |
| Provider schema / aliases | `src/farmbench/tools/registry.ts#fallbackInputSchema` | source-verified | Read-only. |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool` | source-verified | Non-mutating. |
| Handler | `src/farmbench/tools/registry/foundation.ts` (239–336), `src/farmbench/tools/livestock/registry-livestock-followups.ts` (`standstill_status`) | source-verified | State-derived status. |
| Engine mutation | `src/farmbench/engine/livestock-reportable.ts#standstillStatus`, `src/farmbench/engine/livestock-health.ts#withdrawalTicksRemaining`, `src/farmbench/engine/livestock-movements.ts#certificateForHerd` | source-verified | Reads persisted seams. |
| Scheduler / Night caller | `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` | source-verified | Disease/withdrawal advance Nightly. |
| Persisted state / invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | source-verified | Movement/disease records bounded. |
| Observation | `src/farmbench/engine/observe-alerts.ts#herdDecisionProjection` (1393–1396), `standstill` alert (1265–1276) | source-verified | `standstill.daysRemaining`/`quarantined` published with `get_livestock_movements` enabling tool. |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry` | source-verified | No mutation on read. |

## Positive path

`herdDecisionProjection` publishes `standstill.daysRemaining` and `quarantined` (observe-alerts.ts:1393–1396), and an arrival-standstill alert names `get_livestock_movements` (observe-alerts.ts:1265–1276); withdrawal ticks and certificate reads use persisted state, so the agent sees one consistent containment picture.

## Negative / guard path

No negative path blocks a correct agent from reading containment state. Certificate identity is caller-labeled at issuance but the sale gate uses state-derived certificate presence, so a forged label alone does not pass a gate.

## Findings

None.
