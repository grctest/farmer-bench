# Verification record — `crp`

## Constraints honored

- Design docs read directly (non-test `lat.md/*.md`, `README.md`, `CHANGELOG.md`); no prior audit folder used for status; only batch-047 folders written.
- Not run: `bun test`, full check chain, dispatcher/provider probe, live model. Runtime behavior **not re-probed**.
- Not modified: `src/`, `tests/`, catalogs, config, `lat.md/`, golden artifacts, other audit folders.

## Symbol existence check (source-verified)

| Cited symbol / name | Status | Location |
|---|---|---|
| `enroll_crp`, `unenroll_crp` | present | `tools/registry/leases.ts:1614/1733` |
| `CRP_PAYMENT_CENTS_PER_ACRE = 15000` (stale advertised rate) | present (CR-01) | `leases.ts:69, 1718` |
| `crpRentalNight` Night caller | present | `engine/finance-system.ts:137`; `finance/transfers-night.ts:282` |
| `crpPaymentDay()`, legacy `CRP_PAYMENT_DAY = 200` | present | `transfers-night.ts:276`; `calibrated-finance.ts:372` |
| `CALIBRATED_PROGRAMS.crp` band 24,500–29,000¢, 10–15 years, cap 5,000,000¢, month 10 | present | `calibrated-finance.ts:335–343` |
| `crpAnnualPaymentCents` | present | `calibrated-finance.ts:389–395` |
| `crp_paid:<year>` once-only marker | present | `transfers-night.ts:294–295, 406–412` |
| `CRP_BREACH` fine/unenroll | present | `transfers-night.ts:317–365` |
| `crpEnrollmentEffects` production caller | present (stale premise) | `leases.ts:1719` |
| `allocateExtendedPrograms` production caller | absent (advisory) | public barrels only |
| `postFsaArcPlc` CRP election filter | absent by design (correct boundary) | `engine/programs.ts:1223` |
| CRP signup-window gate in `enroll_crp` | **absent** (CR-02) | `leases.ts:1620–1727` |

## Evidence classes

- **source-verified**: every symbol row above and the two payment-rate paths.
- **committed-artifact**: design docs/CHANGELOG as dated intent.
- **runtime-probed**: none.
- **historical**: prior audit narratives not used for status; stage-doc corrections recorded in `findings-and-fixes.md`.

## Arithmetic sanity (source-derived, not runtime)

- 35-acre CRP parcel: advertised `35 × 15,000 = 525,000¢`; Night band midpoint `35 × 26,750 = 936,250¢` (under the 5,000,000¢ cap) — the CR-01 mismatch.
- Payment day: `round((10−1)/12 × 365)+1 ≈ 274`, with legacy day 200 also accepted; once-only marker prevents a second sweep paying twice.
- No fixed-seed 365-day run, breach probe or second-season replay was executed; economic outcome is **not verifiable**.
