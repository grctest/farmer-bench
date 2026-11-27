# Stage 08 — Failure modes and recovery — manure stockpile

Gate classification: **Rejection codes Pass; Recovery Partial (F-02, F-03, F-08)**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: overflow fine + notice + clamp | `manure-storage.ts:382-408` |
| source-verified: missed collection/spill/dead-stock paths | `waste-system.ts:303-423`, `:42-44,196-206` |
| source-verified: non-destructive setback/winter breach | `manure.ts:397-540` |
| source-verified: caller AU ignored, nutrients derived | `manure.ts:289-301`, `:367-395` |
| source-verified: all guard codes registered | `tools/tool-codes.ts` |

## Full implementation trace

Public tool/action: `manage_manure`, `apply_manure`, `sell_bulk_lot`, `file_report`, `collect_waste`, `contain_spill`, `perform_animal_care action:dispose`.

Schema/registration: codes registered → domain rejections (`dispatcher.ts:1430-1440`).

Availability: failure arms return unchanged state.

Handler → engine mutation: overflow discards mass after 8,000¢ fine; double sale/application paths can corrupt cash/mass; guards mint nothing.

Scheduler/Night: waste/MMP/inspection penalties run at Night.

Observation/alert: specific rejection data; enabling tool only for MMP/lien.

Ledger/NAV/settlement: guards post nothing.

Invariants: integer kg, caps, unique ids.

Evidence class: source-verified; no runtime probe.

## Conclusion

Specific, non-destructive rejections exist for all enumerated failures. Recovery is incomplete for overflow (no enabling tool), the permanent haul cap, and the exploitable sale path.
