# Stage 3 — Hauling, composting and land return

**Verdict: Source-functional with a species-profile caveat (CW-02).** `haulManure`, `buildCompostPile`, `turnCompost` (3 turns, 7-day cooldown) and `applyFinishedCompost` (0.55 finished share, delegating to `soil-amendments.ts#applySoilAmendment`) move mass from facility to field and post cash once. All evidence `source-verified`; no runtime probe.

## Evidence matrix

| Claim | Source symbol | Evidence class |
|---|---|---|
| Haul/export priced by freight, one settled lot, 24/year cap | `manure-storage.ts#haulManure` `:747-859`, `#haulsForYear` `:733-740`, `MAX_MANURE_HAULS` `:113` | source-verified |
| Build windrow from stored feedstock; 0.55 finished share, documented shrink | `manure-storage.ts#buildCompostPile` `:862-933`, `COMPOST_FINISHED_SHARE` `:104` | source-verified |
| 3 turns required, 7-day cooldown, owner hours gated at tool | `manure-storage.ts#turnCompost` `:936-982`, `COMPOST_TURNS_REQUIRED` `:102`; `tools/registry/manure-storage.ts:328-343` | source-verified |
| Finished compost applies through `applySoilAmendment` | `manure-storage.ts#applyFinishedCompost` `:1006`; `soil-amendments.ts#applySoilAmendment` `:222-376` | source-verified |
| Field N/P/K and amendment record mutate; windrow consumed; cash posted once | `manure-storage.ts#applyFinishedCompost` `:1098-1152`; `soil-amendments.ts:319-368` | source-verified |
| Feedstock species from dominant herd; unsupported species rejected | `manure-storage.ts#dominantManureSpecies` `:514-525`, `#applyFinishedCompost` `:1000-1005`; `manure-application.ts#manureProfileIdForSpecies` `:448-452` | source-verified (CW-02) |

## Complete trace

- **Public tool/action + exact schema:** `manage_manure` with `action|verb ∈ {haul, sell, pile, turn, apply}`. Required: `haul/sell(facilityId, kg)`, `pile(facilityId, feedstockKg)`, `turn(windrowId)`, `apply(windrowId, fieldId)`; `distanceKm` optional for haul/sell (`tools/registry/manure-storage.ts:36-176`).
- **Registration and availability predicate:** as stage 1 — phase M/A/E, no extra prerequisites; facility and windrow must exist for the mutation to succeed.
- **Handler:** `case 'haul'/'sell'` derives price from the `manure` catalog product or `MANURE_PROVISIONAL_CENTS_PER_KG` (never a caller price), calls `haulManure` (`:261-301`); `case 'pile'` gates owner hours and calls `buildCompostPile` (`:302-327`); `case 'turn'` gates owner hours and calls `turnCompost` (`:328-343`); `case 'apply'` calls `applyFinishedCompost(state, windrowId, fieldId, clock, context.seed)` (`:344-365`).
- **Engine mutation:**
  - `haulManure`: rejects missing facility, non-integer `kg < 1`, `kg > facility.levelKg`, bad distance/price and the 24-hauls/year cap; computes `loads = ceil(kg / MANURE_KG_PER_LOAD)`, freight via `freightCostCents`, revenue only when `sell`; checks cash; draws mass from herd pool then facility (`hauled` ledger); posts `pay(...)`; mints an already-settled zero-value `kg` lot on sale so `sell_bulk_lot` cannot pay twice (`manure-storage.ts:747-859`; `tools/registry/manure.ts#sellBulkLot:66-89`).
  - `buildCompostPile`: validates facility, integer feedstock, `feedstockKg ≤ levelKg`, windrow cap; id = `COMPOST-<year>-<day>-<seq>` from cumulative `windrowFeedKg` and active suffix; draws mass (`windrowFeed` ledger); appends record with `finishedKg = floor(feedstock × 0.55)` and `lostKg = remainder` (`:862-933`).
  - `turnCompost`: rejects missing/cured windrow and a turn less than 7 ordinal days after `lastTurnYearIndex/lastTurnDay`; increments `turnCount`, stamps `lastTurn*`, accumulates `labourHours += 1.5`, returns `costCents: 0` (`:936-982`, CW-01).
  - `applyFinishedCompost`: requires cured windrow and a real field; derives `profileId` from feedstock species (reject `UNSUPPORTED`); calls `applySoilAmendment(...,'compost',...)` which charges cash once and writes a persistent amendment record; applies setback/winter efficacy cuts and `recordViolation`s; computes nutrients from `finishedKg` via `calculateManureNutrients`, scales by efficacy, and calls `applyNutrients` on the field soil; removes the windrow from the collection (`:985-1153`). Field amendment persistence and N/P/K are real state mutations, not a report.
- **Scheduler/Night caller:** no work order is used for windrow actions — they are synchronous tool mutations. Cure completes in `advanceManureStorageNight` (stage 2). There is no spreader/work-order capacity gate on the compost path; the amendment `applySoilAmendment` is the settlement point.
- **Persisted state and invariants:** windrow/facility/haul/massLedger seams (`manure-storage.ts:173-186`); `field.amendments` and `field.soil` updated; ledger entries from haul (`storage`/`other_income`/`cash`) and amendment (`fertilizer`/`cash`). `assertManureStorageMassConservation` keeps the ledger balanced; removing an applied windrow leaves `windrowFeedKg` in the ledger ≥ the sum of active windrows, which the invariant permits (`manure-invariants.ts:365-373`). `runTick` re-checks every tick.
- **Observation/alert:** `manage_manure status` projects windrows and `turnDue`; `observation.manureReadiness` projects windrows and massLedger (`observe.ts:3902-3927`); `manure:cured`/`manure:turn_due` alerts carry `manage_manure` (`manure-storage.ts:1246-1267`).
- **Ledger/NAV settlement:** `haulManure` posts freight cost and (on `sell`) revenue once and credits a settled lot; `sell_bulk_lot` retires it with `revenueCents: 0` (`tools/registry/manure.ts:66-89`). `applySoilAmendment` debits `fertilizer` and credits `cash` once, idempotent on the same clock stamp (`soil-amendments.ts:251-263,319-354`). Turn labour posts nothing until cure (CW-01).
- **Exact source symbol:** `manure-storage.ts#haulManure`, `#buildCompostPile`, `#turnCompost`, `#applyFinishedCompost`; `soil-amendments.ts#applySoilAmendment`; `manure-application.ts#manureProfileIdForSpecies`.
- **Findings:** CW-01 (Med), CW-02 (Med), CW-06 (Low, amendment charge), CW-05 (Low, NAV).
