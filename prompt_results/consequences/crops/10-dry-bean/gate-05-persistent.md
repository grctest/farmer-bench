# Gate 5 - Persistent

Verdict: **Partially functional.** Stands, seedbank, rotation pressure, lots and receivables persist; the unharvested marker does not exist to persist, and hot-bin state cannot be created.

Audit identity: seed 1, standard ruleset, 730-day reasoning for year-boundary
claims, full observability, herd livestock detail, baseline perturbation,
standard difficulty, pragmatist stance. No runtime probe was run.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action and schema | `plant_field`, `harvest_field`, `manage_storage`, `sell_spot` |
| Registration and availability predicate | standard |
| Handler | `crop-completion.ts`; `crop-completion-harvest.ts`; `advanceStoredCropQuality` |
| Engine mutation | history, seedbank, stand, lot, ledger |
| Scheduler/Night caller | `clock.ts#advancePhase`; Night |
| Persisted state | `fields[]`, `inventory[]`, `ledger.postings` |
| Observation/alert | field status; storage alerts |
| Recovery action | replant/terminate, rotation, disposal |
| Buyer/disposal gate | grade gates |
| Ledger/NAV settlement | `computeNav` |
| Source symbols | `clock.ts#advancePhase`; `field-history.ts#withFieldHistory` (four-season slice); `phenology.ts#advanceCropStandTick` |
| Evidence class | source-verified |

| State | Survives day 365 | Mechanism |
|---|---|---|
| Failed dry-bean stand | Yes until replant/terminate | failed stand unchanged |
| Unharvested marker | **No** - never written | `withPlantingHistoryQuality` has no caller |
| Weed seedbank | Yes | `advanceWeedSeedbank` |
| Sclerotinia rotation pressure | Yes | four-season history |
| Lot moisture/grade/dock | Yes | lot fields persist; sale reads them |
| Hot-bin state / storageQuality | Not created | storage refuses the lot |
| Receivables/debts | Yes | ledger; `computeNav` |

An unharvested dry-bean stand mints no phantom pounds: no lot exists until harvest. The documented carryover penalty is simply unreachable.
