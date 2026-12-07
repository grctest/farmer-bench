# Gate 2 — Immediate and stateful

Verdict: **Pass** for chore/egg/floor-egg state; **Not verifiable** for disease.

| Trace field | Value |
|---|---|
| Public tool/action | `perform_species_chore`; Night tick. |
| Handler | `species-husbandry.ts#performSpeciesChore` (:275). |
| Engine mutation | `patch.brooderTempC` (:334), `patch.litterConditionPct` (:339-342), `tickPatch`; `collect_eggs` deducts units and appends `EGG-CHORE-<herd>-<year>-<day>` lot (:403-443). |
| Persisted state | `HerdState.speciesDetail`, `productUnits`, `productUnitsByProductId.eggs`, `inventory[]`; Night `floorEggNightPatch` (:852) writes `floorEggAgeDays/broken/contamination/broodyHead` and clamps `productUnits` to collectable (:897-908). |
| Observation | `FLOOR_EGG_DEGRADED` notice (:917). |
| Exact symbols | `performSpeciesChore` (:275), `floorEggNightPatch` (:852). |
| Evidence class | **source-verified**. |

Disease/health mutation via `livestock-disease.ts#advanceHerdDisease` is documented in
`lat.md` but not re-read here; mark **not verified**.
