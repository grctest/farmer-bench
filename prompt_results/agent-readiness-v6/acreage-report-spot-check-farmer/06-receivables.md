# Stage 6 — Receivables

All claims **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Public tool / schema | Registration & availability | Handler → engine → Night | Observation | Ledger / NAV / invariant | Evidence | Verdict |
|---|---|---|---|---|---|---|---|
| Exposed | `get_fsa_payment` publishes `receivableValuation` for requested year (`finance.ts:1561-1567,1603`) | Read, phase `*` | `fsaReceivableValuation` (`programs.ts:388-419`): not due ⇒ haircut 10% (`FSA_RECEIVABLE_HAIRCUT_PCT:263`), `navCents = gross − haircut`; due (≥day215 same year or later year) ⇒ haircut 0, `navCents 0` | Quoted pre-payment | — | source-verified | Partial |
| Effective (FSA) | — | — | `postFsaArcPlc` posts **cash at day 215** (`programs.ts:1538-1561`: debit cash / credit `gov_payments`, net of 5.7% sequestration via `fsaNetPaymentCents`, `calibrated-finance.ts:318-320`); valuation at payment day is due ⇒ `haircutCents 0` in notice (`1570`) | No receivable asset ever booked for ARC/PLC | Cash balance re-derived from ledger (`1560`) | source-verified | **Haircut never applied to a real ARC/PLC balance** (91-A08) |
| Effective (extended grants) | `apply_grant` cost-share path books receivable at approval: debit `receivables` / credit `gov_payments` (`tools/registry/programs.ts:668-684`) + scheduled `grant_payment` item with dueDay/dueYearIndex rollover (`654-667`) | — | `grantReceiptsNight` (`finance/transfers-night.ts:224-287`, called `finance-system.ts:188`) settles cash vs receivables credit on exact due day/year, removes scheduled item, notice `GRANT_PAYMENT` | — | NAV: `receivables` account at par both bases (`scoring.ts:610,694,812`) — **no 10% haircut** on pending grant receivables either | source-verified | Partial (receivable real; haircut absent) |
| Settled/durable | Rollover: due computed from absolute year/day (`programs.ts:406-408`); grant dueYearIndex wraps days (`programs.ts:655-657`) | — | FSA paid-once via `fsa_paid:<year>:<crop>` in apps (`1574`) | — | `postLedgerEntry` balanced-posting enforced by ledger (`ledger.ts` chart incl. receivables/gov_payments:65,85) | source-verified | Pass (once-only) |
| Observable | Calculator mode publishes `receivableValuation` for caller-supplied `baseAcres/rate/enrolled` (`finance.ts:1616-1628`) | — | `fsaPaymentCents` simple enrolled×rate (`fsa.ts:265-271`) — no state election required | Could be mistaken for payable amount | Read-only | source-verified | Partial (91-A11) |

## Trace

Two distinct money paths: (a) ARC/PLC: election+report+spot+docs → day-215 Night cash posting, sequestration applied, haircut structurally 0 at posting; (b) extended/cost-share grants: receivable booked at approval, scheduled cash later. The published 10% haircut exists only as a *preview valuation* in `get_fsa_payment`. An agent forecasting NAV from the preview before day 215 sees gross×0.9; at payment it receives gross×0.943 (sequestration) in cash — the haircut never touches cash or NAV as a holding deduction.

Findings: 91-A08, 91-A11.
