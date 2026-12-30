# Stage 3 — Hauling, composting and land return

**Outcome: Partially functional (source-only).** Haul, compost, turn and finished-compost application all mutate state and settle once; two defects limit the loop: same-day duplicate compost skips the amendment charge (LAG-06) and the `dispose` action is rejected by the invariant hub once windrows/overflow marks exist (LAG-01). `apply_manure` land return is gated on the herd pool, not storage (LAG-07).

## Trace — haul / export

| Gate | Public surface | Predicate | Handler → mutation | Persisted state | Observation | Ledger / NAV | Symbol | Evidence |
|---|---|---|---|---|---|---|---|---|
| Exposed | `manage_manure action=haul` or `sell` (`facilityId`, `kg`, `distanceKm`) | `phase: M/A/E` | `haulManure(state, facilityId, kg, distanceKm, clock, action==='sell', priceCentsPerKg)` | appends `ManureHaulRecord`; draws `max(0, min(kg, herdKg))` from the pool and `kg` from the facility (`drawManureFromStorage(..., 'hauled')`) | `manage_manure status.hauls`, `haulsThisYear`, `haulLimitPerYear: 24`; `manureReadiness.massLedger.hauledKg` | freight `round(distanceKm × loads × 185)` debit `storage`; if `sell`, credits `livestock_sales` (`other_income` when account is `other_income`) with `round(kg × priceCentsPerKg)`; cash recomputed from the ledger | `haulManure`, `haulsForYear`, `MAX_MANURE_HAULS = 24`, `MANURE_KG_PER_LOAD = 22_680` | `source-verified` |
| Reachable | same | facility exists, `kg` a positive safe integer ≤ `facility.levelKg`, `kg` hauls this crop year < 24, cash + revenue ≥ freight | same | record id `HAUL-<year>-<day>-<n>` | — | — | same | `source-verified` |
| Executed | same | — | on `sell`, mints an inventory lot `{ productId: 'manure', quantity: kg, unit: 'kg', valueCents: 0, saleSettled: true }` | `extendedSystems.manureStorage.hauls`; `inventory` | — | revenue credited once at haul; `sell_bulk_lot` retires the `saleSettled` lot with no second credit; a repeat returns `ALREADY_SETTLED` | `haulManure`; `sellBulkLot` (`src/farmbench/tools/registry/manure.ts`) | `source-verified` |
| Effective | — | — | sale price is the catalog product `manure` (2¢/kg, unit `kg`) when present, otherwise `MANURE_PROVISIONAL_CENTS_PER_KG = 1.2`; the result labels `priceSource: 'catalog' \| 'provisional'` | — | — | caller price is never accepted | `MANURE_PROVISIONAL_CENTS_PER_KG` | `source-verified` |
| Observable | status / observation / alerts | — | — | — | `daysToFull`, `fillPct`, `massLedger` update | — | `manureAlerts` | `source-verified` |
| Settled | — | — | — | haul record persists across years (cap reads `haulsForYear(clock.yearIndex)`) | — | one ledger entry; lot retired without second payment | `haulsForYear` | `source-verified` |

## Trace — compost pile, turn, cure, land return

| Gate | Public surface | Predicate | Handler → mutation | Persisted state | Observation / alert | Ledger / NAV | Symbol | Evidence |
|---|---|---|---|---|---|---|---|---|
| Exposed | `manage_manure action=pile` (`facilityId`, `feedstockKg`), `action=turn` (`windrowId`), `action=apply` (`windrowId`, `fieldId`) | `phase: M/A/E`; owner-hour gate (`OWNER_OPERATOR_BANDS.maxHoursPerDay`) returns `OWNER_HOURS_EXCEEDED` with `enablingTool: 'end_day'` | `buildCompostPile`, `turnCompost`, `applyFinishedCompost` | `massLedger.windrowFeedKg`; windrow record | `manureReadiness.windrows[].{stage, ageDays, cureTargetDays, turnCount, cured}`; `manure:cured:<id>`, `manure:turn_due:<id>` | pile cost 0; turn cost 0 (hours booked); apply posts `applySoilAmendment` cost | `buildCompostPile`, `turnCompost`, `applyFinishedCompost` | `source-verified` |
| Reachable | same | pile: `feedstockKg` safe integer ≤ `facility.levelKg`, windrows < 12; turn: not cured, ≥ 7 days since last turn (else `PREREQUISITE`), else `ALREADY_CONTAINED` if cured; apply: `cured === true` (else `NOT_READY`), field exists (`UNKNOWN_FIELD`), feedstock species has a profile (`UNSUPPORTED`) | same | windrow id `COMPOST-<year>-<day>-<seq>`; `finishedKg = floor(feedstockKg × 0.55)`, `lostKg = feedstock − finishedKg` | — | — | `COMPOST_TURNS_REQUIRED = 3`, `COMPOST_CURE_DAYS = 60`, `COMPOST_FINISHED_SHARE = 0.55` | `source-verified` |
| Executed | same | Night cure: `turnCount ≥ 3` and `age ≥ 60` days | `advanceManureStorageNight` sets `cured`, stamps `curedOnYearIndex`/`curedOnDay`, books `COMPOST_CURE_LABOUR_HOURS = 2` at `COMPOST_LABOUR_CENTS_PER_HOUR` once (`curedOnYearIndex === undefined` guard) | windrow `cured`, `labourHours` | — | cure labour debits `labor`, credits `cash` once | `advanceManureStorageNight` | `source-verified` |
| Effective | same | — | `applyFinishedCompost` calls `applySoilAmendment(state, fieldId, 'compost', clock)`, then re-checks `manureSetbackCheck` and `manureWinterSpreadAssessment`/`isWithinProvisionalWinterManureBan`, records `manure_runoff` / `manure_window` violations, scales N/P/K by `efficacyFactor`, applies them to `field.soil` via `applyNutrients`, and removes the windrow | `field.soil.{nitrogenKgHa,phosphorusKgHa,potassiumKgHa}`; `field.amendments[]` (compost record); windrow removed | `get_observation` field soil reads | `applySoilAmendment` charges `field.acres × catalog compost price` (4,200¢/acre default catalog) to `fertilizer`, credits `cash`; `applyFinishedCompost` returns `costCents` | `applyFinishedCompost`, `applySoilAmendment` | `source-verified` |
| Observable | status / observation | — | — | — | `manureAlerts` turn-due/cured; `soilAmendmentAlerts`; `manureReadiness.applications` | — | — | `source-verified` |
| Settled | — | — | — | windrow removed; `massLedger` unchanged by apply (mass already booked as `windrowFeedKg` at pile build) | — | one amendment charge | — | `source-verified` |

## Land-return gap (LAG-07)

`apply_manure` (`src/farmbench/tools/registry/manure.ts`) requires `manureKg ≤ herd.manureKg` before it will draw from storage. Once the producing herd is sold (or the pool is otherwise depleted) the lagoon can still hold mass, but the only land-return path is `buildCompostPile → turn → applyFinishedCompost`; `apply_manure` rejects with `INSUFFICIENT_INVENTORY`. This is a real design seam (the pool and store are separate views of the same mass), and it leaves the "land return" leg unreachable for stored mass without composting. `source-verified`.

## Duplicate-compost defect (LAG-06)

`applySoilAmendment` returns `{ ok: true, state (unchanged), data: { costCents: 0 } }` when a `compost` amendment record already exists for the same `(yearIndex, day)` on that field. `applyFinishedCompost` does not distinguish that from a fresh application, so it proceeds to add the second windrow's nutrients and remove the windrow, while charging nothing. Two cured windrows applied to one field on one day therefore return one amendment charge and two nutrient applications. `source-verified`.

## Dispose defect (LAG-01)

`manage_manure action=dispose` removes a zero-level facility from `manureStorage.facilities` but leaves:
- `extendedSystems.manureOverflowMarks` containing the removed facility id (fails `assertManureStorageState` → `manure overflow marks must name live facilities`), and
- any `windrows[].facilityId` pointing at the removed facility (fails `manure windrow is invalid`).

The dispatcher calls `assertStateInvariants` after every mutating tool and converts a failure into a `VALIDATION_ERROR` / `INVARIANT_VIOLATION` rejection without committing, so the reliable action is dead once any windrow exists. A stale overflow mark can be cleared by waiting one Night at ≤ 90 % fill, but the orphan windrow cannot. `source-verified`.
