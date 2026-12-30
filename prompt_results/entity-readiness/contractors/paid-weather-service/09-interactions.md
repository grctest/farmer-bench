# Interaction with fields, herds, machines and staff

## Scope

Advice touches work-window decisions, sensors and cash, not field or herd
biology directly. Verify no hidden dependency on machine capacity beyond the
decisions it informs, that reading a forecast does not silently mutate weather
state, and that work orders consume the forecast through the documented
multiplier path.

## Evidence matrix

| Surface | Touches | Does not touch | Evidence class |
|---|---|---|---|
| `get_advice` (weather topics) | `ledger`, `finance.cashCents`, `extendedSystems.infoNetwork` (`adviceReads`, `adviceRequestKeys`, `weatherSignalRequests`, `adviceOwnerHoursToday`), `extendedSystems.wellbeing.workedHoursToday` (+0 for paid weather) | `fields`, `livestock`, `machinery`, `weather` cache, `workWindow`, `scheduler` | source-verified |
| `advanceAdviceNight` | `extendedSystems.infoNetwork.deliveredSignals`, pending lists | field/herd biology | source-verified |
| Harvest work order | `createOperationWorkOrder` reads `deliveredSignals` + `frostBufferC(field)`; no tool or engine mutation other than the refused/created order | no machine-capacity input to the frost verdict | source-verified |
| Storm gate | reads `adviceSignalRef` + cached work window | no resource/capacity input | source-verified |
| Work window | `manage_work_windows` / `advanceWorkWindowNight` (own seam); advice reads call `workWindowGate` read-only | — | source-verified |
| Forecast read | `forecastWeatherWithConfidence` / `dailyWeather` / `weatherForField` are pure reads | no weather mutation | source-verified |
| Herds | no advice path reads or writes herd state | — | source-verified |

## Analysis

- Advice is cash, ledger, information state and work-order gating. It never
  edits field, herd, machine or weather truth.
- Reading a forecast is a pure state read (`dailyWeather`,
  `forecastWeatherWithConfidence`, `workWindowGate`), so it cannot silently
  mutate weather state.
- The harvest frost gate uses the field's protected buffer
  (`frostBufferC(field)`) and the stand's crop id; it does not consult machine
  capacity, operator availability or field biology.
- The one field-level consequence is the frost caveat in PW-19: the published
  `frostGate` uses the first cropped field, not the field being harvested, and
  the harvest gate iterates every fresh delivered signal regardless of which
  field/crop it was bought for (a regional forecast). That is a cross-field
  coupling worth documenting, not a hidden capacity dependency.

## Outcome

**Pass** — no hidden dependency on machine capacity, no weather-state mutation
from a read, and the documented multiplier path is the only way a forecast
reaches a work order.

Evidence class: `source-verified`. Runtime path not re-probed.

