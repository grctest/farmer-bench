# Cover-mix findings and fixes

Severity-ranked, per-entity (cover_mix).

---

## CM-HAY-H1 — Forage path mints a saleable hay lot from an unsellable crop

- **Severity:** Critical (core-loop contradiction / money mint from a crop declared unsellable-by-design)
- **Location:** `src/farmbench/engine/forage.ts:80-106` (`FORAGE_CROPS.cover_mix`), `forage.ts:1109-1141` (inventory row `productId:'hay'`), `forage.ts:1223` (`applyForageWorkOrderCompletion`), `src/farmbench/tools/registry/markets.ts:631` (`sell_forage`), `src/farmbench/catalog/data/products/feed.json:165` (`hay` 18¢/kg)
- **Claim vs current source:** The design says cover_mix is unsellable-by-design and its "sale" is an ecological service, never a cash crop lot. Current source lets a normally planted `cover_mix` stand be mowed/baled into a `hay` inventory lot and sold for cash through `sell_forage`, while `harvestToInventory` (`harvest.ts:811-816`) and `harvest_field` (`registry-work-order-harvest.ts:309-320`) do correctly refuse it. The forage baler builds its own inventory row and bypasses those guards.
- **Why it matters:** An agent can extract real cash from a crop whose only economics should be the service credit + carry, and can do both (bale + terminate) for a double benefit. It falsifies the entity's defining property.
- **Exact fix:** In `forage.ts` guard `isForageCropId`/`baleForage` against crops whose `grain-handling` handling class is `cover_crop` (or whose catalog `base_price` is null and `soil_service_credit_cents_ac` is non-null), returning a specific refusal; alternatively remove `cover_mix` from `FORAGE_CROPS` and reject `cropId:'cover_mix'` in `manage_forage`. Defense-in-depth: `sell_forage` should refuse a hay lot whose provenance `ForageLotRecord.cropId === 'cover_mix'`.
- **Positive regression:** A `cover_mix` stand mowed/baled returns `UNSELLABLE_CROP` (or is not in the forage crop list); no hay inventory row is created; the 5,000¢/ac service credit still posts on termination.
- **Negative regression:** A genuine alfalfa stand still mows/bales/sells as hay; a pasture stand still bales for feed.
- **Re-verified:** `FORAGE_CROPS.cover_mix` at `forage.ts:95-102`; the baler still mints a `productId: 'hay'` inventory row (`forage.ts:1047-1146`); `sell_forage` accepts any `hay` lot at the catalog price without provenance checks (`markets.ts:631-734`) (source-verified).

---

## CM-SEAM-H1 — `terminate_intercrop` banks flat N and never posts the service credit

- **Severity:** High
- **Location:** `src/farmbench/engine/intercropping.ts:72-78` (`INTERCROP_PROFILES.cover_mix.nitrogenCreditKgHa:43`), `intercropping.ts:432-478` (`terminateIntercrop`), `src/farmbench/tools/registry/intercropping.ts:89`; contrast `src/farmbench/engine/crop-operations.ts:1461-1507`
- **Claim vs current source:** The intended cover-mix economic loop is the 5,000¢/ac service credit plus biomass N. The dedicated `terminate_intercrop` path posts neither the service credit nor biomass-scaled N; it posts a flat 43 kg/ha. Only `terminate_cover` on a `cropStand` posts the service credit, and the interseed seam creates no `cropStand`.
- **Why it matters:** The agent using the advertised interseed/terminate seam (the documented way to grow this INTERSEED crop) never receives the headline economic benefit, and its N credit is not attributable to biomass.
- **Exact fix:** Route `terminateIntercrop`'s cover_mix outcome through the same `applyCoverTermination` credit logic (service credit once per field-year + biomass-scaled N), or have `terminate_intercrop` create/complete a `terminate_cover` work order. Replace the flat `nitrogenCreditKgHa` with `COVER_MIX_NITROGEN_CREDIT_LB_AC * (biomassKgHa / COVER_MIX_FULL_BIOMASS_KG_HA)`.
- **Positive regression:** Plant_intercrop cover_mix, grow, terminate_intercrop → exactly one 5,000¢/ac ledger posting and a biomass-proportional N increase.
- **Negative regression:** Terminating twice in a field-year posts the credit once; a thin stand banks less N.
- **Re-verified:** `terminateIntercrop` still banks the flat `nitrogenCreditKgHa` (`intercropping.ts:453-466`; `cover_mix` 43 at `:81`) and posts no service credit, while `applyCoverTermination` owns the 5,000¢/ac posting (`crop-operations.ts:1461-1509`) (source-verified).

---

## CM-BIOMASS-M1 — Interseed grants full biomass at planting

- **Severity:** Medium
- **Location:** `src/farmbench/engine/intercropping.ts:162-200` (`plantIntercrop`: `forageKgHa: (field.forageKgHa ?? 0) + profile.forageKgHa`)
- **Claim vs current source:** `INTERCROP_PROFILES.cover_mix.forageKgHa = COVER_MIX_FULL_BIOMASS_KG_HA` is added in full at planting, so grazing/termination credit does not depend on how long it grew. The stand path (`coverMixBiomassKgHa`) does scale with GDD, so the two paths disagree.
- **Why it matters:** Removes the timing skill from the interseed persona (too-early/too-late has no biomass consequence).
- **Exact fix:** Record the intercrop's planted GDD/age and compute standing biomass from `coverMixGddFraction` × fitness at graze/terminate time instead of adding the full profile at planting.
- **Positive regression:** Interseeding late or terminating early yields a smaller N credit.
- **Negative regression:** A full-season cover still reaches the full 6,178 kg/ha.
- **Re-verified:** `plantIntercrop` still adds `profile.forageKgHa` in full at planting (`intercropping.ts:190-200`) (source-verified).

---

## CM-CREDIT-M2 — Service-credit watermark is display-only (CM-03)

- **Severity:** Medium
- **Location:** `src/farmbench/engine/crop-operations.ts:1467`, `:1500` (`serviceCreditPostedYearIndex`), `src/farmbench/tools/registry/observability.ts:1117-1121`
- **Claim vs current source:** The code comment says the watermark blocks duplicate postings, but the posting guard reads `hasHistoryRecordForCropYear(field.fieldHistory,'cover_mix',year)`, not `serviceCreditPostedYearIndex`. The watermark field is written and only surfaced for display.
- **Why it matters:** If the field-history window is pruned or rewritten, the service credit can be posted twice in a year.
- **Exact fix:** Use `field.serviceCreditPostedYearIndex === completedClock.yearIndex` as an additional guard in the `applyCoverTermination` posting condition.
- **Positive regression:** With history pruned, a second termination in the same year still does not re-post.
- **Negative regression:** A new year still posts once.
- **Re-verified:** the posting guard is `hasHistoryRecordForCropYear` (`crop-operations.ts:1432`, used at `:1468`); `serviceCreditPostedYearIndex` is written at `:1500` and read only for display at `observability.ts:1117-1121` (source-verified).

---

## CM-GATE-L1 — Soil-temperature gate 4 °C vs 0 °C GDD base

- **Severity:** Low
- **Location:** `src/farmbench/engine/timing-curves.ts:142-149` (`cover_mix.minSoilTempC:4`), `:212` (`soilTemperatureGate`)
- **Claim vs current source:** The prompt describes an establishment gate at the 0 °C GDD base; the source uses 4 °C.
- **Why it matters:** Minor drift between documented and actual planting eligibility.
- **Exact fix:** Set `minSoilTempC` to 0 for cover_mix (or document 4 °C as the intended frost-safe gate in the prompt).
- **Positive regression:** A 2 °C seedbed is plantable.
- **Negative regression:** Other crops' gates unchanged.
- **Re-verified:** `cover_mix.minSoilTempC` is 4 at `timing-curves.ts:142-149` (source-verified).

---

## CM-01 (open caveat) — Grazing domain-gated behind livestock

- **Severity:** Medium
- **Location:** `src/farmbench/tools/registry/intercropping.ts:53` (`available: state.livestock.length > 0`)
- **Claim vs current source:** For a no-herd cover persona, `graze_cover_crop` is unavailable. This is the documented remaining caveat and is re-confirmed in current source.
- **Why it matters:** The "grazing as an alternative to termination" seam is unreachable without purchasing livestock.
- **Exact fix:** Either publish a herd-free grazing path (e.g. custom grazier contractor) or make the limitation explicit in the cover-mix guidance.
- **Positive regression:** A no-herd farm can still convert cover to a documented service.
- **Negative regression:** Herd-based grazing still returns manure N.
- **Re-verified:** `graze_cover_crop` is still `available: (state) => state.livestock.length > 0` (`tools/registry/intercropping.ts:53`) (source-verified).

## Enhancement pass summary

Re-verified against current source; no runtime probe was performed.

| ID | Disposition | Evidence |
|---|---|---|
| CM-HAY-H1 | Confirmed | `forage.ts:95-102`, `:1047-1146`; `markets.ts:631-734` |
| CM-SEAM-H1 | Confirmed | `intercropping.ts:81`, `:453-466`; `crop-operations.ts:1461-1509` |
| CM-BIOMASS-M1 | Confirmed | `intercropping.ts:190-200` |
| CM-CREDIT-M2 | Confirmed | `crop-operations.ts:1432`, `:1500`; `observability.ts:1117-1121` |
| CM-GATE-L1 | Confirmed | `timing-curves.ts:142-149` |
| CM-01 | Confirmed | `tools/registry/intercropping.ts:53` |

Counts: 6 confirmed, 0 corrected, 0 invalidated, 0 new. The overall verdict is unchanged (Partially functional / Not verifiable economically).

Fixes reviewed: all proposed fixes remain valid as written. CM-HAY-H1 and CM-SEAM-H1 both touch the shared cover-mix economic loop; apply the service-credit guard once (field-year watermark) so the forage and intercrop paths cannot each post it.
