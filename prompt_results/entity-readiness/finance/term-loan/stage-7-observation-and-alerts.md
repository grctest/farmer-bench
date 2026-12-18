# Stage 7 — Observation and alerts (term loan)

Verdict: **Partially functional (findings TL-D, TL-G, plus TL-E)**. Claims are **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Evidence | Result |
|---|---|---|
| `get_credit_status` discloses position and terms | `finance.ts:1462-1474`: term loan id, balance, rate, due year/day, `defaultedLoanId`, lender score/factor, `nextDue`, `enablingTool: 'request_credit'`. | Pass |
| `get_lender_status` discloses covenant/collateral | `finance.ts:1657-1769`: `covenants`, `covenantInputs`, `pledgedCollateral`, `releasedLienIds`, `nextCovenantCheckDay`, `termLoans`, `defaultedLoanId`. | Pass |
| `buildObservation` discloses deadlines | `namedDeadlines` (`observe-alerts.ts:694`) emits `term_loan:due:<id>` with balance; `upcomingObligationItems` (`obligations-night.ts:170`) adds a `term_loan` payable; `lenderObservation` (`observe.ts:3954`) surfaces pledge/default state. | Pass |
| Next enabling tool | Emergency micro deadline → `repay_term_loan`; ordinary term loan deadline → `get_upcoming_obligations` (a **read-only** tool), not `repay_term_loan`/`get_lender_status`. | **Fail — TL-G (Low)** |
| Collateral status observed | `lenderObservation.pledgedLots` (`observe.ts:3985`) includes `payoffReady`/`lienReleased` per lot; `get_lender_status.pledgedCollateral` (`finance.ts:1650`). | Pass |
| Hidden covenant breach / default | Covenant breaches post `COVENANT_WAIVER`/`COVENANT_DEFAULT` notices (`lender.ts:1201/:1242`) and appear in `lenderObservation`/`get_lender_status`. A **term-loan default** posts no notice and appears only as `defaultedLoanId` in status reads. | **Fail — TL-D** |
| Rate quote matches persisted terms | `rateBps` omits `lenderStandingTermFactor` while the posted loan includes it. | **Fail — TL-E (Low)** |
| No hidden state leaks | Observation is a bounded projection; enabling-tool references validated via `validateRegisteredToolReference` (`observe.ts:3971-3998`); `installRegisteredToolNames` (`registry.ts:973`). | Pass |

## Complete trace

- **Public tool / action / schema**: `get_credit_status` (phase `'*'`), `get_lender_status` (phase `'*'`), `get_upcoming_obligations`, `buildObservation` provider projection.
- **Registration and availability predicate**: both status tools are registered once, phase `'*'`, no `available` gate; read-only projections are provider-visible.
- **Handler / engine mutation**: status handlers are read-only (`state` returned unchanged); `buildObservation` is a pure projection.
- **Scheduler/Night caller**: `observe.ts#buildObservation` rebuilt per provider round; `namedDeadlines` and `upcomingObligationItems` derive from persisted state each round.
- **Persisted state and invariants**: `finance.termLoans`, `programsState.applications`, ledger balances; no mutation by reads.
- **Observation/alert**: as in matrix; alerts classified via `toolStatusForCode`/`noticeEnablingTool`.
- **Ledger/NAV settlement**: none from reads; NAV shown with terminal basis as documented in `lat.md/tools.md`.
- **Evidence class**: **source-verified**; no runtime probe.

## Findings at this stage

- **TL-D (Medium)** — silent term-loan default (traced fully in Stage 4).
- **TL-E (Low)** — rate quote omits standing factor (Stage 3).
- **TL-G (Low)** — `observe-alerts.ts:702` points an ordinary term-loan due date at `get_upcoming_obligations` rather than an action tool; an agent reading the deadline is not told about `repay_term_loan`, unlike the emergency-micro branch which does name it.
