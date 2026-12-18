# Stage 4 - Revenue

Is annual revenue posted to cash/receivables, and is it flat?

## Design intent

- `lat.md/enterprise-economics.md#Diversified enterprises` - "`settle_biogas_revenue` publishes flat cash and coproduct inventory value separately instead of netting them".
- `lat.md/enterprise-economics.md#Energy lifecycle` - energy and biogas settlements use once keys (`biogas-settlement:`).
- `lat.md/finance.md#Ledger` - every money movement is a balanced double-entry posting.

## Live trace

Tool `settle_biogas_revenue` (`src/farmbench/tools/registry/diversification.ts:347-380`) -> `src/farmbench/engine/diversified-enterprises.ts#settleBiogasRevenue` (`:1259`):

- once key `biogasSettlementOnceKey` (`:515-521`) plus `lastSettledYearIndex` guard (`:1272-1278`), repeat = `ALREADY_SETTLED`;
- no digester = `PRECONDITION_FAILED` with `enablingTool: 'build_digester'` (`:1264-1271`);
- **no herd and no power re-check** (`:1279-1282`);
- revenue posting: debit `cash`, credit `other_income`, `digester.annualRevenueCents` (`:1283-1300`);
- digestate inventory: debit `inventory`, credit `other_income` (`:1301-1317`);
- digestate production cost basis: debit `fertilizer`, credit `cash` (`:1318-1334`);
- digestate handling: debit `fertilizer`, credit `cash` (`:1335-1346`);
- state stamp `lastSettledYearIndex` (`:1377-1383`).

The tool then overwrites the engine's `revenueCents` with `DIGESTER_ANNUAL_REVENUE_CENTS` and adds `flatCashCents`/`digestateCoproductCents` (`diversification.ts:361-376`).

## Probe (seed 1)

```
{"tool":"settle_biogas_revenue","ok":true,"code":"OK","cashCents":8982604,
 "data":{"flatRevenue":true,"annualRevenueCents":1000000,"feedstockHead":100,
 "digestateKg":1000,"digestateValueCents":2000,"digestateCostCents":1000,
 "digestateProductionCostCents":2000,"revenueCents":1000000,
 "flatCashCents":1000000,"digestateCoproductCents":2000,"coproductInventoryCents":2000}}
{"tool":"settle_biogas_revenue","ok":false,"code":"ALREADY_SETTLED",...}
```

Cash before settlement 7,985,604 -> after 8,982,604 = **+997,000**, not the reported 1,000,000. The engine's own `revenueCents` (1,000,000 - 1,000) is also not the cash delta. Three figures describe one event: 1,000,000 (tool), 999,000 (engine), 997,000 (cash).

Zero-herd settlement (livestock retired first) still returned `OK` with `feedstockHead: 0` and cash +999,997.

## Verdict

**Works as a real flat annual cash settlement, once per digester-year - but it is ungated after construction and mis-reported.**

## What works

- The value is genuinely posted to `cash`/`other_income` in the ledger; it is not a notice or an advisory number.
- The once-key discipline holds: a second call in the same year is refused.
- The digestate lot is minted into inventory rather than being a free nutrient oracle.

## What is broken or missing

1. No herd or power check at settlement (BR-01): the full annual amount is paid with zero head and during an outage.
2. `flatCashCents`/`revenueCents` ignore the two cash debits for digestate, so the published figure overstates cash by `digestateValueCents + digestateCostCents` (BR-05). `digestateCoproductCents` presents the gross inventory value as a gain although the farmer paid more cash for it than it is worth.
3. `settlementDueDay: 365` is not enforced - the probe settled on day 1 (BR-11).

## Fix

- Publish `cashDeltaCents` computed from the postings (or make the digestate value leg non-cash) and label `flatContractCents` separately from net cash.
- Re-check `DIGESTER_MIN_HEAD` and `powerAvailable` at settlement, or document the digester as an unconditional contract and remove the herd gate from the lens.
- Either gate settlement on day 365 or delete the due-day field.
