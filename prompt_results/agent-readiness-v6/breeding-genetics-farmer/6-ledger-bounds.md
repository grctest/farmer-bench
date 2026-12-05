# Stage 6 — Ledger bounds

Gate verdict: **Partially functional** (source-verified). Cap, paging, and
offspring creation are live; eviction skips dead records but can delete
active founders, and birth-record identity collides across same-day litters
in one path.

## Evidence matrix

| Aspect | Mechanism | File:symbol | Evidence | Verdict |
|---|---|---|---|---|
| Cap | `GENETICS_LEDGER_CAP = 400`; append splices first dead/sold/culled else shifts oldest | engine/livestock-cohorts.ts:75,968-987 | source-verified | Partial |
| Paging | `get_genetics` cursor/limit slice, ledgerTotal, nextCursor | depth.ts:838-866 | source-verified | Pass (clamps, see stage 1) |
| Offspring (detail/individual) | `calveAnimals` newborns + genetics rows, ids `${herdId}-NB${day}-...` | livestock-cohorts.ts:1337-1375, via livestock-detail-tick.ts:416-453 | source-verified | Partial (EPDs 0, see below) |
| Offspring (herd mode) | `appendDeltaGenetics` generic `${herdId}-B${year}-${day}-${i}` rows, no epds/sire/dam | livestock-detail-tick.ts:152-186 | source-verified | Partial |
| Herd-mode value | `sireEpdHerdProjection` ±10% multiplier on value/days at Night | livestock-cohorts.ts:1237-1272; tick :1688-1694 | source-verified | Pass (bounded) |
| Invariants | genetics bounded array + record validity | invariants-advanced-systems.ts:852-886 | source-verified (grep) | Pass |

## Trace

- **Cap behaviour:** `appendGeneticsRecord` (cohorts.ts:968–987) pushes then
  evicts while >400: first dead/sold/culled record anywhere in the array,
  else `shift()` the oldest — which may be an **active founder sire** whose
  EPDs calves still reference by id (records are value copies; pedigree
  walks by id break silently → inbreeding computes 0 for missing ancestors,
  genetics.ts:449–451 `continue`). Large herds (>400 lifetime records)
  silently lose pedigree founders; no observation signals eviction
  (get_genetics has no evicted/archived count). Medium.
- **Duplicate-record prevention: none.** Append never dedupes by id.
  `breedLivestock` appends the catalog sire record on *every* successful
  breed with that sire (husbandry.ts:613–620) — repeated breedings inflate
  the ledger with identical sire rows (also skewing
  `geneticsBookValueAdjustment` averages? No — sire rows are status active,
  species-filtered, they *do* enter herdEpd mean: repeated superior-sire
  appends pull the average toward that sire — source-derived skew, Medium).
  Detail-tick `calveAnimals` ids `${herdId}-NB${day}-${damIndex+1}` —
  damIndex is position in the *filtered dams slice* for that tick; two
  calvings same herd same day (two phases? births resolve once at Night —
  but `advanceHerdDetail` runs per tick phase; birthGain>0 only on the
  night calving tick, so collision needs two birth events same day — e.g.
  ET-forced? breeding is herd-aggregate single status, so one birth event
  per night per herd in practice). Herd-mode delta ids include birthIndex
  and are unique per (year,day) within a herd ✓. Cross-check:
  appendGeneticsRecord also called from livestock-detail-tick :452 with
  calveAnimals records — same id space as NB rows ✓ (they are the rows).
- **EPD expression at birth (detail path defect):** `calveAnimals`
  (cohorts.ts:1275–1379) resolves parent EPDs via
  `resolveCalvingGenetics(records, sireId, dam.id, overrides)` (:1316–1324)
  — but the live caller in livestock-detail-tick.ts:416–428 passes
  **no `records` and no epd overrides** (only sireId from breedingInputs).
  So sireEpd=damEpd=numericEpd(undefined)=0 (genetics.ts:495–504), and
  newborn epds = {birth_weight: mid(0,0)+noise±0.2} (:1341–1350, 1372).
  Sire birth-weight EPD (`sireBirthEpdKgFromRecords`, :1184–1200) also
  gets records=undefined → 0 → base curve weight. **In individual/cohort
  detail mode, offspring genetics are pure noise; the selected sire's EPDs
  never arrive.** Herd mode instead applies `sireEpdHerdProjection`
  (bounded ±10% on value/days-to-market, tick :1688–1694) for catalog
  sires banked at breed time. Mode-dependent truth: Medium/High.
  (writeHerdCalvingGenetics passes records+donorEpds correctly — but is
  dead, stage 4.)
- **Dairy milk EPD:** `dairyPeakYieldKgForHerd` (genetics.ts:836–860) reads
  active dairy records' milk_lb — with offspring epds={birth_weight:noise}
  (above), milk EPD for home-bred cows is 0 → base yield; only purchased/
  catalog-banked records carry milk EPDs. Source-derived consequence.
- **IDs across years:** NB ids lack yearIndex (day only) — same herd,
  same day-of-year next year → identical newborn id appended twice
  (duplicate records, distinct rows). Animal ids may collide in
  individuals table merge (`animals = [...animals, ...capped]`, detail-tick
  :431) — dedupe by id not performed there. Low (365-day horizon single
  year mostly hides it; multi-year runs hit it).

## Gate summary

Exposed ✓ · Reachable ✓ · Executed ✓ (append + Night births) · Effective —
records created, EPD content mode-dependent/noise in detail · Observable —
paging ✓, eviction silent · Settled/durable — cap holds invariant ✓ ·
Repeatable ✓ within cap.
