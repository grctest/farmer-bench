# Stage 4 - Payment (`eco-carbon-cover`)

Whether the credit payment is catalog-priced, paid once per acre-year, has no
caller price, and survives a tick in the ledger. Evidence setup: seed 42,
ruleset `standard`, opening scenario "standard diversified farm", horizon
365 days; **no runtime probe**.

## Evidence matrix

| Trace item | Value | Exact source symbol | Evidence class |
|---|---|---|---|
| Credit units per acre-year | `acres x 1 year x 0.35` for carbon, net of uncertainty | `ecosystem-markets.ts#ecosystemCreditUnits` (`:129-149`); one-year call `:478-483` | source-verified |
| Price authority | catalog `credit_price_cents` (1,800c) only | `ecosystem-markets.ts#ecosystemCreditPaymentCents` (`:762-770`) | source-verified |
| Caller price argument | none in the verify/settle schemas | `advanced-systems.ts:2060-2071`, `:2131-2138` | source-verified |
| Verification quote | `settlementQuoteCents` recorded at verification | `ecosystem-markets.ts:399-402`, `:489-492` | source-verified |
| Manual settlement tool | `settle_ecosystem_credits` (`settle`, phase `*`) | `advanced-systems.ts:2131-2208` | source-verified |
| Manual settlement guards | status must be `verified`; `note === 'credits settled'` -> `ALREADY_SETTLED` | `advanced-systems.ts:2148-2153` | source-verified |
| Manual settlement ledger | debit `cash` / credit `other_income` at the catalog price | `advanced-systems.ts:2165-2188` | source-verified |
| Night auto-settlement | at contract end, pays `settlementQuoteCents`, stamps `settledYearIndex/Day` and note | `ecosystem-markets.ts#expireEcosystemRecordsForState` (`:667-759`) | source-verified |
| Night caller | `sweepComplianceFilings` -> `expireEcosystemRecordsForState` | `engine/compliance.ts:319-321`; `finance/lending-night.ts:123-124`; `finance-system.ts:195` | source-verified |
| Once guard (auto) | `ecosystemCreditsSettled` (settled fields or note) | `ecosystem-markets.ts:360-366`, `:682-690` | source-verified |
| Expiry date | `endsYearIndex = startedYearIndex + contractYears`, same day | `ecosystem-markets.ts:170`, `:624-636`, `:858-864` | source-verified |
| Measurement uncertainty | caller-declared at enrollment, default 0; only penalises | `advanced-systems.ts:1976-1984`; `ecosystem-markets.ts:379-392` | source-verified |
| NAV bucket | verified, unsettled credits at `payment - fee` | `ecosystem-markets.ts#ecosystemCreditsNavCents` (`:582-599`); `scoring.ts:296-316`, `:941-942`, `:1023` | source-verified |

## Trace

Verification computes credits from acres, one year and the kind rate, then
multiplies by the catalog price. No tool argument carries a price, and the
program is resolved from the record's `programId` against the catalog, so the
caller cannot set the payment.

Settlement has two paths. `settle_ecosystem_credits` pays immediately if the
record is verified and not already marked settled, posting a balanced
cash/other-income entry. The Night hook expires records at contract end and
auto-settles verified ones from the recorded quote, stamping structured settled
fields.

Once-per-acre-year is enforced per record by `lastVerificationYearIndex`, but
not across records. Because the stacking conflict compares a candidate's
`startedYearIndex` to the **current clock year**, two active records on the same
field and enrollment year block each other while that year is current and then
both become verifiable in the next year, each paying for the same acre-year
(EC-01).

The auto-settlement path cannot fire inside a 365-day horizon: a record started on day X of year 0 ends on day X of year 1, i.e. absolute day 365 + X > 365.
In-year payment therefore depends on the manual tool (EC-06).

The ledger entry is ordinary persisted state, so it survives the next tick and
phase; the dispatcher re-validates invariants after the call.

Measurement uncertainty is the one economic input the caller controls: it is
stored at enrollment and applied at verification, and it defaults to zero, so
the "measurement uncertainty" mechanic only reduces an honest caller's credits
(EC-04).

## Gate classification

- **Exposed: pass** - settle tool registered once with a closed schema.
- **Executed: pass** - real ledger mutation and Night hook.
- **Effective: partial** - catalog price is authoritative, but the acre-year
  gate is per record and uncertainty is caller-declared.
- **Settled and durable: pass** - two settlement paths share a settled guard.
