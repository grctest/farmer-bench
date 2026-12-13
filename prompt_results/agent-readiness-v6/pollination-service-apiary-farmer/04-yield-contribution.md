# Stage 4 - Yield contribution

Do `pollinationFactor` and `pollinationSensitivity` read rented colonies at bloom,
and does the no-delivery share settle only as a booking fee?

**Stage verdict: fully functional** (source-verified; runtime not re-probed).

## Evidence matrix

| Gate | Evidence | Class | Status |
|---|---|---|---|
| Sensitivity | `CROP_POLLINATION` table: required hives/acre and sensitivity per crop; `pollinationSensitivity` returns 0 for unlisted crops (`src/farmbench/engine/bees.ts:660-670`) | source-verified | pass |
| Factor formula | `1 + 0.15 * sensitivity * (2 * coverage * forage - 1)`, clamped to `[1 - 0.15s, 1 + 0.15s]`; coverage is `min(1, effectiveHives / (acres * required))` (`bees.ts:700-730`) | source-verified | pass |
| Live caller - field weather | `agronomy-field-weather.ts:17` | source-verified | pass |
| Live caller - agronomy yield | `agronomy.ts:1260,1367` uses `effectiveHives` and `rentedHivesForField` | source-verified | pass |
| Live caller - harvest | `crop-completion-harvest.ts:1198-1199` | source-verified | pass |
| Live caller - observation | `observe-alerts.ts:3246`, `observe-views.ts:2544`, `registry/observability.ts:782`, `work-order-label-checks.ts:229` | source-verified | pass |
| Rented credit | `rentedHivesForField` credits colonies seamed to the contracted field, so the rented colonies still serve that field | source-verified | pass |
| Honey-pool exclusion | the same colonies are excluded from the farm-wide `effectiveHives` pool used by other fields, so renting out transfers pollination rather than adding it | source-verified | pass |
| No-delivery settlement | booking-only settles `fee * colonies * 0.25`, marked `settlementKind: 'booking'` with a note; it never pays the delivery fee | source-verified | pass |
| Bloom timing | `bloomOverlapDays` increments only while the contracted field is flowering in the contract window; delivery requires it > 0 | source-verified | pass |
| Observable | `deliveryBasis` explains fulfilled colonies, forage, coordination and spray; risk mismatch is noted | source-verified | pass |

## Trace

- Engine: `pollinationFactor`, `pollinationSensitivity`, `requiredHivesPerAcre`,
  `effectiveHives`, `rentedHivesForField`, `activePollinationContractColonyIds`
  (`src/farmbench/engine/bees.ts`).
- Consumers: agronomy field weather and yield, harvest, observation, work-order label
  checks.
- Settlement: `createApiarySystem` Night block (`bees.ts:1659-1900`).

## Notes

- Renting out does not lose the contracted field's pollination credit, but it does
  reduce the hive pool available to other fields - the real opportunity cost the
  persona must weigh against the fee.
- A booking-only settlement pays a quarter of the fee while colonies were unavailable
  for honey during the window; that is the published fallback rule.
