# Stage 4 - Revenue: is annual revenue posted to cash, and is it flat?

## Intended

Flat annual biogas payment settled once per year into cash.

## Source

`settleBiogasRevenue` (`diversified-enterprises.ts:1214-1335`):

- Requires an installed digester (`PRECONDITION_FAILED`, `enablingTool: 'build_digester'`).
- Once per year: `lastSettledYearIndex === clock.yearIndex` or ledger once key `biogas-settlement:<lifecycle>:<year>` returns `ALREADY_SETTLED`.
- Revenue posting `Biogas contract settlement`: `cash` debit 1,000,000 / `other_income` credit 1,000,000.
- Coproduct postings: `inventory` debit `digestateValue` / `other_income` credit; `fertilizer` debit `digestateValue` / `cash` credit (production cost); `fertilizer` debit `digestateCost` / `cash` credit (handling).
- Net cash for the settlement = `1,000,000 - 3 * digestateKg` (value 2c/kg + handling 1c/kg). At the 100-head minimum that is 997,000c; at 1,000 head it is 970,000c.
- Returned `revenueCents = annualRevenueCents - digestateCostCents` (`:1305`).

Tool layer: `settle_biogas_revenue` (`diversification.ts:350-380`) **overrides** `revenueCents` with `DIGESTER_ANNUAL_REVENUE_CENTS` and adds `flatCashCents: DIGESTER_ANNUAL_REVENUE_CENTS`.

## Assessment

The cash posting is real and flat for the contract leg, once-keyed. But the tool reports `flatCashCents = 1,000,000` while the ledger cash delta is `1,000,000 - 3*digestateKg` (F2, medium). Herd size therefore changes net cash even though the headline is flat. Fix: report the ledger-derived cash delta (`annualRevenue - digestateValue - digestateCost`) or rename the field to `contractRevenueCents` and publish the cost legs separately.

No day gate: an agent can settle on day 1 (F7, informational), as with energy settlement.

Runtime: not re-probed.
