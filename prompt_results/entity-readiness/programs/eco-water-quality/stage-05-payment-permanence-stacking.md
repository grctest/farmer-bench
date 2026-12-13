# Stage 5 - Payment, permanence and stacking (`eco-water-quality`)

Whether payment happens once in the program's own unit with no caller price,
whether the clawback debits a reversal inside the term, and whether an
overlapping carbon or biodiversity claim on the same acre-year is prevented.
Evidence setup: seed 42, ruleset `standard`, opening scenario "standard
diversified farm", horizon 365 days; **no runtime probe**.

## Evidence matrix

| Trace item | Value | Exact source symbol | Evidence class |
|---|---|---|---|
| Payment formula | `round(credits * catalog price 900c)` | `ecosystem-markets.ts#ecosystemCreditPaymentCents` (`:762-770`) |
| Credits per acre-year | `acres x 1 x 12` (water-quality rate), net of uncertainty | `ecosystem-markets.ts:129-149`, `:478-483` |
| Unit | `lb-N-reduced`, copied from the catalog | `programs.json`; `ecosystem-markets.ts:178`, `:397` |
| Caller price | none | `advanced-systems.ts:2060-2071`, `:2131-2138` | source-verified |
| Manual settle | `settle_ecosystem_credits`, guards status and note | `advanced-systems.ts:2131-2208` | source-verified |
| Night auto-settle | at term end, from the recorded quote | `ecosystem-markets.ts:667-759`; caller `compliance.ts:319-321` | source-verified |
| Clawback rule | inside permanence: 2x paid and cancelled; else `reversalPct` | `ecosystem-markets.ts#ecosystemPermanenceClawback` (`:785-824`) | source-verified |
| Clawback ledger | debit `fines`, credit cash/`accounts_payable` | `registry/programs.ts:1740-1783` | source-verified |
| Pending clawback preview | per record and total | `advanced-systems.ts:305-312`; `ecosystem-markets.ts:844-855` | source-verified |
| Stacking helper (actual) | `ecosystemStackingConflict`: same field, `startedYearIndex === current year`, any program | `ecosystem-markets.ts:288-299`; used `registry/programs.ts:1585-1601`, `:537-550` | source-verified |
| `programStackingAllowed` in the ecosystem path | **no caller** - it is the FSA/CRP/EQIP stacking helper | `programs.ts:108-115`; callers only in `registry/programs.ts` FSA/EQIP branches and `leases.ts` |
| NAV bucket | verified unsettled credits at `payment - fee` | `ecosystem-markets.ts:582-599`; `scoring.ts:941-942`, `:1023` | source-verified |
| Verification deadline visibility | `endsYearIndex`/`endsDay` returned per record | `advanced-systems.ts:294-312` | source-verified |

## Trace

Credits are `acres x 12` for one verified year, priced at the catalog
900c per `lb-N-reduced`; the caller cannot set either the units or the price.
A 40-acre enrollment is 480 units = 432,000c per year, against a 10,000c fee.
The flat 12 lb/acre rate is not tied to any measured N reduction, so the
payment is fixed per acre once evidence exists (economic observation, not a
correctness defect).

Settlement is once per record-year (`lastVerificationYearIndex`) and once per
record (`note`/settled fields). The cross-record acre-year gate is
`ecosystemStackingConflict`, keyed on the **enrollment** year rather than the
verified acre-year; two active same-field records from one earlier year can
both verify and settle in a later year (EW-01, High).

The prompt attributes the carbon/biodiversity overlap guard to
`programStackingAllowed`, but that helper has no ecosystem caller. The actual
guard is `ecosystemStackingConflict`, and it is checked only by the season
enrollment tool and at verification - the catalog-term tool can create
overlapping records (EW-06).

Clawback: cancelling inside the permanence window debits twice the payment
through the real ledger; on the season path permanence is only 1 year because
of the term override (EW-02).

## Gate classification

- **Executed: pass** - real payment and clawback ledger paths.
- **Effective: partial** - unit and price are state-derived; the acre-year gate is keyed wrong.
- **Settled and durable: pass** - NAV bucket and settled guards survive ticks.
- **Observable: pass** - NAV, pending clawback and term end are reported.
