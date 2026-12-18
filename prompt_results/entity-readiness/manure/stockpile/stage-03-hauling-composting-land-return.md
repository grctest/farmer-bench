# Stage 3 — Hauling, composting and land return

**Evidence frame:** seed `1`, `standard` ruleset, default opening, 365-day horizon (recorded, not executed). All rows **source-verified**.

**Verdict:** **Partial** — haul and compost land-return are complete and settled; direct stockpile→field spread through `apply_manure` is gated on the herd pool (M-01).

## Public tool / action and exact schema

- `manage_manure` actions `haul|sell` (require `facilityId`, `kg`), `pile` (`facilityId`, `feedstockKg`), `turn` (`windrowId`), `apply` (`windrowId`, `fieldId`) — `src/farmbench/tools/registry/manure-storage.ts#manureStorageToolEntries` `:156-176`; hand-written closed schema, `field_work`, `M/A/E`.
- `apply_manure` — `src/farmbench/tools/registry/manure.ts#manureToolEntries` order 19, domain `field_work`, phase `*`, generated schema; description requires `herd_id`, `field_id`, `manure_kg`, `application_method` (L-02: not enforced as required).
- `sell_bulk_lot` — same file, order 19.2, domain `markets`, `M/A/E`, generated schema (`inventoryLotId`, `qty`).

## Registration and availability predicate

As stage 1; both tools provider-visible, no domain/availability gate. `field_work` and `markets` are in `DRY_RUN_DOMAINS`, so `dry_run` is admitted and previews are isolated (`tools/dry-run.ts#invokeDryRun`).

## Handler → engine mutation → persisted state

| Gate | Source symbol (exact) | Evidence |
|---|---|---|
| Haul whole-kg + cap | `src/farmbench/engine/manure-storage.ts#haulManure` `:747-859` — `Number.isSafeInteger(kg) && kg ≥ 1`, `haulsForYear(state, clock.yearIndex).length < MAX_MANURE_HAULS (24)`, `kg ≤ facility.levelKg` (`INSUFFICIENT_INVENTORY`). | source-verified |
| Freight + sale authority | `:782-787` `freightCostCents(distanceKm, loads)` with `MANURE_KG_PER_LOAD` (`:115`); `priceCentsPerKg` from catalog `manure` product (`livestock.json:195-200`, unit kg) or `MANURE_PROVISIONAL_CENTS_PER_KG` (`:725`); caller price not accepted by the handler signature. | source-verified |
| Settled lot, one cash credit | `:820-848` mints `SettledManureLotState` (`saleSettled: true`, `valueCents: 0`); `sell_bulk_lot` (`manure.ts#sellBulkLot` `:69-89`) zeroes quantity with `revenueCents: 0` / `ALREADY_SETTLED`, so the haul sale is not paid twice. | source-verified |
| Mass debits once | `:802-811` `removeManureFromPool(min(kg, herdManureKg))` + `drawManureFromStorage(..., 'hauled', facilityId)`; mass ledger `hauledKg` incremented (`withMassDelta` `:234-249`). | source-verified |
| Compost build | `#buildCompostPile` `:862-933` — whole `feedstockKg`, stored-mass authority, 12-windrow cap, whole-kg `finishedKg = floor(feedstock × COMPOST_FINISHED_SHARE)`, `lostKg` complement; sequence id uses cumulative `windrowFeedKg` and active suffix (`:887-896`) to avoid id reuse. | source-verified |
| Compost constants | `COMPOST_TURNS_REQUIRED = 3`, `COMPOST_CURE_DAYS = 60`, `COMPOST_FINISHED_SHARE = 0.55` (`manure-storage.ts:102-104`); `COMPOST_TURN_LABOUR_HOURS = 1.5` (`:106`), `COMPOST_CURE_LABOUR_HOURS = 2` (`:109`). | source-verified |
| Turn | `#turnCompost` `:936-982` — rejects cured (`ALREADY_CONTAINED`), enforces ≥7-day interval (`PREREQUISITE`), increments `turnCount` and `labourHours`; owner-hour gate in tool (`MANURE_OWNER_HOURS.pile/turn = 1.5`, `manure-storage.ts registry :31-34, :76-117`). | source-verified |
| Cure | `advanceManureStorageNight` `:626-677` cures when `turnCount ≥ 3` **and** absolute age ≥ 60 days, books one cure labour charge (`curedOnYearIndex` guard). | source-verified |
| Land return (compost) | `#applyFinishedCompost` `:985-1153` — requires `cured`, valid field, `manureProfileIdForSpecies(windrow.feedstockSpeciesId) !== null` (else `UNSUPPORTED` before any charge), calls `src/farmbench/engine/soil-amendments.ts#applySoilAmendment(state, fieldId, 'compost', clock)` (`:1006`; catalog `soil_amendment.json:22-25` = 4,200¢/acre), then setback/winter gates, scaled nutrients via `applyNutrients`, removes windrow (`:1137`). | source-verified |
| Land return (direct) | `src/farmbench/tools/registry/manure.ts#applyManure` `:215-832` — **gates `manureKg ≤ herd.manureKg` (`:255-262`) before `drawManureFromStorage` (`:719`)**; applies `applyNutrients(field.soil, scaled.soilApplication)` (`:702-710`) and records a `DrawnApplicationRecord` stamped `storageDrawn: true`. | source-verified |
| Invariants | `assertManureStorageState` checks haul/windrow caps and `finishedKg + lostKg ≈ feedstockKg` (`invariants-extra.ts:1396-1480`); mass conservation keeps `hauledKg`/`windrowFeedKg` debits reconciled (`manure-invariants.ts:340-356`). | source-verified |

## Observation / alert

- `manage_manure action=status` exposes `hauls`, `haulsThisYear`, `haulLimitPerYear: 24`, windrow `turnCount`/`cured`, `turnDue` and alert ids (`manure-storage.ts registry :240-258`).
- `manureAlerts` emits `manure:cured:<id>` and `manure:turn_due:<id>` with `enablingTool: 'manage_manure'` (`manure-storage.ts:1245-1267`).
- `observe.ts#manureReadinessObservation` `:3902-3914` publishes windrow `stage: turning|curing|ready`.

## Ledger / NAV settlement

- Haul: `pay()` posts freight debit `storage` / revenue credit `other_income` and net cash (`:812-819`); sale lot is zero-value and pre-settled.
- Compost: `applySoilAmendment` posts `fertilizer` debit and `cash` credit (4,200¢/acre) with idempotency same clock-stamp (`soil-amendments.ts:251-263, :319-354`); turn/cure labour charges post `labor` debit via `pay()`.
- `sell_bulk_lot` for a non-settled kg lot posts cash debit / `other_income` credit at catalog price (`manure.ts:143-155`); settled lots pay zero.

## Caveat (M-01, Medium)

Direct `apply_manure` cannot spend stored stockpile mass: it requires the requested kilograms to be present in `herd.manureKg`. After a herd is sold or its pool is drawn down, a full stockpile still has mass (`facility.levelKg`) but every `apply_manure` call returns `INSUFFICIENT_INVENTORY` before the storage draw. The compost path is not affected because `applyFinishedCompost` uses stored mass as its authority. See [findings-and-fixes.md](findings-and-fixes.md).

## "Resolved since prior audit" (historical)

- Prior audit stage 3 was Pass (historical `stages.md:9`). Current source still verifies the haul/compost chain; M-01 is a newly articulated reachability gap from tracing the direct spread handler, not a regression of prior code.
