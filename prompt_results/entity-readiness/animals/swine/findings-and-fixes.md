# Findings and fixes — swine herd (renewed analysis, 2026-11-30 current-source trace)

Every claim below is **source-verified** by direct reads of current `src/`; no runtime provider, dispatcher probe or full test suite was run. Severity per prompt §6; each remaining finding has an exact file/symbol fix and positive/negative regression scenarios.

## Still open in current source

## SW-02 — LOW — `swine_finish` alias collapses distinct nursery/sow roles

**Finding.** `canonicalSpeciesId` maps `pig`/`hog`/`swine_finish`/`swine` to `swine`; there is one `SPECIES_GROWTH_CURVES.swine` track and facility variants are capacity entries, not separate acquisition species.

**Fix.** Document the alias behaviour explicitly, or add distinct `swine_nursery`/`swine_sow` tracks if distinct catalog rows are required.

**Positive regression.** `swine_finish` resolves to `swine` without a new catalog row. **Negative regression.** An alias purchase cannot double-count head against the 100-head cap.

## SW-04 — MEDIUM — No swine-specific manure-setback siting gate at purchase

**Finding.** Buy-side checks generic housing headroom and named-facility capacity; well/neighbour/crop setbacks live in environmental tools, not the purchase brief.

**Fix.** Add a pre-purchase siting brief for `swine` listing setback requirements and enabling tools.

**Positive regression.** A proposed site beside a well surfaces a `requires` tool. **Negative regression.** An unconfigured site still buys safely.

## SW-05 — LOW — Piglet wean weight figure drift

**Finding.** `WEAN_MIN_WEIGHT_SHARE = 0.35` times the 7 kg curve wean weight gives a 2.45 kg minimum gate in `weanEligibility`; 140 kg remains the 120-day market endpoint.

**Fix.** State that 7 kg is the curve wean weight and 2.45 kg is the minimum wean gate, or change the gate deliberately.

**Positive regression.** A 7 kg piglet passes. **Negative regression.** A 2 kg piglet is refused with a specific reason.

## SW-06 — MEDIUM — No dedicated bought-in quarantine tool with a deadline

**Finding.** Only `herd.disease.quarantined` and inventory-lot quarantine exist. There is no `quarantine_herd` action writing a bounded `quarantineUntilDay` consumed by `livestockSaleGate` for a newly bought herd independent of infection; `MOVEMENT_RECORD_CAP` is a cap alias, not a quarantine authority.

**Fix.** Add a `quarantine_herd` action setting a bounded deadline consumed by `livestockSaleGate`.

**Positive regression.** A quarantined herd cannot sell until the deadline. **Negative regression.** A clear action is specific and non-destructive.

## Resolved since the prior audit

- **SW-01 (formerly High, ASF/PRRS standstill and trace-back) — RESOLVED:** `livestock-reportable.ts` (`SWINE_REPORTABLE_PATHOGENS`, `orderStandstill`, `insideStandstillRadius`) plus `livestock-sale-gate.ts#livestockSaleGate` with persisted-radius `STANDSTILL_BLOCK`; `registry-livestock-followups.ts#reportDiseaseFollowup` exposes the public action.
- **SW-03 (115-day gestation drift) — RESOLVED:** Catalog `cycle=114 d` and `BREEDING_WINDOWS.sow.gestationDays = 114` agree.
- **Procedure-adjusted sale pricing — RESOLVED:** `livestock-sale-gate.ts#procedureAdjustedSaleCents` is live.
- **Aged-sow cull / four-part ration — RESOLVED:** `cullClassForHerd` derives an aged-sow cull from persisted age; `SPECIES_RATIONS.swine` with `evaluateRation` omission penalty is live.
- **Ventilation/price literals (SW-07) — RESOLVED:** Ventilation is a persisted microclimate seam; prices are market/catalog-derived.

## Verified as current (not findings)

100-head cap, silage substitute, FCR/growth curve, standstill, withdrawal gate and `advanceReproductionNight` as the live Night reproduction authority are live at source.
