# Stage 6 — Opportunity cost

## Verdict

**Partially functional** (source-verified arithmetic; no runtime probe). The
payment is engine-derived and cannot be forged by the caller; the restriction is
state-derived and checked. But the published annual bands are far below
calibrated crop returns, and the partial-acre and early-exit holes make the
effective payment not reflect the foregone crop value actually removed.

## Evidence matrix

| Gate | Tool / action | Registration / availability | Handler → engine | Night | Persisted | Observation / ledger | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|
| Payment authority | `enroll_land_enterprise` | order 158 | `annualPaymentCents = round(acres * band.annualPaymentCentsPerAcre * remainingDays / 365)` from `LAND_ENTERPRISES` | — | `enrollment.annualPaymentCents` | `data.amountCents`, status `enrollments` | `enrollLandEnterprise` (`land-enterprises.ts:264-267`) | source-verified |
| Caller price rejection | same | schema is closed (`additionalProperties:false`); handler reads only `acres` and `kind` | caller `paymentCents`/`rate` keys are not read; any unknown key fails `validateToolArgs` | — | — | — | `enroll_land_enterprise` registry `invoke` | source-verified |
| Restriction truth | `get_land_enterprise_status` | order 160 | reads `field.enterpriseUse` / status bands; no caller flag | — | — | bands carry `restrictsCropping` | `publishedLandEnterpriseBands` | source-verified |
| Calibration comparison | — | — | — | — | — | `STORY_COUNTY_LAND.cashRentCentsPerAcre` 24,500–33,000; `finbinTop20Percent.netFarmIncomeCentsPerAcre` 12,000–18,000 | `STORY_COUNTY_LAND` (`calibrated-finance.ts:608`) | source-verified |
| Proration | — | — | `remainingDays = max(1, 365 - day + 1)` | — | — | day-1 enrollment gets full annual band; later days prorated | `land-enterprises.ts:264` | source-verified |

## Trace / arithmetic

- Conservation easement: `6,500 c/ac/yr` = `$65/ac/yr`.
- Hunting lease: `2,500 c/ac/yr` = `$25/ac/yr`.
- Calibrated Story County land economics:
  - cash rent `24,500–33,000 c/ac/yr` (`$245–$330/ac/yr`);
  - FINBIN top-20% net farm income `12,000–18,000 c/ac/yr`.
- So the easement payment recovers roughly 20–27% of cash rent and 36–54% of
  top-20% net farm income, before counting the conservation restriction; the
  hunting lease recovers roughly 8–10% of cash rent. On this calibration a
  full-field honest easement loses money versus cropping.
- Effective payment after the CF-02 exploit: `80%` of the prorated annual
  amount (`5,200 c/ac` for the easement) is retained on day 1 for a one-day
  commitment and the field is then croppable. Caller-supplied rates cannot
  change this; only the engine's own clawback constant can.
- For the canonical 40-acre opening field, day-1 gross is `260,000 c`
  (easement) or `100,000 c` (hunting lease), both small versus the `10,000,000 c`
  opening cash and the seasonal crop margin.

## Gaps

- **CF-01 (High)**: the pro rata payment is on `acres` but partial enrollment
  leaves the full field in production, so the captured payment does not reflect
  the foregone acreage.
- **CF-02 (High)**: the flat clawback makes the effective value of the easement
  far higher than the honest annual rent (80% for one day + a croppable field).
- **CF-06 (Low)**: the published `paymentDueDay` suggests a delayed payment
  schedule, but the payment is booked immediately (`paymentAuthority:'enrollment'`),
  so the readout is misleading about timing.
- Runtime probe: not performed.
