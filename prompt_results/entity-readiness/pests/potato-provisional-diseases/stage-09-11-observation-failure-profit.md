# Stages 9-11 - Observation, failure modes, profit and repeatability (PVY / blackleg)

Fixed setup: seed 42, `realism_v1`, standard diversified farm, 365-day horizon. Runtime: **not re-probed**. Economics are source arithmetic only.

## Stage 9 - Observation and alerts

| Surface | Evidence | What it discloses |
|---|---|---|
| `scout_field` | `field-work.ts:955-1024` | Profile id/name, degree days, wetness hours, action/economic threshold, treatment block, `advisoryOnly: true`; **no provisional flag** (`field-work-advisory.ts:257-287`) |
| Forecast alert | `pestForecastAlerts` (`observe-alerts.ts:2019-2108`), wired `observe-views.ts:4427` | Next-day pressure against the action threshold with `[provisional-advisory: estimate/low profile, not settlement]`, `data.provisional`, `data.label`, `data.advisoryOnly` |
| Threshold alert | `pestObservationAlerts` (`pests.ts:634`) | Excludes provisional profiles by default (`:667-677`), so none fires for PVY/blackleg |
| Stage window / deadline | None for these profiles | Gap |

So provenance is visible on one surface (forecast alert) and hidden on another (scout card); the two surfaces also disagree about whether the profile is alert-worthy (PP-3).

## Stage 10 - Failure modes and recovery

| Scenario | Evidence | Specificity / recovery |
|---|---|---|
| Out-of-stage pest | Stage gates in `profileForCropState` (`pests.ts:547-553`); at mature neither profile matches | Specific; scouting still returns a record without epidemiology |
| Insufficient cash for treatment | No PVY/blackleg treatment exists to fund; a generic spray still queues with `INSUFFICIENT_INVENTORY` (`registry-work-orders.ts:1990-2012`) | Not applicable to these profiles |
| Blocked label/PHI | Generic label gates (`work-order-label-checks.ts:276-302`); PHI at harvest (`crop-completion-harvest.ts:646-667`) | Applies to any potato fungicide |
| Weather-washed spray | `RAINFAST`/wind/inversion cuts | Applies generically |
| Untreated outbreak | No consequence exists, so nothing is taken | PP-1: the "outbreak" is inert |
| Caller-forged efficacy | No efficacy argument | Not possible |
| Duplicate treatment | `DUPLICATE_SPRAY` (`field-work.ts:439-459`) | Specific |

No rejection mints a lot or cash; but the "untreated outbreak" scenario has no loss at all, so recovery is vacuous rather than demonstrated.

## Stage 11 - Profit, invariants and repeatability

- **Profit:** cannot be reconciled: there is no PVY/blackleg revenue or loss line. The 3,800/3,200¢ costs are advisory constants (PP-2). Economic viability for these profiles: **not functional**, and not merely unverifiable.
- **Invariants:** `assertStateInvariants` (`invariants.ts:121`) is unaffected because these profiles persist nothing.
- **Repeatability:** the advisory reads repeat deterministically, but a second season proves nothing about pressure or resistance for these profiles.
- **Technical support:** partial (identity and bounded advisory only). **Economic support:** not functional.
