# Gate 2 - Immediate and stateful

**Verdict: PASS**

First damage changes persisted state and the observation reads that same truth rather than a parallel counter.

## Chain under test

One treatment on one herd. The first persisted damage is the bounded treatment record and its withdrawal window; every later read is derived from that record.

## Trace tuple

| Element | Value | Evidence class |
|---|---|---|
| Public tool/action and schema | Treatment through `manage_livestock` (action table) and the herd-health programme (`run_herd_diagnostic`); schema keys from `src/farmbench/tools/input-schema-fallbacks.ts` | committed-artifact (`lat.md/livestock-systems.md`); schema assembly source-verified in `tool-validation.ts:21` |
| Registration/availability predicate | Herd-health tools carry the livestock prerequisite; `run_herd_diagnostic` is registered at `src/farmbench/tools/registry/herd-health.ts#herdHealthToolEntries` | committed-artifact (`lat.md/tool-catalog.md`) |
| Handler | `src/farmbench/tools/registry/herd-health.ts#herdHealthToolEntries` and the livestock husbandry action table | committed-artifact |
| Engine mutation | `src/farmbench/engine/herd-health-programme.ts#runHealthDiagnostic` posts a balanced veterinary/cash entry and records the diagnostic; `src/farmbench/engine/livestock-health.ts#recordTreatment` appends the treatment record | committed-artifact (`lat.md/livestock-systems.md#Preventive herd health`); `recordTreatment` source-verified |
| Scheduler/Night caller | Night livestock tick and herd-health due-task alerts; dispatcher commits returned state invariants-checked | source-verified (commit path); committed-artifact (tick wiring) |
| Persisted state | `HerdState.treatments[]`, `healthProgramme` seam, and the ledger postings; no shadow counter | source-verified (`livestock-health.ts`); committed-artifact (seam names) |
| Observation/alert | `src/farmbench/engine/observe-alerts.ts#domainObservationAlerts` derives `withdrawal:<id>` from `#herdWithdrawalTicks` over `treatments`; `src/farmbench/engine/observe-alerts.ts#herdDecisionProjection` derives `withdrawal.ticksRemaining` from the same helper and adds the blocking clock from `src/farmbench/engine/observe-views.ts#herdWithdrawalClocks` | source-verified (`observe-alerts.ts:3171,4146-4313`) |
| Recovery action | `get_herd_status`; treatment courses cannot be undone by a caller flag | source-verified (read path); committed-artifact (undo policy) |
| Buyer/disposal gate | `#saleGateForHerd` inside `herdDecisionProjection` and `#livestockSaleGate` at the outlet both read persisted treatments | source-verified (`observe-alerts.ts:4178`; `livestock-sale-gate.ts:471`) |
| Ledger/NAV settlement | Veterinary fee posts debit veterinary / credit cash; NAV reads the ledger and herd book value, not the alert | committed-artifact; ledger double-entry source-verified through `lat.md/finance.md` |
| Exact source symbols | `recordTreatment`, `withdrawalTicksRemaining`, `herdWithdrawalTicks`, `saleGateForHerd`, `herdDecisionProjection` | source-verified |
| Evidence class | source-verified for the read/derive path; committed-artifact for the Night handler wiring | - |

## Proof

- `withdrawalTicksRemaining` is a pure function of the persisted record and the clock (`src/farmbench/engine/livestock-health.ts:176-186`); the alert and the projection both consume it, so a stale summary cannot diverge from the blocking truth.
- `buildObservation` constructs `withdrawal` for each herd from `herdDecisionProjection` and then attaches the blocking clock's product and days remaining (`src/farmbench/engine/observe.ts:4443-4480`), so the observation names the same treatment the gate uses.
- No second withdrawal counter exists: `herdWithdrawalActive` in `src/farmbench/engine/food-safety.ts:59-65` also reads `herd.treatments` directly.

## Gaps

None for statefulness.
