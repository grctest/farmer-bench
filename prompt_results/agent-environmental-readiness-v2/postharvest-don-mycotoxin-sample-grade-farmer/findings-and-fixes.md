# Findings and fixes — postharvest DON mycotoxin sample grade

Verdict **READY-WITH-GAPS**: the advisory-only suspicion is resolved (the grade gate runs at every outlet and field DON composes into the index); one preview readout and the evidence gap remain.

## F1 [High] One lot-quality readout still prices the index at 20 °C

- **Where:** `src/farmbench/engine/observe-views-slices.ts:364` (`mycotoxinRiskIndex(lot.moisturePct, 20, ...)`).
- **Why:** the sale and elevator paths use `lotBinTemperatureC(lot)` and `mycotoxinRiskContextForLot(lot)`, so the agent's preview can show a lower risk than the outlet settles. The prompt's caveat is now narrowed to this readout (the others were fixed).
- **Fix:** pass `lotBinTemperatureC(lot)` and the shared context, as `markets-tool-sell-spot.ts:593` and `logistics.ts:1720` already do.
- **Evidence:** source-verified.

## F2 [Medium] No paired warm-wet vs dry-bin lens

- **Where:** `src/farmbench/runner/lifecycle-drivers-environmental.ts#COUNTERFACTUAL_LENSES`.
- **Why:** the counterfactual advantage is unpublished.
- **Fix:** add `grain_warm_held`/`grain_dried` with a NAV metric and regenerate the reference artifact.
- **Evidence:** source-verified (registry) + committed-artifact (baseline).

## F3 [Medium] Hard step at the sample threshold

- **Where:** `src/farmbench/engine/drying.ts#effectiveGradeForLot` (`risk >= SAMPLE_GRADE_MYCOTOXIN_THRESHOLD`).
- **Why:** a lot at 49 is priced as top grade; there is no graduated dockage.
- **Fix:** add a graded band below the hard gate.
- **Evidence:** source-verified.

## F4 [Low] Mycotoxin coefficient and bases are uncalibrated

- **Where:** `MYCOTOXIN_RISK_COEFFICIENT` and the 14%/10 °C bases in `src/farmbench/engine/drying.ts`.
- **Fix:** register in `PROVISIONAL_REGISTER` with a calibration band.
- **Evidence:** source-verified.

## F5 [Low] Mixed-zone bins keep only a summary DON

- **Where:** `src/farmbench/engine/crop-zone-commit.ts:471` and harvest stamping.
- **Fix:** keep the worst zone's DON on a mixed lot.
- **Evidence:** source-verified.

## Verified working

- **source-verified** harvest stamps `donRiskPct` from disease pressure and hauling preserves it.
- **source-verified** `mycotoxinRiskIndex` composes moisture, temperature, hours, catalog profile, DON and aeration into a bounded index.
- **source-verified** `effectiveGradeForLot` forces `sample` at ≥50 across the outlets, and co-stored risk is included.
- **source-verified** the sample grade prices through the canonical discount table once per ticket and is consistent with NAV.
