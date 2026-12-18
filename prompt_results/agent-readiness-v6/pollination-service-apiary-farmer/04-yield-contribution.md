# Stage 4 — Yield contribution

**Classification: partially functional.** Rented colonies are counted at bloom through `pollinationFactor`/`pollinationSensitivity` and at harvest through the same canonical factor, and a no-delivery contract settles only the 25% booking fee. One **Low** finding remains open: **PS-01** — a calendar-fallback contract (no field stand bloom window) reserves colonies but carries no `fieldId`, so no delivery can be recorded and the rented colonies contribute no yield anywhere.

## Complete trace

| Step | Current reality (exact symbol / line) | Evidence class |
| --- | --- | --- |
| Public tool / action | `manage_bees action=offers` (field-timed via `pollinationOffers`, `registry-apiary-contracts.ts:71-135`, or calendar fallback `:136-207`), `action=accept_contract` (`:346-579`), and `get_field_status` pollination read (`tools/registry/observability.ts:765-807`). | source-verified |
| Exact schema | `fieldId`/`field_id`, `cropId`/`crop_id`, `offerId`, `hiveCount` admitted by `fallbackArgKeysFor`; pollination factor read is read-only. `fieldId` selects real `state.fields` (`registry-apiary-contracts.ts:71-73`) so a caller cannot stamp a fabricated field. | source-verified |
| Registration / availability | `manage_bees` (`apiary.ts:42-55`) M/A/E; `get_field_status` is a foundation read available in all phases (`tool-plumbing.md#Time and foundation`). | source-verified |
| Handler | `accept_contract` stamps `fieldId`/`cropId` on the contract and each colony's `apiarySeams` entry only when `offer.fieldId !== undefined` (`:502-519`). | source-verified |
| Engine mutation (yield) | `src/farmbench/engine/bees.ts#pollinationSensitivity` (`:647-649`) and `#pollinationFactor` (`:688-713`) convert effective hives + forage weather to a bounded yield factor. Flowering tick: `src/farmbench/engine/agronomy.ts:1286-1291` computes `onFarmHiveCount = effectiveHives(apiary, rentedColonyIds)` (rented excluded) and `:1393-1412` adds `rentedHivesForField(state, field.id, year, day)` before `canonicalPollinationFactor`. Harvest: `src/farmbench/engine/crop-completion-harvest.ts#harvestPollinationValueFactor:217-249` uses the same `effectiveHives + rentedHivesForField` basis, capped at 1 for root crops. `canonicalPollinationFactor` at `agronomy-field-weather.ts:8-28` is the single bridge. | source-verified |
| Reservation-to-field mapping | `src/farmbench/engine/bees.ts#rentedHivesForField:803-829` builds `fieldByColony` from `state.apiarySeams` and credits only rented colonies whose seam field equals the target field (`:815-826`). `activePollinationContractColonyIds` (`:749-765`) supplies the reserved set. | source-verified |
| Scheduler / Night caller | Apiary system runs each tick (`systems.ts:186`, `bees.ts#createApiarySystem:1063+`); `bloomOverlapDays` increments only when a reserved colony's seam field is flowering (`bees.ts:1559-1580`). Settlement at Night when `day >= endDay && phase === 'night'` (`:1703-1711`). | source-verified |
| Persisted state / invariants | `bloomOverlapDays`, `fulfilledColonies`, `settlementKind`, `settlementCents` on contract; `assertApiaryContracts` re-derives settlement (`invariants-livestock.ts:823-847`). | source-verified |
| Observation / alert | `get_field_status` publishes `factor`/`pollinationFactor`, `hives`, `requiredHivesPerAcre`, deficit and spray risk (`observability.ts:803-...`); `observe-views.ts:3122-3131` and `observe-alerts.ts:3452-3460` publish the same rented-hive basis; `qualityHistory.pollinationFactor` is read at `observability.ts:787`. | source-verified |
| Ledger / NAV settlement | Delivery: `nightPayableCents = round(fee × fulfilled × feeFactor) − depositAppliedCents`, posted `debit cash / credit custom_work` for `rent-out` (`bees.ts:1800-1832`, `:1912-1951`). No delivery: `settlementKind='booking'`, `settlementCents = round(fee × colonyIds.length × 0.25)`, so `nightPayableCents = 0` because the deposit already equals the booking share (`:1805-1809`, `:1791-1799`, `:1815-1818`). | source-verified |

## Evidence matrix

| Claim | Check | Result | Class |
| --- | --- | --- | --- |
| `pollinationFactor`/`pollinationSensitivity` read rented hives at bloom | `agronomy.ts:1393-1412` → `canonicalPollinationFactor` → `pollinationFactor` | Pass | source-verified |
| Harvest uses same factor | `crop-completion-harvest.ts:230-245` | Pass | source-verified |
| Rented colonies excluded from farm-wide pool | `effectiveHives(apiary, rentedColonyIds)` at `agronomy.ts:1291` and `crop-completion-harvest.ts:233` | Pass | source-verified |
| No-delivery settles only as booking fee | `settlementKind` branch and once-keyed zero night payable | Pass | source-verified |
| Field-timed contracts deliver | seam stamped at accept, `bloomOverlapDays` gated on seam field, delivery branch reachable | Pass | source-verified |
| **Calendar-fallback contracts deliver** | fallback offer has no `fieldId`; seam loop skips; `rentedHivesForField` returns 0; `bloomOverlapDays` stays 0 | **Fail (PS-01)** | source-verified |

## PS-01 — calendar-fallback rental reserves colonies with no delivery field (Low, open)

- **Evidence (source-verified):** `pollinationOffers` builds the calendar fallback `POLL-<year>-<startDay>-<endDay>` with no `fieldId`/`cropId` (`registry-apiary-contracts.ts:194-207`). `accept_contract` skips seam stamping when `offer.fieldId === undefined` (`:509`). The contract still gets `colonyIds` and `direction: 'rent-out'` (`:436-451`, `:491`). `rentedHivesForField` requires a seam mapping to the field (`bees.ts:815-826`), so it returns 0 for every field; `contractsWithOverlap` requires a seam field to be flowering (`bees.ts:1568-1571`), so `bloomOverlapDays` stays 0; `deliveredColonyIds` rejects a colony with `seam.fieldId === undefined` (`bees.ts:1712-1716`). Settlement therefore takes the `booking` branch (`bees.ts:1788`, `:1805-1809`).
- **Consequence:** the agent loses the colonies' on-farm pollination contribution (they are excluded from `effectiveHives`) and receives only the 25% booking fee, with no path to record delivery. This is a genuine but localized edge case: it requires a calendar-fallback offer (no field stand bloom window), i.e. contracting outside the field-timed offer path.
- **Evidence class:** source-verified (derived from current code); historically recorded as PS-01 in the prompt's "Still open" note, confirmed at its current symbol owner.

Exact fix, severity, and regression scenarios are in [findings-and-fixes.md](findings-and-fixes.md).
