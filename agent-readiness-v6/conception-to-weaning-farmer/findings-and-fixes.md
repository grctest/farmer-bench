# Findings and fixes — conception-to-weaning farmer (v6)

Severity-ranked, re-derived against current source only. No runtime probe was run; every finding is **source-verified, runtime not re-probed** (reference figures are **committed-artifact**). Prior v3/v4 IDs were used only as leads; four v4 items are visibly closed and not re-listed.

## Status summary

| ID | Severity | Stage | Status | One-line change |
|---|---|---|---|---|
| CW-01 | Critical | 6 | still-open | No wean tool/state/product/premium. |
| CW-02 | High | 2 | still-open | Natural service always settles. |
| CW-03 | High | 3/4 | still-open | Deterministic gestation; dystocia needs sire weight. |
| CW-06 | High | 7 | not verifiable | No calf-crop NAV/counterfactual; seed 1 negative. |
| CW-04 | Medium | 3 | still-open | No parturition item on bred purchase. |
| CW-05 | Medium | 5 | still-open | Caller-invented deficiency flags. |

## Severity-ranked table

| ID | Sev | Stage | Grounded finding | Current source path / symbol | Proposed fix | Positive regression (proposed) | Negative regression (proposed) | Plan |
|---|---|---|---|---|---|---|---|---|
| CW-01 | Critical | 6 | No `wean` tool, cohort seam, weaned-calf product or premium. | `src/farmbench/engine/livestock-growth.ts#weightAtAgeKg` (`:142`) | Add a `wean` action with a cohort seam, weight/age gate, weaned-calf product and a weaned-head premium consumed by `livestockSaleGate` and NAV. | A grown calf becomes a saleable weaned head with posted revenue. | A newborn cannot be weaned below the weight gate. | — |
| CW-02 | High | 2 | Natural service always settles; no seeded conception failure. | `src/farmbench/tools/livestock/registry-livestock-husbandry.ts#breedLivestock` (`:334`, `:386`) | Route natural service through seeded `conceptionProbability` like AI and publish the roll in the result. | A poor-condition dam fails natural conception under seed. | A prepared dam conceives with the published probability. | — |
| CW-03 | High | 3/4 | Gestation is deterministic; dystocia defaults to calm without sire weight. | `src/farmbench/engine/livestock-breeding.ts#advanceGestation` (`:57`), `src/farmbench/engine/livestock-husbandry.ts#dystociaAtCalving` (`:447`) | Add a seeded condition/heat/disease loss draw in `advanceHerdGestation`, and default `sireBirthWeightKg` from the genetics catalog when absent. | Dystocia risk applies even when sire weight was not supplied. | A managed pregnancy has lower loss odds than neglected. | — |
| CW-06 | High | 7 | No calf-crop counterfactual or NAV bucket; seed 1 negative. | `docs/reference/scripted-year-baseline.json`, `src/farmbench/engine/zone-observability.ts#livestockNavValueCents` (`:304`) | Add a weaned-head NAV bucket and a fixed-seed managed-vs-neglected counterfactual; keep floor calibration external. | Managed calf crop has higher NAV under fixed seed. | Missed colostrum raises neonatal mortality and lowers NAV. | — |
| CW-04 | Medium | 3 | Bred purchase creates no `parturition` scheduled item. | `src/farmbench/tools/livestock/registry-livestock-husbandry.ts` (`:502`) | Append the `parturition` item in `buyLivestock` when `daysBred` is present. | A bought bred cow shows a due-date item. | An open heifer creates no parturition item. | — |
| CW-05 | Medium | 5 | Deficiency flags come from caller labels. | `src/farmbench/tools/livestock/registry-livestock-followups.ts` | Derive deficiency flags from ration/mineral analysis and publish an alert. | A real copper deficiency is flagged from the ration. | A fabricated deficiency label is rejected. | — |

## Note on closed v4 findings

Visibly fixed in current source and not open here: assisted births bank a colostrum reserve; colostrum coverage drives neonatal mortality (`colostrumMortalityInputs` at `livestock-tick-helpers.ts:296`); `tMaxC` reaches both conception callers; colostrum writes a chain-audit row; `beef-calf` is a published process product; `COLOSTRUM_WINDOW_DAYS = 2` with an observable window alert at `observe-alerts.ts:1220`; the `head` → `headCount` alias exists at `registry-types.ts:238`; and `mortalityCheck` now wraps the live `dailyMortality` path.
