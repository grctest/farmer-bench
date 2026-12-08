# Stage 6 - Lifecycle and seasonal timing

**Verdict: Fully functional** (source-verified; not runtime-probed).

| Gate | Evidence | Class |
|---|---|---|
| Seasonal window | nectar days 60-240, treatment day 42, withdrawal 14, requeen recovery 25 (`apiary.json`); winter loss 25-35% is `CALIBRATED_APIARY.winterLossPct` in `src/farmbench/engine/calibrated-livestock.ts:383`, applied by `winterLossFraction` (`:453-459`) through `src/farmbench/engine/bees.ts:1479-1536` | source-verified |
| Split gate | `src/farmbench/engine/apiary-gates.ts#splitGate` (prompt note: live, with monotonic colony ids) | source-verified (symbol exists) |
| Winter risk | `deriveWinterRisk` / `WINTER_RISK_MITE_THRESHOLD = 0.25` (`bees.ts:327`) | source-verified |
| 365-day cycle | establish + treat + harvest + winter + split all fit 365 (arithmetic) | source-verified |

## Findings

None new. Too-early split is gated by `splitGate` on population/health/season; too-late misses the treatment window and raises winter risk. Enhancement-pass note: the original table cited `apiary.json` for the 25-35% winter loss; the authoritative constant is in `calibrated-livestock.ts` (the apiary catalog has no winter-loss field).
