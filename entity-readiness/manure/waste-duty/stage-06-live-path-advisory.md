# Stage 06 — Live path versus advisory — waste duty

Gate classification: **Executed Pass for the two named callers; helpers Partial (F-14, F-17)**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: `advanceWasteNightTick` called from lending night | `finance/lending-night.ts:59`, `:166` |
| source-verified: `wasteInspectionOutcome` called from automation | `engine/automation.ts:37`, `:262`; `scheduler/index.ts:1847` |
| source-verified: `manureStorageSafe` re-export only | `public/engine.ts:622` |
| source-verified: `manureReconciliation` no callers | `manure-storage.ts:297-316` |
| source-verified: duty-cost/notice helpers re-export only | `public/engine.ts:643-645,899-900` |

## Full implementation trace

Public tool/action: `collect_waste`, `record_spill`, `contain_spill`, `perform_animal_care action:dispose`.

Schema/registration: all single, non-placeholder.

Availability: gated on optional `waste` seam; absent seam no-op.

Handler → engine mutation: collection/spill writes; Night mutation posts fines/notices/markers.

Scheduler/Night: two confirmed call chains (`covenantsNight` and `runNightAutomations`).

Observation/alert: status tools; notices at Night.

Ledger/NAV/settlement: spill/inspection fines balanced; unused helpers post nothing.

Invariants: `assertWasteState` each tick.

Evidence class: source-verified; no runtime probe.

## Conclusion

Both named live callers are confirmed exactly as the prompt states. The documented-but-uncalled helpers (duty costs, notice fines, storage safety, reconciliation) are identified and not credited as implemented loops.
