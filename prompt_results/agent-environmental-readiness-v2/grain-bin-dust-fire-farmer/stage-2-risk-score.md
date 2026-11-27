# Stage 2 — Risk score

**Verdict: Works.** Hot humid grain raises a real, bounded score built on the same mycotoxin curve the sale gate uses.

**Design intent.** `lat.md/environmental-systems.md#Worker safety` and `lat.md/compliance-trade.md` expect one dust/mould response so advisory and loss gates never disagree.

**Source-verified trace (S).**
- `engine/bin-entry.ts#binDustFireRisk` (`:143-157`): `base = mycotoxinRiskIndex(lot.moisturePct ?? 14, grainTemperatureC, lot.wetHoldingHours ?? 0)`, then `humidityFactor = RH>=70 ? 1.15 : RH<40 ? 0.9 : 1`, capped at 100. The comment at `:137-141` explicitly keeps the mycotoxin curve as the shared basis.
- `drying.ts#mycotoxinRiskIndex` (`:751-795`): `wetness = max(0, moisture-14) × warmth = max(0, temp-10) × storageHours × 0.02`, optionally catalog-profile-adjusted (`mycotoxinCoefficientForProfile:723-743`) and field-DON-composed (`donAdjustedMycotoxinRisk`).
- `BIN_DUST_FIRE_ADVISORY_THRESHOLD = 40` (`bin-entry.ts:130`), `BIN_DUST_FIRE_LOSS_THRESHOLD = 60` (`:128`); `binSafetyStatus` surfaces both flags (`:256-257`).

**Runtime probe (R).** `mycotoxinRiskIndex(20,20,24)=28.8`; with RH 85 the dust score was `33.12`, below both 40 and 60. `mycotoxinRiskIndex(15,20,2)=0.4`. Scaling hours to 48 gives `57.6`, crossing the sale-grade 50 threshold.

**What works / gaps.** Score is live, monotonic in moisture/temperature/hours and humidity-linked. Gap: the module comment at `drying.ts:681-686` claims 20%/20 °C reaches ≥50 within a "24–48 h" window, but at 24 h the runtime value is 28.8; the threshold is only crossed near 42 h. That is a calibration/doc mismatch, not a missing mechanic.

**Fix.** Correct the `mycotoxinRiskIndex` doc comment to state the ~42 h crossing at 20%/20 °C, or raise `MYCOTOXIN_RISK_COEFFICIENT` (`:687`) if the intended onset is 24 h (engine/drying.ts, with a matching golden/reference review).
