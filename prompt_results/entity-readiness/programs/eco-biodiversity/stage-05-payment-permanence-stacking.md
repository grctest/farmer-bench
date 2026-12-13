# Stage 5 - Payment, permanence and stacking (`eco-biodiversity`)

Whether payment happens once in `habitat-acre-year` units with no caller
price, whether the clawback debits a reversal inside the five-year term, and
whether the same acre-year can also earn carbon, water-quality or a
pollinator-friendly certification. Evidence setup: seed 42, ruleset
`standard`, opening scenario "standard diversified farm", horizon 365 days;
**no runtime probe**.

## Evidence matrix

| Trace item | Value | Exact source symbol | Evidence class |
|---|---|---|---|
| Payment formula | `round(credits * 2,200c)` | `ecosystem-markets.ts#ecosystemCreditPaymentCents` (`:762-770`) | source-verified |
| Credits per acre-year | `acres x 1 x 1` (biodiversity rate), net of uncertainty | `ecosystem-markets.ts:129-149`, `:478-483` | source-verified |
| Unit | `habitat-acre-year` | `programs.json`; `ecosystem-markets.ts:178`, `:397` | source-verified |
| Caller price | none | `advanced-systems.ts:2060-2071`, `:2131-2138` | source-verified |
| Manual settle | `settle_ecosystem_credits` | `advanced-systems.ts:2131-2208` | source-verified |
| Night auto-settle | at term end from the recorded quote | `ecosystem-markets.ts:667-759`; caller `compliance.ts:319-321` | source-verified |
| Clawback rule | inside permanence: 2x paid and cancelled; else `reversalPct` | `ecosystem-markets.ts#ecosystemPermanenceClawback` (`:785-824`) | source-verified |
| Clawback ledger | debit `fines`, credit cash/`accounts_payable` | `registry/programs.ts:1740-1783` | source-verified |
| Stacking helper (actual) | `ecosystemStackingConflict`: same field, `startedYearIndex === current year`, any ecosystem program | `ecosystem-markets.ts:288-299`; used `registry/programs.ts:1585-1601`, `:537-550` | source-verified |
| `programStackingAllowed` in the ecosystem path | **no caller** - it gates FSA/CRP/EQIP ids only | `programs.ts:108-115`; callers `registry/programs.ts:570`, `:752`, `:792`, `:1276`, `:1479`; `leases.ts:2227` | source-verified |
| Certification collision | pollinator-friendly certification accepts an active habitat ecosystem record (or a habitat log entry) as its habitat evidence | `certifications.ts#certificationHabitatWorkRecorded` (`:342-376`), used `:448-455` | source-verified |
| Certification/credit exclusivity check | none | `certifications.ts:342-376`; `ecosystem-markets.ts:288-299` | source-verified |
| NAV bucket | verified unsettled credits at `payment - fee` | `ecosystem-markets.ts:582-599`; `scoring.ts:941-942`, `:1023` | source-verified |
| Verification deadline visibility | `endsYearIndex`/`endsDay` returned per record | `advanced-systems.ts:294-312` | source-verified |

## Trace

Credits are `acres x 1` for one verified year, priced at the catalog
2,200c per habitat-acre-year. A 40-acre enrollment is 40 units = 88,000c per
year against a 16,000c fee. The rate is flat per acre and does not depend on
habitat quality.

Settlement is once per record-year and once per record. The cross-record
acre-year gate is `ecosystemStackingConflict`, keyed on the enrollment year
rather than the verified acre-year; two active same-field records from one
earlier year can both verify and settle later (EB-01, High).

The prompt attributes the carbon/water-quality overlap guard to
`programStackingAllowed`, but that helper has no ecosystem caller. The actual
guard is `ecosystemStackingConflict`, checked only by the season tool and at
verification; the catalog-term tool can create overlapping records (EB-08).

Pollinator-friendly certification is a separate system and is not part of the
ecosystem stacking check. `certificationHabitatWorkRecorded` explicitly treats
an active habitat ecosystem record (or a habitat operations-log entry) as
satisfying the certification's habitat prerequisite, so one habitat acre can
back both a certification and a biodiversity credit payment with no exclusivity
rule or disclosure (EB-07). Whether that is intended double support or a
double-dip is not documented.

Clawback: cancelling inside permanence debits twice the payment through the
real ledger; on the season path permanence is only 1 year because of the term
override (EB-03).

## Gate classification

- **Executed: pass** - real payment and clawback ledger paths.
- **Effective: partial** - unit/price state-derived; acre-year key wrong.
- **Settled and durable: pass** - NAV bucket and guards survive ticks.
- **Observable: pass** - NAV, pending clawback and term end reported.
