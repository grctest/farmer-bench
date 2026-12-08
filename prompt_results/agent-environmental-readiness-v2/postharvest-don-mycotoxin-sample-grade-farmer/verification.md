# Verification - postharvest DON mycotoxin sample grade

## Fixed setup

Seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. No dispatcher probe was authorized, so runtime is marked **not re-probed**.

## What was verified (source-verified)

- `mycotoxinRiskIndex` is a bounded 0-100 composition of moisture, temperature and hours with profile coefficient and DON max-fold - `drying.ts:918-962`, `crop-quality.ts:1873-1885`.
- `effectiveGradeForLot` forces `sample` at the threshold from persisted lot state - `drying.ts:856,970-1063`.
- Harvest persists `donRiskPct` from disease pressure and haul preserves it - `crop-completion-harvest.ts:881,974,1329`, `crop-haul.ts:596`.
- Settlement uses the DON-adjusted, profile-aware grade - `markets-tool-sell-spot.ts:583-650`, `drying.ts:1140-1160`.
- The elevator ticket posts `mycotoxin_dockage` once as whole cents - `elevator.ts:916-946`.
- Several readouts/outlets recompute at a hardcoded 20 C without the profile - `observe-views.ts:805-815`, `observe-views-slices.ts:316-321`, `market-channels.ts:135-143`, `logistics.ts:1673-1678`.

## What was NOT verified

- No 365-day run; no measured sample-vs-cool-dry counterfactual.
- No sale executed to observe the ticket.

## rg / grep queries used

- `mycotoxinRiskIndex|donAdjustedMycotoxinRisk|buildSettlementTicket|grainTemperatureC|WET_HOLDING` under `src/farmbench`
- `donRiskPct` under `src/farmbench`
- `function settlementGradeCapForLot|SAMPLE_GRADE_MYCOTOXIN_THRESHOLD` under `src/farmbench`
- `mycotoxinRisk|mycotoxinSuspect|spotGrade` in `markets-tool-sell-spot.ts`

## Evidence summary

| Class | Count |
|---|---|
| source-verified | 20+ citations across stages |
| committed-artifact | `lat.md/crops.md`, `lat.md/marketing-channels.md`, `lat.md/precision-agronomy.md` |
| runtime-probed | 0 (not re-probed) |
| historical | 0 |

## Conclusion

Stages 2, 3 and 4 are fully functional; Stages 1 and 5 are partially functional because the displayed/composed index is not always the settlement index (MYC-01, MYC-02), with a Low consistency issue (MYC-03). The suspected advisory-only seam is resolved: the grade gate runs at every outlet and field DON composes into the index.

## Enhancement pass

Re-verified the 3 findings against current `src/farmbench`; no runtime, provider, test suite or
lat CLI was run.

- **Re-verified:** MYC-01 (`observe-views.ts:809-814`, `observe-views-slices.ts:318-320`,
  `market-channels.ts:137-142` vs `drying.ts:1144-1159`), MYC-02 (`logistics.ts:1673-1678`,
  `1693`, `2074-2076`), MYC-03 (`20`/`25` fallbacks at the cited sites) - all source-verified.
- **New:** NEW-01 - `grainStorageRiskReadout` (`drying.ts:1366-1369`) omits the handling profile
  and `donRiskPct`, so the storage view's risk and `sampleGradeSuspected` can disagree with
  `effectiveGradeForLot`.
- **Corrected citation (not a finding):** stage-1's literal-20 row pointed at
  `observe-views-slices.ts:811`, a file with 331 lines; it is `observe-views.ts:811`.
- **Could not be re-verified:** the fixed-seed sample-vs-cool-dry counterfactual and the realized
  elevator ticket - runtime not re-probed (seed 42, current ruleset, "standard diversified farm",
  365 days).
- **Queries used:** `grep` for `mycotoxinRiskIndex|donAdjustedMycotoxinRisk|effectiveGradeForLot|ownMycotoxinRiskIndexForCoStorage|grainStorageRiskReadout`
  in `src/farmbench`, plus reads of `drying.ts`, `observe-views.ts`, `observe-views-slices.ts`,
  `market-channels.ts` and `logistics.ts`.
- **Summary:** confirmed 3, corrected 0, invalidated 0, new 1.
