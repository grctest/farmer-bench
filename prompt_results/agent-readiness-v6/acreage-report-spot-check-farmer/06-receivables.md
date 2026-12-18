# Stage 6 — Receivables (FSA cash at payment vs extended-program receivables, haircut, NAV)

**Stage verdict: Partially functional.** FSA cash-at-payment settlement and extended-program receivables are cleanly separated and both post once. The published 10% FSA receivable haircut is quote-only: no pending FSA balance receives it, and NAV reads receivables at par (ACR-05).

Evidence basis: source-only; seed `1`, standard ruleset, canonical opening, 365-day horizon recorded for reference. No runtime probe.

## Evidence matrix

| Gate | Status | Evidence | Evidence class |
|---|---|---|---|
| Exposed | ✔ | `get_fsa_payment` publishes `receivableValuation` for the target year/day (`finance.ts:1844-1853, 1894-1897`) and `get_upcoming_obligations` excludes receivables from its payable wall (`finance.ts:1135-1136, 1176-1179`). | source-verified |
| Reachable | ✔ | Both reads are phase `'*'` with no state gate. | source-verified |
| Executed | ✔ | `fsaReceivableValuation` (`programs.ts:456-487`) computes `grossCents`, `haircutCents`, `navCents`, `dueYearIndex`, `dueDay`. Settlement runs in `postFsaArcPlc` (`programs.ts:1693-1722`); extended cost-share receipts run in `grantReceiptsNight` (`transfers-night.ts:260-319`). | source-verified |
| Effective | ✖ (haircut) | `get_fsa_payment` applies the 10% haircut to its quote before payment day (`programs.ts:477-486`). At settlement, `fsaReceivableValuation(payment, year, 215, year)` returns `due: true`, `haircutCents: 0`, `navCents: 0` — the helper is used only to word the payment notice (`programs.ts:1697-1706, 1738`). No `receivables` ledger entry is posted for FSA; `postLedgerEntry` debits `cash` and credits `gov_payments` for the net amount (`:1703-1722`). | source-verified |
| Observable / recoverable | ✔ | `receivableValuation`, `sequestrationCents`, `paymentCents`, `payable: false` are disclosed (`finance.ts:1881-1906`); `GRANT_PAYMENT` notice for cost-share (`transfers-night.ts:306-316`); `FSA_PAYMENT` notice for ARC/PLC (`programs.ts:1730-1740`). | source-verified |
| Settled / durable | ✔ | FSA: once per crop/year via `fsa_paid:` marker plus ledger once key `fsa-arc-plc-payment:<year>:<crop>` (`programs.ts:1534-1553, 1719-1722`); cash recomputed from the ledger (`:1726-1729`). Grant: once key `settlement:grant:<id>:<year>` (`transfers-night.ts:279-298`). | source-verified |
| Repeatable / economical | ✔ / not verifiable | Both once keys survive replay; haircut/rollover economics not probed. | source-verified / not re-probed |

## Complete trace

- **Public tools / exact schema:** `get_fsa_payment` (finance, `'*'`, generated schema; `program_id`/`crop_id`/`year_index` normalized at invoke), `get_upcoming_obligations` (finance, `'*'`, hand-written `horizonDays` 1..365). `get_programs` embeds the readout (`observe.ts:1332-1345`).
- **Registration / availability / handler:** as stage 1; no ledger write in any read.
- **Scheduler / Night caller:**
  - FSA: `postFsaArcPlc` (`programs.ts:1515`) from `settlementSweepsNight` (`lending-night.ts:129`) from `createFinanceSystem` (`finance-system.ts:183`), only on day 215.
  - Cost-share: `grantReceiptsNight` (`finance-system.ts:174`) settles `kind: 'grant_payment'` scheduled items due that year/day (`transfers-night.ts:268-275`) via a balanced `cash` debit / `receivables` credit (`:281-298`).
  - CRP rental is a separate parcel-scoped Night path (`crpRentalNight`, `finance-system.ts:177`); out of scope except as a distinct receivable-like transfer.
- **Persisted state / invariants:** `programsState.applications` (`fsa_paid:`), `programsState.funds` (ARC benchmark), `state.ledger` once keys, `state.finance.cashCents`, `state.scheduled` (grant items). `assertStateInvariants` (`invariants.ts:127`) enforces ledger cash equals `finance.cashCents` and balanced postings (`invariants.ts:15`).
- **Observation / alert:** `FSA_PAYMENT`, `FSA_ALREADY_PAID`, `FSA_SPOT_CHECK_CODE`, `FSA_DOCUMENTS_INCOMPLETE` notices (`programs.ts:1536-1551, 1596-1612, 1616-1629, 1730-1740`); `GRANT_PAYMENT` notice (`transfers-night.ts:309-315`). Notice-to-tool map sends `FSA_PAYMENT` to the read-only `get_fsa_payment` (`observe-alerts.ts:4449`).
- **Ledger / NAV settlement:** `postLedgerEntry` debits `cash`, credits `gov_payments` for `fsaNetPaymentCents(gross)` (`programs.ts:1694-1722`); `fsaNetPaymentCents` subtracts 5.7% sequestration (`calibrated-finance.ts:308-317`). `scoreFarmRun`/`computeDetailedNav` reads `receivables` from the ledger at par (`scoring.ts:811, 849, 901, 1050-1095`); there is no FSA-specific NAV bucket.
- **Exact source symbols:** `src/farmbench/engine/programs.ts#fsaReceivableValuation`, `#postFsaArcPlc`, `#FSA_RECEIVABLE_HAIRCUT_PCT` (`:329`); `src/farmbench/engine/calibrated-finance.ts#fsaNetPaymentCents`, `#FSA_CALIBRATED_RULES`; `src/farmbench/engine/finance/transfers-night.ts#grantReceiptsNight`; `src/farmbench/engine/finance/lending-night.ts#settlementSweepsNight`; `src/farmbench/engine/scoring.ts#computeDetailedNav`.

## Due-year/day rollover and haircut timing (source-verified)

- `fsaReceivableValuation` treats a payment as due when `currentYearIndex > paymentYearIndex` or `currentDay >= FSA_PAYMENT_DAY (215)`; otherwise it quotes `navCents = gross - round(gross × 10%)` (`programs.ts:474-486`).
- In a 365-day attempt, a payment quoted before day 215 is always for the current year and settles at day 215 in the same year; the quoted haircut therefore never becomes a posted haircut. No cross-year FSA receivable key is written (`postFsaArcPlc` has no `scheduled` push).
- Extended-program receivables do post and settle (`grantReceiptsNight`), but they are cost-share/disaster items, not ARC/PLC.

## Findings and fixes

See [findings-and-fixes.md](findings-and-fixes.md): ACR-05. No money-mint or unbalanced posting was found: FSA and grant postings are balanced, deduplicated and ledger-derived (source-verified).
