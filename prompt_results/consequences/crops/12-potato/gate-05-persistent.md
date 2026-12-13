# Gate 5 — Persistent (potato)

Verdict: **supported** for stand/rotation/cellar/plow state; **partial** for enforcement.

## Trace tuple

- Public action: leave a mature potato crop unharvested; carry a sample lot and plow obligation
  across the year boundary.
- Handler: `crop-completion-harvest.ts:231` sets `plowRequiredNext`; `crop-operations.ts:1989-2002`
  clears it on a completed till; `scheduler/carry-over.ts#plowObligationResumeDecision` holds a
  paused follower; `field-history.ts` keeps the crop-year record; `advanceStoredCropQuality`
  keeps cellar state; `market-system.ts` keeps lot value.
- Persisted state: `CropStand`, `fieldHistory`, `plowRequiredNext` + since-year/day,
  `storageQuality`, lot `grade`, receivables.
- Year boundary: only `per_cut` stands clear at stand-life expiry; potato is annual and is not
  silently reset. `plowRequiredNext` persists until a till.
- Observation: `plow_obligation` alert (`observe-alerts.ts:1108-1130`).
- Recovery: complete a till pass; pay the plow cost.
- Buyer/disposal: sale of lots unaffected by the field flag.
- Ledger/NAV: till fuel/labour debit; no NAV reset.
- Exact symbols: `field-history.ts#plowObligationFromHistory`,
  `crop-operations.ts#applyFieldOperationCompletion`.
- Evidence class: **source-verified**.

## Enforcement gap

Persistence is correct, but the "hard prerequisite" is enforced only in the whole-field planting
function. With zones enabled by default (`run-config.ts#SPATIAL_DEFAULTS`), planting routes to
`createZonedPlantingWorkOrder` (`registry-work-order-planting.ts:772-786`), which has no plow
check; settlement then applies only `plowPenaltyFactor` 0.85 (`crop-completion.ts:1000`). See
PT-1.
