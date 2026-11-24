# Stage 5 — Property tax and gains (v4)

**Fixed (TAX-6 partial).** Property tax now uses the calibrated assessment: `PROVISIONAL_LAND_PROPERTY_TAX_CENTS_PER_ACRE_YEAR === agAssessmentCentsPerAcre()` (asserted in `tests/unit/engine/v3-crossfile-impl2.test.ts:166-170`). Accrual and two installments post real ledger entries and appear on the payable wall.

**Still open (TAX-9 residual).** `sell_land` uses engine price and recorded parcel basis and ignores caller figures (`tools/registry/leases.ts:320,427-500`), but the gain posts to `other_income`; there is no capital-gains account, rate, or filing link (`engine/ledger.ts:55-108`). Other pure helpers (`cashBasisTaxableIncome`, `prepaidTaxCents`, `deferIncome`) remain unwired (`engine/tax.ts:207-230,515-522`). Source-verified, runtime not re-probed.
