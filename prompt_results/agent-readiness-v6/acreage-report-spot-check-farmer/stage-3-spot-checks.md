# Stage 3 — Spot checks

**Verdict: partially functional.** Tolerance math, over/under codes, zero-planted behavior and withholding notices are correct; the evidence basis is coarse and the preview and Night share the helper.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `get_fsa_payment` returns `acreageSpotCheck` (A-03 partial) | source-verified |
| Reachable | pass | computed from filed report + planted evidence | source-verified |
| Executed | pass | `acreageSpotCheck` (`programs.ts:1722`) called by `postFsaArcPlc` (1557) and the readout | source-verified |
| Effective | pass | 5% tolerance; `FILED_EXCEEDS_PLANTED` for over, `PLANTED_ACRES_MISMATCH` for under, zero planted fails at 100% variance | source-verified |
| Observable | pass | one `NOTICE-FSA-SPOTCHECK-<crop>-<year>` withholding notice per crop-year | source-verified |
| Evidence basis | partial | `fsaPlantedAcresForCrop` (1139) uses standing > field history > base acres, summing whole field acres regardless of zone-level stands or partial harvest (AR-4) | source-verified |

## Trace

- Engine: `fsaPlantedAcresForCrop` (1139), `FSA_ACREAGE_SPOT_TOLERANCE_PCT` = 5 (897), `acreageSpotCheck` (1722).
- Night settlement: `postFsaArcPlc` (`programs.ts:1490`) on day 215; withholding notice; payment otherwise posted with a `fsa_paid:` key.
- Persisted state: `FSA_PAID_PREFIX` once per crop/year; notice ids.
- Observation: `fsaPaymentReadout` (`fsa.ts:69`) uses the same helper, so the preview equals the Night decision for the same state.
- Ledger/NAV: net FSA payment after sequestration (`fsaNetPaymentCents`).
- Symbols: `FsaPlantedEvidence`, `PLANTED_ACRES_MISMATCH`, `FILED_EXCEEDS_PLANTED`.

## Notes

- Harvested crops pass truthfully through field history for the same year.
- Leased acres are included because all fields are summed, which is correct for a tenant.
- AR-4: a zoned field with one planted zone still contributes the full field acres to `standing`, so an over-filed report can pass. A partially harvested field also keeps full history acres.

## Fix

`fsaPlantedAcresForCrop` should sum zone acres where zones carry stands/history, and harvested fractions where available.
