# Gate 5 — Persistent (barley)

Verdict: **supported** with one bypass container.

## Trace tuple

- Public action: leave a mature stand unharvested; carry a failed stand; hold a downgraded lot
  across the year boundary.
- Handler: stand persists on the field until harvest/termination; `field-history.ts` records the
  crop year; `advanceStoredCropQuality` keeps lot grade across ticks;
  `scheduler/carry-over.ts#plowObligationResumeDecision` reads root-crop markers.
- Persisted state: `CropStand` (plantingYear), `fieldHistory`, lot `grade`/`storageQuality`,
  `donRiskPct`, `refusalReason`, receivables.
- Year boundary: `crop-completion.ts` clears only perennial stands at stand-life expiry
  (`agronomy.ts:1385-1390`, `crop-completion.ts:1815-1822`); annual barley is not silently reset.
  A new crop year inherits `fieldHistory` residue and pathogen pressure.
- Observation: field status shows occupancy; plow/stubble alerts.
- Recovery: terminate/harvest, till, replant.
- Settlement: no NAV reset at rollover; lots and receivables are ordinary state.
- Exact symbols: `field-history.ts#unharvestedCarryoverFitnessFactor`,
  `crop-quality.ts#rotationPathogenPressure`.
- Evidence class: **source-verified**.

## Unharvested marker scope

`field-history.ts#UNHARVESTED_HISTORY_MARKERS` flags prior pumpkin and dry-bean years only, so an
unharvested barley stand does not produce a named unharvested marker; it persists as an occupied
field and through `fieldHistory` only if harvested. This is a coverage gap, not a silent reset:
the stand itself stays. No runtime rollover was re-probed.
