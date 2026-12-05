# 7 Settlement & profit — Partially functional technical; economic Not verifiable

Fixed Night order (source-verified): `engine/finance-system.ts:createFinanceSystem:143`
runs only at night phase, sequence incl. leaseRentNight (:182) →
machineryLeaseNight (:192) → propertyTaxNight (:193) → interestAccrualNight
(:196) → settlementSweepsNight (:197) → covenantsNight last (:206, observes
complete Night). Subsystems: `finance/lending-night.ts` (71/119/162),
`finance/obligations-night.ts` (leaseRent 332, machineryLease 421 — removes
scheduled item after posting + LEASE_RETURN notice at expiry, propertyTax 512).

Idempotency/durability:
- leaseRentNight shortfall standing keyed per lease/day (`:362`);
- machinery lease items removed from scheduled after posting (`:461`);
- property tax notice id `NOTICE-PROPERTY-TAX-<year>-<day>` deterministic;
- cash synced via applyEffects/postLedgerEntry (`ledger.ts`) + finance.cashCents.

NAV reconciliation: `scoring.ts:collectRawSums` includes land
(`landMarketValueCents`), machinery, structures, automation
(`automationCapitalCents`), waterRights, debt = debtCents+termLoans,
leaseRent liability bucket, landEnterprise bucket. **No double count**:
`assembleNav:760-764` exposes landEnterpriseReceivable/leaseRentLiability as
named buckets but excludes them from `total` (already in structures/
obligations) — prompt-note fix verified. `landEnterpriseNavCents`
(land-enterprises.ts:685) counts active annual payments for display only.

Bankruptcy/covenant: `covenantsNight` finalizes after all settlements;
`isBankrupt` (scoring.ts:791). Exact terminal behaviour not runtime-probed.

Economic: no fixed-seed 365-day expansion run executed (operator override) ⇒
payback/profitability **Not verifiable**. Repeat cycle: lease renewal +
second acquisition paths exist in source (ALREADY_HELD guards prevent
duplicate parcel, nextFieldId monotonic) — source-level repeatable.
