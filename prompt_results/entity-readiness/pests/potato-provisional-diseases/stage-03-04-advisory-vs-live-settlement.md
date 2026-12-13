# Stages 3-4 - Advisory-only helpers vs the live settlement path (PVY / blackleg)

Fixed setup: seed 42, `realism_v1`, 365-day horizon. Runtime: **not re-probed**. Caller counts from `src/` (tests excluded).

## Stage 3 - The advisory-only trap

| Helper | Definition | Production callers | Classification |
|---|---|---|---|
| `pestDegreeDayPressure` | `pests.ts:905` | `field-work-advisory.ts:232`, `observe-alerts.ts:2073`, `observe-views.ts:2698` | Advisory only |
| `pestDailyGrowth` | `pests.ts:1062` | none | Dead export |
| `pestLossBand` | `pests.ts:1132` | `pestSettlementEconomics` (`pests.ts:730`), `pestTreatmentDecision` (`:1003`), `observe-views.ts:2702` | Has a settlement consumer (for profiles that settle) |
| `projectResistanceTrajectory` | `pests.ts:1192` | none | Advisory only |
| `pestTreatmentDecision` | `pests.ts:963` | `pestObservationAlerts` (`:684`), `field-work-advisory.ts:176`, `info-economy.ts:711` | Alert/advisory |

For PVY and blackleg:
- `pestObservationAlerts` calls `profileForCropState` **without** `includeProvisional` (`pests.ts:667-677`), so it never raises a threshold alert for them.
- `pestForecastAlerts` iterates the raw profile list and **can** name them, with the `provisional-advisory` label (`observe-alerts.ts:2059-2105`).
- `pestDegreesDayPressure` is the only pressure helper they reach, and it is advisory in every caller.

## Stage 4 - Live settlement path

| Gate | Evidence | Result |
|---|---|---|
| **Exposed** | Shared tools `scout_field` (`field-work.ts:698`), `spray_field` (`:369`), `harvest_field` (`:645`); no PVY/blackleg-specific tool | Pass |
| **Reachable** | Scouting can name the profile at emergence/vegetative; no enabling tool exists to act on it specifically | Partial |
| **Executed** | `advancePestPressure` runs in `agronomy.ts:914` but never receives these profiles; `diseaseInfectionPressure` in `crop-zones.ts:1947` selects via `profileForCropState` which excludes provisional (`pests.ts:544-546`) | PP-1: no execution path |
| **Effective** | No PVY/blackleg grade, value, yield or risk variable changes. The potato harvest branch reads `potatoBlightPressure`/`infectionPressure` for late blight (`crop-completion-harvest.ts:980-1003`) and nothing for PVY/blackleg | PP-1 |
| **Observable** | Scout card shows id/name and numbers but no provisional flag (`field-work-advisory.ts:257-287`); forecast alert shows `provisional`/`label` (`observe-alerts.ts:2084-2099`) | PP-3 |
| **Settled** | Nothing to settle; no lot carries a PVY/blackleg stamp | Not applicable |
| **Repeatable** | Trivially repeatable but economically inert | Not functional |

The two profiles are correctly excluded from settlement by `profileForCropState`; an audit that credited them with grade effects would be wrong.

## Verdict for stages 3-4

Advisory-only is the honest state, but the scout card omits the provisional label (PP-3) and no live pressure channel exists (PP-1).
