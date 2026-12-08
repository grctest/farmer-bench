# Verification

## Method

Read-only static audit of `src/farmbench` and the non-test `lat.md` docs. No `bash`, no live model provider, no 365-day run was executed here.

## Per-finding evidence

| Finding | Verified by |
|---|---|
| F-1 | Read `COUNTERFACTUAL_SPECS` at `lifecycle-drivers-environmental.ts:789-795`; entry is `soilLens`. |
| F-2 | Read `causalComplaintSignals` (`community.ts:1010-1065`) and its nightly application (`:1428-1463`). |
| F-3 | Read `agronomy.ts:1460-1467` vs `observability.ts:2434-2441`. |
| F-4 | Read `observability.ts:2496-2499` vs `agronomy-field-weather.ts:352-360` and the fallback in `soil.ts:1434-1441`. |
| F-5 | Read `coverFractionForField` (`soil.ts:1369-1377`). |
| F-6 | Read the tool description and payload at `observability.ts:2479-2521`. |

## Not verified / limits

- The complaint-frequency claim in F-2 (nearly every field every week) follows from the annual-rate units and the 25 kg/ha threshold; it was not simulated.
- The magnitude of the read-vs-settle runoff difference in F-4 depends on infiltration on the day; the direction (read ≥ settle) follows from precip ≥ runoff.
- No numeric profit comparison was produced (no execution permitted; F-1 blocks attribution).

## Enhancement pass

Re-verified every finding against current source with read/grep only (no bash, no runtime probe; runtime not re-probed).

Queries used:

- `read lifecycle-drivers-environmental.ts:400-470, 760-820` - `soilLens` registers the `soil.organicMatterPct + N` transform at `:789-795`.
- `read community.ts:600-660, 1000-1080, 1410-1490` - threshold/magnitude at `:1026-1036`, cooldown at `:1428-1439`, standing delta at `:625-642`.
- `read agronomy.ts:1430-1500` - erosion rate at `:1452-1459`, tile-gated waterway sediment at `:1460-1467`, nightly debit at `:1468-1484`.
- `read observability.ts:2400-2540` - `get_drainage_risk` sediment at `:2434-2441`, `get_erosion_status` runoff at `:2496-2499`, description/payload at `:2487-2521`.
- `read soil.ts:1200-1280, 1340-1535` - `erosionLossKgHaPerYear` (`:1232-1246`), `slopePctForField` (`:1359-1367`), `coverFractionForField` (`:1369-1377`), `runoffForField` (`:1379-1412`), `phosphorusPotassiumRunoffKgHa` (`:1420-1456`), `applyErosionSoilDebit` (`:1472-1532`).
- `read agronomy-field-weather.ts:140-185, 290-410` - managed-field predicate (`:157-160`), cover (`:303-306`), runoff depth (`:353-366`).
- `read tile-drainage.ts:590-680` - `waterwaySedimentLossKgHa` and `waterwaySedimentLossForField`.
- `read tillage-policy.ts:1-168`; `read field-work.ts:1640-1690` - policies, settlement and `set_tillage_system`.

Evidence-class summary: all dispositions source-verified; none runtime-probed. Stage-5's `applyErosionSoilDebt` name is stale - the current symbol is `applyErosionSoilDebit` (`soil.ts:1472`).
