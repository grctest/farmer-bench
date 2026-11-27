# Findings and fixes — swine herd

Evidence: source-verified; no runtime probe.

## SW-01 — ASF/PRRS standstill and 30-day trace-back lock are absent (High)

`HERD_PATHOGENS = ['respiratory','enteric','mastitis','lameness']` and `DAIRY_ADDED_PATHOGENS = ['high_path_ai']` (`src/farmbench/engine/livestock-disease.ts:14-39`). There is no ASF/PRRS pathogen, no 3-mile radius, and no 30-day trace-back lock. `arrivalStandstill` (`livestock-husbandry.ts`, consumed at `livestock-cohorts.ts:1552-1564`) is a generic movement standstill, not a reportable-disease lock. The entire "reportable disease" capability is advertised but dead.
- **Fix:** add `'asf'` and `'prrs'` to the pathogen pool with a seeded reportable roll; persist `tracebackLockUntilOrdinal` (30 d) and `standstillRadiusMiles=3`; have `saleGateForHerd` return `STANDSTILL_BLOCK`/`TRACEBACK_BLOCK` while active; expose a `report_disease` tool that cannot be self-certified clean.
- **Positive regression:** seeded ASF infection → quarantine + 30-day lock + sale refusal + observation deadline.
- **Negative regression:** non-reportable enteric infection → no trace-back lock; after 30 days, sale allowed.

## SW-02 — `swine_finish` alias collapses distinct nursery/sow species (Medium)

`canonicalSpeciesId` maps `swine_finish`, `pig`, `hog` → `swine` (`registry-livestock-sales.ts:1360-1367`); only one `SPECIES_GROWTH_CURVES.swine` track exists (`livestock-growth.ts:75-86`). Nursery/sow are roles, not species, and facility variants are manure facilities, not acquisition species.
- **Fix:** document alias behavior explicitly, or add distinct `swine_nursery`/`swine_sow` growth tracks and facility-bound purchase if the brief requires distinct entries.
- **Positive:** `swine_finish` resolves to `swine` and growth curve without creating a new species row.
- **Negative:** alias purchase cannot double-count head against the 100 cap.

## SW-03 — Catalog gestation is 114, not 115 (Low)

`animals.json:101` and `BREEDING_WINDOWS.sow.gestationDays` (`:40`) both say 114. No current drift; the prompt's 115 is stale.
- **Fix:** update the brief/doc to 114. Positive: calving at daysBred≥114. Negative: no calving at 113.

## SW-04 — No swine-specific manure-setback siting gate at purchase (Medium)

Buy-side checks generic housing headroom (`registry-livestock-sales.ts:1486-1504`); well/neighbour/crop setbacks live in environmental tools only.
- **Fix:** add a pre-purchase siting brief for `swine` listing setback requirements with enabling tools.
- **Positive/negative:** a proposed site beside a well surfaces a `requires` tool; an unconfigured site still buys safely.

## SW-05 — Piglet wean weight figure drift (Medium)

`WEAN_MIN_WEIGHT_SHARE=0.35` × 7 kg curve = 2.45 kg gate (`livestock-growth.ts:239`, `:263-266`), not a 7 kg gate; 140 kg remains the 120-day market endpoint.
- **Fix:** state that 7 kg is the curve's wean weight and 2.45 kg is the minimum wean gate, or change the gate deliberately.
- **Positive:** 7 kg piglet passes; **Negative:** 2 kg piglet refused.

## SW-06 — No dedicated bought-in quarantine tool (Medium)

Only `herd.disease.quarantined` is available (`livestock-disease.ts:146-148`); there is no explicit "quarantine bought stock" work path with a state effect independent of infection.
- **Fix:** add a `quarantine_herd` action setting a bounded `quarantineUntilDay` consumed by `saleGateForHerd`.
- **Positive/negative:** quarantined herd cannot sell until the deadline; clear action is specific.

## SW-07 / SW-08 — Ventilation chore and price literals (Low)

"Ventilation checks" is a persisted seam, not a `CARE_TASK_SPECS` id (`care.ts:54-135`); 75¢/lb pork and 5000¢/head piglet are market/catalog-derived, not literal acceptance constants.
- **Fix:** document live symbols; add a ventilation chore id if required. Positive/negative follow the care/price paths as source-verified.

## Corrected stale claims

- Catalog and engine both use **114**-day gestation; no 115-day drift exists today.
- `advanceReproduction` (`livestock-growth.ts:402`) is a dead helper; live Night authority is `advanceReproductionNight` (`advanced-reproduction.ts:214`, caller `labor-system.ts:690`).
