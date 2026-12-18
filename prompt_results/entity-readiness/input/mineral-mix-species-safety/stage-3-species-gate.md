# Stage 3 — Species gate

Claim under test: cattle mineral on sheep is assessed against the published copper limit,
not silently accepted. The prompt's post-remediation note says the **default** species
gate refuses cattle mineral on sheep; this is re-verified against current source.

**Result: fully functional.** All evidence below is **source-verified**.

## Evidence matrix

| Gate | Status | Public tool / symbol | Handler / mutation | Night caller | Observation | Ledger effect | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|
| E — Exposed | pass | `manage_livestock action=feed|minerals`, `assess_copper_risk` | closed schemas | — | dry-run risk band | none | `livestock/livestock.ts#livestockToolEntries`, `w3-read-tools.ts#assessCopperRiskTool` | source-verified |
| R — Reachable | pass | `manage_livestock` with a herd + copper lot | `feedLivestock` / `mineralsFollowup` | — | — | none on refusal | `registry.ts#availableToolsForState`, `registry-livestock-followups.ts#mineralsFollowup`, lines 699-721 | source-verified |
| X — Executed | pass | `action=feed` with `mineral-mix` on sheep | default refusal `PRECONDITION_FAILED`/`FEED_HAZARD_REFUSED`; with `allowHazard:true`, poisoned dose | `applyNightlyCopperDose` | refusal names `hazard`, `enablingAction`, note | no expense on refusal | `registry-livestock.ts#feedLivestock`, lines 720-745, 746-773 | source-verified |
| F — Effective | pass | `assess_copper_risk` | `assessCopperPoisoning` → `copperSpeciesTolerance` → `FEED_COMPOSITION_CATALOG` | `applyNightlyCopperDose` | band `none/low/moderate/high/severe`, `doseMgPerHead`, `recommendedProductId` | none (dry run) | `livestock-nutrition.ts#assessCopperPoisoning`, lines 558-635; `#copperSpeciesTolerance`, lines 125-142 | source-verified |
| O — Observable | pass | `assess_copper_risk`, `manage_livestock action=minerals` data | rejection echo / outcome warning | — | `warning`, `productId`, `accepted` list | — | `registry-livestock-followups.ts#mineralsFollowup`, lines 711-720, 846-854 | source-verified |
| S — Settled | pass | — | species id normalized before comparison | — | — | — | `calibrated-livestock.ts#normalizeLivestockSpeciesId`, lines 167-170; aliases 127-149 | source-verified |
| P — Repeatable | n/a | — | — | — | — | — | — | — |

## Complete trace (section 4)

1. **Default refusal (feed path)** — `feedLivestock` calls `assessFeedHazard`
   (`livestock-ration.ts#feedHazardFromCatalog`, lines 351-366). For `mineral-mix` on a
   sheep, `profile.speciesScope` is `['beef_cow_calf','feedlot','dairy_cow']`, so
   `feedHazardFromCatalog` returns the `COPPER_TOXICITY` hazard. When `allowHazard !== true`
   the handler returns `PRECONDITION_FAILED` with `rejectionCode: 'FEED_HAZARD_REFUSED'`
   and `enablingAction: 'manage_feed_safety'`, before any inventory or cash moves
   (`registry-livestock.ts`, lines 726-745). This is the "default species gate refuses
   cattle mineral on sheep" behaviour and is **source-verified**, not merely historical.
   **source-verified**.
2. **Consensual dose (feed path)** — with `allowHazard:true`, `assessCopperPoisoning` runs
   (lines 746-754), a per-lot/year/day stamp key is computed and checked
   (`#copperDoseStampKey`, lines 755-761), and `applyCopperPoisoning` commits the dose
   (lines 762-773). The stamp is stored on the herd (lines 945-951). **source-verified**.
3. **Explicit minerals path** — `mineralsFollowup` accepts only a lot whose `productId` is
   `mineral-mix` or `sheep-mineral` and whose `unit` is `kg`; anything else returns
   `INSUFFICIENT_INVENTORY` with `accepted: ['mineral-mix','sheep-mineral']`
   (lines 699-721). A cattle bag on sheep is **not** refused here; it is assessed and
   poisoned (Stage 4), which satisfies "not silently accepted". **source-verified**.
4. **Dose authority** — `assessCopperPoisoning` uses only state-derived species/head and
   the lot's catalog-backed product id; copper content comes from
   `FEED_COMPOSITION_CATALOG['mineral-mix'].copperMgPerKg` (`livestock-ration.ts`, line
   335, 160 mg/kg). Severity is `doseMgPerHead / COPPER_TOXIC_MG_PER_HEAD` (50 mg/head,
   `livestock-nutrition.ts` line 85), clamped to `[0,1]`. **source-verified**.
5. **Read-side projection** — `assess_copper_risk` (`w3-read-tools.ts`, lines 542-598) calls
   the same pure assessment with state-derived `speciesId`/`head`; it returns the band,
   `doseMgPerHead`, `poisoned` and `recommendedProductId: 'sheep-mineral'` for a sheep +
   `mineral-mix` pair (line 693). **source-verified**.
6. **Species normalization** — `normalizeLivestockSpeciesId` maps `ewe`/`ram`/`lamb` to
   `sheep`, so an aliased species id still triggers the gate; `normalizeCalibratedSpeciesId`
   is the current calibrated-role authority. **source-verified**.
7. **Night health pass** — `applyNightlyCopperDose` (`livestock-nutrition.ts`, lines
   926-978) re-checks species, lot composition and species scope from persisted state and
   applies at most one dose per `(lotId, yearIndex, day)` stamp. **source-verified**.
8. **Observation / enabling tool** — refusals publish `enablingTool`/`enablingAction`;
   `livestockSaleEnablingTool` maps sale-gate codes to the clearing tool. **source-verified**.

## Resolved since prior audit (species gate)

The prior report (committed-artifact, historical) hedged that cattle mineral on sheep was
"refused **or** assessed". Current source resolves this into two explicit paths: the
default `action=feed` call is refused with `FEED_HAZARD_REFUSED`, while
`allowHazard:true` and `action=minerals` assess against the published copper limit. This
is **source-verified** and is not re-reported as an open finding.
