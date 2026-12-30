# Gate 06 — Observable and actionable

**Verdict: Partially functional.**

The whole-field `coverMix` readout is rich (biomass, GDD, stage, seed-set flag,
frost risk, service-credit amount, deadline, next tool). But the emitted alert
for a whole-field cover points at `terminate_intercrop`, which refuses without a
`field.intercrop` seam, and no deadline alert fires for a whole-field cover's
termination window.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool | `get_field_status` (read), `get_intercrop_status` (read), `get_observation` |
| Handler | `observability.ts` (field status `coverMix` block); `observe-views.ts#fieldObservation`; `buildObservation` |
| Engine mutation | none (reads persisted state) |
| Scheduler / Night caller | per-round observation build; `intercropAlerts` in the alert fan-in |
| Persisted state read | `field.cropStand`, `field.forageKgHa`, `field.intercrop`, `field.serviceCreditPostedYearIndex`, `field.cropStand.gddAccrued` |
| Observation / alert | see below |
| Recovery | `terminate_crop` / `graze_cover_crop` / `plant_intercrop` |
| Buyer gate | `unsellable: true` on the coverMix readout |
| Ledger / NAV | `serviceCreditCents` reported on the readout |
| Evidence class | `source-verified` |

## Disclosure inventory

- `get_field_status.coverMix` (whole-field `cropStand.cropId === 'cover_mix'`):
  `forageKgHa`, `stage` (`interseeded | emergence | vegetative_biomass |
  winter_dormancy | spring_regrowth | terminated`), `gddAccrued`, `gddTarget`,
  `gddFraction`, `seededYearIndex`, `seededDay`, `seedSet`
  (`stage === 'mature' || gddFraction >= 1`), `frostThresholdC` (-8),
  `frostRisk`, `nextTool: 'terminate_crop'`, `serviceCreditCents`,
  `terminationWindow: { season: 'spring', startDay: 60, endDay: 151 }`
  (`observe-views.ts`).
- `get_crop_guide` `coverMixBulletin`: `unsellable`, `harvestMeans`,
  `economicLoop`, `enablingTool: 'terminate_crop'`, planting window,
  `interseedAllowed`, seed rates, N credit, service credit, termination window.
- `get_intercrop_status`: per-field intercrop age, forage, N credit, rest days,
  parasite load, minimum termination age, `terminationEligible`,
  `qualityFactor`; `alerts: intercropAlerts(state).length`.
- `intercropAlerts` (fanned into observation): for a standing cover:
  `intercrop:${fieldId}` "still standing" (low, `enablingTool:
  'terminate_intercrop'`); plus `intercrop:graze_floor:${fieldId}` when
  `forageKgHa <= 800` or `intercrop:no_herd:${fieldId}`.
- `observe-alerts.ts` `field:${fieldId}:cover_ready` (medium,
  `enablingTool: 'terminate_intercrop'`) — only fires when `field.intercrop`
  exists and age ≥ 30 days.
- `weedManagementAlerts`: `weed:${fieldId}:seedbank` when the bank is medium or
  large (`enablingTool: 'scout_field'`).

## Gaps

- **F7**: For a whole-field cover (`field.intercrop === undefined`) the
  `intercropAlerts` entry names `terminate_intercrop`; calling it returns
  `ENABLING_TOOL_REQUIRED` with `enablingTool: 'terminate_crop'` (it checks for a
  `field.intercrop` seam or a bound `terminate_cover` order). The correct tool
  is `terminate_crop`.
- **No termination-deadline alert**: `terminationWindow` is static
  (`startDay 60`, `endDay 151`) on the readout but no deadline/alert is emitted
  when the window opens/closes or when the stand passes GDD 1.0 (seed set).
- **No explicit seed-set alert**: `seedSet` is a boolean on the readout only.
- **Zoned fields**: `coverMix` is projected from `field.cropStand` only, so a
  zoned cover stand is invisible in this block (only `zone` views show it).
