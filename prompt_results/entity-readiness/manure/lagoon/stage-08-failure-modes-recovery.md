# Stage 08 — Failure modes and recovery — manure lagoon

Gate classification: **Rejection codes Pass; Recovery Partial (F-02, F-03, F-08)**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: overflow fine + dated notice, clamp | `manure-storage.ts:382-408` |
| source-verified: missed collection / spill / dead-stock paths | `waste-system.ts:303-423`, `:42-44,196-206` |
| source-verified: setback/winter breach non-destructive | `manure.ts:397-540` |
| source-verified: caller AU ignored, nutrients state-derived | `manure.ts:289-301`, `:367-395` |
| source-verified: registered codes for all guards | `tools/tool-codes.ts` (`NOT_FOUND`, `INSUFFICIENT_INVENTORY`, `RECORD_CAP_EXCEEDED`, `NOT_READY`, `CAPACITY_EXCEEDED`, `UNSUPPORTED`, …) |

## Full implementation trace

Public tool/action: `manage_manure`, `apply_manure`, `sell_bulk_lot`, `file_report`, `collect_waste`, `contain_spill`, `perform_animal_care action:dispose`.

Schema/registration: codes registered → domain rejections, not harness faults (`dispatcher.ts:1430-1440`).

Availability: failure arms return unchanged state.

Handler → engine mutation: overflow discards excess mass after posting the largest fine; double application/sale paths can corrupt mass or cash; guard paths mint nothing.

Scheduler/Night: collection/spill/MMP penalties run through Night systems.

Observation/alert: rejection data specific; enabling tool present only for MMP/lien paths.

Ledger/NAV/settlement: guard paths post nothing.

Invariants: integer kg, caps, unique ids enforced.

Evidence class: source-verified; no runtime probe.

## Conclusion

All enumerated failure modes have specific non-destructive rejections. Recovery remains incomplete for overflow (no enabling tool), the permanent haul cap, and the exploitable sale path.
