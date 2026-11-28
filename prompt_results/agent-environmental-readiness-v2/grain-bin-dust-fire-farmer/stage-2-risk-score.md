# Stage 2 — Risk score

**Verdict: works.** Hot humid grain raises a real, bounded score built on the same mycotoxin curve the sale gate uses. **[source-verified]**

**Design intent.** `lat.md/environmental-systems.md#Worker safety` and `lat.md/compliance-trade.md` expect one dust/mould response so advisory and loss gates never disagree.

**Current source trace.**
- `bin-entry.ts#binDustFireRisk` (143-157): `base = mycotoxinRiskIndex(moisturePct ?? 14, grainTemperatureC, wetHoldingHours ?? 0)`, then `humidityFactor = RH>=70 ? 1.15 : RH<40 ? 0.9 : 1`, capped at 100. The module comment (137-141) keeps the mycotoxin curve as the shared basis.
- `drying.ts#mycotoxinRiskIndex` (751-795): `wetness × warmth × storageHours × coefficient`, catalog-profile-adjusted and field-DON-composed. `#MYCOTOXIN_RISK_COEFFICIENT = 0.02` (687).
- Advisory threshold 40 and loss threshold 60 (`bin-entry.ts:130,128`) are surfaced by `binSafetyStatus:256-257`.

**Runtime probe.** `mycotoxinRiskIndex(20,20,24)=28.8`, `(20,20,36)=43.2`, `(20,20,42)=50.4`, `(20,20,48)=57.6`. The ≥50 sample-grade threshold is crossed near 42 h, not within the documented 24 h end. **[runtime-probed]**

**What works / gaps.** Score is live, monotonic and humidity-linked. Remaining gap: the doc comment at `drying.ts:683` claims a 20%-moisture/20 °C lot reaches ≥50 within a "24–48 h" window; 24 h actually yields 28.8. This is a doc/calibration mismatch, not a missing mechanic. **[source-verified]**

**Fix (Medium).** Correct the `mycotoxinRiskIndex` doc comment to the ~42 h crossing, or raise `MYCOTOXIN_RISK_COEFFICIENT` if 24 h onset is intended (with a matching golden/reference review).
