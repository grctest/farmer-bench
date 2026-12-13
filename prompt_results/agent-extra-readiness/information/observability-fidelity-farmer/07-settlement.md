# Stage 7 — Settlement

Do cash, NAV and outcomes match across fidelity levels for the same seed and actions?

**Yes by source construction.** Settlement is computed from `FarmState` only:

- `engine/scoring.ts#scoreFarmRun` and the NAV helpers (`engine/state/nav.ts#navFor`,
  `#terminalNavCents`) take state; no scoring path imports or reads
  `observability` (source scan of `engine/`, `season/`, `persistence/`).
- `Observation.basis`/`settlementBasis` marks advisory projections with
  `settlementInput: false` and keeps their ids disjoint from persisted ids
  (`engine/observe.ts#ADVISORY_PROJECTION_BASIS`, `#FORECAST_BASIS`, `#buildObservation`),
  so a fidelity-distorted observation value is never a settlement input even at `full`.
- The fidelity level is recorded as provenance, not settlement:
  `runner/results.ts:216-223` (three-level union in `ResultProvenance`) and
  `persistence/run-manifest.ts:25` (`observabilityLevel`, four-level type).

## Economic result

No cash/NAV claim is made for this lens. Because the transforms cannot reach state, the
expected settlement is identical across levels for identical actions; the economic risk is
decision error from suppressed or distorted reads (see 05-alerts.md), not settlement
mutation. **Runtime not re-probed**; no fixed-seed season was executed in this audit.

## Provenance defect

`ResultProvenance.observability` accepts only `full|noisy|delayed`
(`runner/results.ts:216-223`), while the manifest and the session accept `missing`
(`persistence/run-manifest.ts:25`, `runner/observability.ts:19-27`). A `missing` session can
therefore produce a result whose provenance cannot be represented; this is part of F4.
