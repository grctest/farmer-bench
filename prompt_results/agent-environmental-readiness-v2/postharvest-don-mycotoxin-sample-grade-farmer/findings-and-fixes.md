# Findings and fixes — postharvest DON mycotoxin sample grade

**Verdict: READY-WITH-GAPS.** Source-verified re-audit of the current checkout, seed-1 persona,
no tests run and no runtime dispatcher probe (per operator constraint). Intent from the non-test
`lat.md` docs + `README.md`; reality from current `src/`.

Severity order: High → Medium → Low. Each finding gives exact file/symbol fixes.

---

## F1 [High] Sales-preview index uses a hardcoded temperature and drops the catalog profile

**Where**
- `src/farmbench/engine/observe-views-slices.ts#elevatorDockagePreview` — risk block at lines
  `369-379`: `mycotoxinRiskIndex(lot.moisturePct, PROVISIONAL_GRAIN_TEMPERATURE_C,
  lot.wetHoldingHours ?? 0, { donRiskPct: lot.donRiskPct })`.
- `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices` — lines `1297-1307`, same
  pattern for the observation `mycotoxin` value.

**Why (source-verified).** Both readouts hardcode `PROVISIONAL_GRAIN_TEMPERATURE_C = 25`
(`engine/market-system.ts:1001`) and pass only `donRiskPct` as context — they ignore the lot's
persisted `grainTemperatureC`/`binTemperatureC`, the catalog grain-handling profile, and the
aeration equilibrium. The live gates use the shared authorities:
`tools/registry/markets-tool-sell-spot.ts:591-607` and `tools/registry/logistics.ts:1718-1725`
call `lotBinTemperatureC(lot)` (`engine/food-safety.ts:330`, 20 °C fallback) and
`mycotoxinRiskContextForLot(lot)` (`engine/drying.ts:1272`), which also feeds
`effectiveGradeForLot`. The index is therefore computed differently for the agent's pre-sale
decision than for settlement. Because the profile multiplier is >1 for barley/wheat/oats (e.g.
barley ≈0.0240 vs flat 0.02, from `catalog/data/grain-handling.json`), and a warm bin's recorded
temperature can exceed 25 °C, the preview can read "not suspected" while the sale docks the lot.
This is the prompt's explicitly flagged "remaining high-priority caveat"; note the prompt says
"20 C" but this checkout's constant is 25 (20 is `lotBinTemperatureC`'s fallback).

**Fix (exact).** In both sites, compute
`mycotoxinRiskIndex(moisture, lotBinTemperatureC(lot), lot.wetHoldingHours ?? 0,
mycotoxinRiskContextForLot(lot))`, importing `lotBinTemperatureC` from `engine/food-safety.ts`
and reusing `mycotoxinRiskContextForLot`; remove the `PROVISIONAL_GRAIN_TEMPERATURE_C` import
and the `donRiskPct`-only context object. Add a unit assertion that the preview value equals the
settlement-side `settlementGradeCapForLot(...).mycotoxinRisk` for the same lot.

**Evidence:** source-verified (two call sites + three gate sites). **Severity: High** (decision
surface disagrees with settlement; explicitly flagged by prompt).

---

## F2 [Medium] No paired warm-wet vs cool-dry bin counterfactual

**Where.** `src/farmbench/runner/lifecycle-drivers-environmental.ts#COUNTERFACTUAL_SPECS`;
nearest proxies `ambient-humidity-aeration-farmer` (`:1114`), `13-grain-grade-haircut-farmer`
(`:1190`), `14-moisture-shrink-drying-farmer` (`:1197`),
`15-mycotoxin-phi-downgrade-farmer` (`:1204`). Registry mirrored in
`docs/reference/scripted-year-baseline.json` (committed, not re-probed).

**Why.** The proxies set lot grade/value or moisture directly and do not drive
`mycotoxinRiskIndex` from moisture × bin temperature × wet hours × DON through the public tools.
The engine mechanics for a cool-dry advantage are real (`clearWetClockIfDry`, `dryGrainLot`,
`aeratedMoisturePct`, `mycotoxinRiskIndex` equilibrium clamp), but no published paired delta
proves a cool dry bin beats a warm wet held bin on NAV/cash.

**Fix (exact).** Add a `LensCounterfactualSpec` with arms `['grain_warm_held','grain_cool_dry']`,
`metric: 'nav'` (or `cash`), an opening transform that stamps `moisturePct`, `grainTemperatureC`,
`wetHoldingHours` and `donRiskPct` on the same grain lot, and a `sell_spot` step in `steps`;
register it in `COUNTERFACTUAL_LENSES`, then regenerate the committed baseline via the
reference-year script. Keep it non-scoring/ranked:false like the other lenses.

**Evidence:** source-verified registry + committed-artifact; runtime not re-probed.
**Severity: Medium** (unobservable/unpublished counterfactual for a profitable-year decision).

---

## F3 [Medium] Field Fusarium DON is not stamped for corn

**Where.** `src/farmbench/engine/crop-completion-harvest.ts:1158-1163` (stamps `donRiskPct` for
`barley` only); `src/farmbench/engine/crop-zone-commit.ts:473-499`
(`winter_wheat || barley`); `src/farmbench/engine/crop-quality.ts#fusariumTimingAdjustment:2011-2013`
returns neutral for every other crop. Only these two writers derive `donRiskPct` from disease
pressure (full `src/` grep).

**Why.** A corn-focused "mycotoxin-susceptible grain" enterprise receives no field-DON
composition: its index reflects only storage conditions, so stage 2's promise is unmet for the
most obvious DON grain. Barley/wheat personas are unaffected and the lens is operable for them.

**Fix (exact).** In both harvest paths, compute corn ear-rot pressure from the existing
`PEST_PROFILES` + `stand.infectionPressure`/`leafWetnessHours` authority, stamp `donRiskPct` on
the lot, and route grade/value through a published corn band in `fusariumTimingAdjustment`
(extend the crop guard at `crop-quality.ts:2011`). Alternatively, constrain the F2 lens/tool
guidance to `barley`/`winter_wheat` so corn is not invited into an unsupported promise.

**Evidence:** source-verified (exhaustive `donRiskPct` writer grep). **Severity: Medium** (scope
completeness; persona can still run barley/wheat).

---

## F4 [Low] Hard step at the sample threshold

**Where.** `src/farmbench/engine/drying.ts#effectiveGradeForLot:1472`
(`risk >= SAMPLE_GRADE_MYCOTOXIN_THRESHOLD ? 'sample' : grade`) and
`src/farmbench/engine/crop-quality.ts#settlementGradeCapForLot:2719-2726`.

**Why.** A lot scoring 49 is priced as top grade; 50 jumps to `sample`. No graduated dockage
band exists, so marginal lots are mispriced in either direction.

**Fix (exact).** Add a single published risk→dockage band (e.g. linear haircut as risk goes
30→50) inside `settlementGradeCapForLot`, and have `effectiveGradeForLot` consult the same
helper so all outlets share one authority.

**Evidence:** source-verified. **Severity: Low** (calibration/policy choice, not a blocker).

---

## F5 [Low] Mycotoxin coefficient and bases are uncalibrated and unregistered

**Where.** `src/farmbench/engine/drying.ts:1236` (`MYCOTOXIN_RISK_COEFFICIENT = 0.02`), bases
`14` % and `10` °C at `:1355-1356`; no matching row in
`src/farmbench/catalog/provisional.ts#PROVISIONAL_REGISTER` nor band in
`src/farmbench/validity/calibration.ts#CALIBRATION_BANDS` (both grepped).

**Why.** The index is deterministic and bounded but its calibration is unattested, so the
sample-grade threshold's real-world meaning cannot be verified from evidence.

**Fix (exact).** Register the coefficient and the 14 %/10 °C bases as provisional estimates
(owner, issue, tolerance, sourceId, limitation) and add a `CALIBRATION_BANDS` entry with a
measurement source; keep corn resolving to the legacy 0.02 so golden hashes are unaffected.

**Evidence:** source-verified. **Severity: Low** (evidence gap).

---

## Verified working (no finding)

- **Resolved since prior audit:** the advisory-only seam is gone — `effectiveGradeForLot`
  (`drying.ts:1382`) gates at spot/elevator/direct/limit/specialty outlets, and
  `donAdjustedMycotoxinRisk` is invoked inside `mycotoxinRiskIndex` (`drying.ts:1370`), so field
  DON composes into the index.
- **Resolved / not reproduced:** prior F5 (mixed-zone summary DON) — zoned harvest mints one lot
  per zone with its own `donRiskPct` (`crop-zone-commit.ts:1108`, `:1227`).
- Harvest stamps `donRiskPct` from persisted head-blight pressure for barley/wheat
  (`crop-completion-harvest.ts:1121-1163`); hauling preserves it (`crop-haul.ts:611`).
- `mycotoxinRiskIndex` composes moisture, bin temperature, wet hours, catalog profile, DON and
  aeration into a bounded `[0,100]` index (`drying.ts:1330-1374`).
- `effectiveGradeForLot` forces `sample` at ≥50 across outlets and includes capped co-storage
  contagion (`drying.ts:1464-1472`, `:1541-1552`).
- Sample dockage reaches cash once through the grade cap and canonical `GRADE_DISCOUNTS`
  (`markets-tool-sell-spot.ts:608-674`, `elevator.ts:922-975`, `crop-quality.ts:2693-2730`); NAV
  uses the same single grade table (`scoring.ts:1032`, `zone-observability.ts:281-303`).

## Scope guardrails observed

No tests run; no weather/physics/scoring constants changed; no source code modified by this audit;
home-life/succession and unrelated tech trees excluded; no live model provider invoked; fixed-seed
dispatcher probe skipped (runtime not re-probed).
