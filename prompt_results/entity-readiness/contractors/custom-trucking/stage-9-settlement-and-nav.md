# Stage 9 — Settlement and ledger/NAV

**Claim scope.** Verify `postLedgerEntry` debits `contractor_expense` and credits cash exactly once at the locked cost, the real delivery path posts its own freight/receivable once without double-charging the hire, `scoreFarmRun` counts the expense and any real inventory change in NAV, `+2` honouring once, and persistence across tick/year boundaries. All **source-verified**; runtime not re-probed.

## Evidence matrix

| Claim | Source symbols (file:line) | Evidence class | Result |
|---|---|---|---|
| Exactly one `contractor_expense`/`cash` posting per future booking | `coop-system.ts#settleDueContractorBookings:402–515` — notice-id guard `:417–418`, posting `:480–492`, item removed `:500`, settled notice `:501–511` | source-verified | pass |
| Immediate hire posts one expense posting | `machinery.ts:1317–1329`; extra fuel posting `:1351–1367` | source-verified | pass for expense, **fail for extra debit (CT-05)** |
| Real delivery posts its own freight once, no double-charge | `logistics.ts#haul_load:788–804` posts `marketing`/`cash` freight and consumes delivery bookings `:717–741`; no call to contractor ledger from `haul_load`; hire path never calls `sellSpot` | source-verified | pass |
| `scoreFarmRun` counts expense via cash, and inventory changes via lots | `scoring.ts#computeNav:635`, `#scoreFarmRun:813`, `#outstandingObligationsCents:1015–1029`; `CHART_OF_ACCOUNTS.contractor_expense` `ledger.ts:90` | source-verified | partial (CT-10) |
| Pending booked cost excluded from NAV until Night | `machinery.ts:1154` vs `scoring.ts:1015–1029` | source-verified | **fail (CT-10)** |
| `+2` honouring applied once | Immediate path `machinery.ts:1391–1406`; Night settlement has no `adjustReputation` (`coop-system.ts:402–515`) | source-verified | **fail (CT-04)** |
| Booked cost, expense and reputation survive next tick/year | `runTick` calls systems then `assertStateInvariants` (`tick.ts:80–106`); `labor` system slot `:36`; reputation persisted via `reputation.ts:142–150`; due-year rollover `machinery.ts:1131–1134`, `logistics.ts:883–886` | source-verified | pass |
| Deferred/expired bookings cannot linger as silent liability | `coop-system.ts:425–447` expiry, `:448–478` three-deferral cap with specific notices | source-verified | pass |

## Full trace

- **Public tool/action + exact schema.** `hire_contractor` future/immediate actions; `cancel_contractor_booking`; `haul_load`/`sell_spot` for the separate real sale; `get_observation` for NAV/cash readouts. Schemas as stages 4 and 6.
- **Registration/availability predicate.** Unchanged; no separate settlement tool exists — settlement is automatic in the `labor` Night system.
- **Handler.** Settlement is not handler-driven: `settleDueContractorBookings` (`coop-system.ts:402–515`) filters due `contractor_booking` items (`:409–414`), applies optional state-derived field effect (`:479`), posts the balanced entry (`:480–492`), updates cash from the ledger (`:496–499`), removes the item (`:500`) and emits a settled notice (`:501–511`).
- **Engine mutation.** `ledger`, `finance.cashCents`, `scheduled`, `notices`, optional field effect for spray/plant/till (not trucking). No crop-sale receivable is created by the hire.
- **Scheduler/Night caller.** `labor-system.ts#runNightDomainPasses:582–614` calls it at `:606–611` with `contractorBookingEffectInput` (`:553–579`); `createLaborSystem` runs in the canonical `labor` slot (`tick.ts:26–43`), so every Night tick settles due bookings in a fixed order and then `assertStateInvariants` runs (`tick.ts:102–104`).
- **Persisted state + invariants.** Ledger balance guard (`ledger.ts#assertLedgerBalanced`), integer posting guard (`:402–406`), unique scheduled ids (`invariants.ts:831–832`), cash equals ledger cash (hub invariant per `invariants.md`). Fractional `amountCents` from CT-01 faults before these checks.
- **Observation/alert.** `CONTRACTOR_BOOKING_SETTLED`/`DEFERRED`/`EXPIRED` notices (`coop-system.ts:417–511`); observation `postings` and `finance.cashCents` (`observe.ts:1702`, `:1763–1769`). Settlement notice does not name delivery next step (CT-06).
- **Ledger/NAV settlement.** Expense reduces cash once; NAV reads cash (`scoring.ts:635`, `:813`). Pending bookings are omitted from NAV liabilities (CT-10). No receivable from a hire.
- **Evidence class:** source-verified; runtime not re-probed.

## Gates

- **Exposed:** pass.
- **Reachable:** pass — settlement is automatic at Night.
- **Executed:** pass — the Night caller is live and the noticed-guarded posting is once-only.
- **Effective:** partial — correct expense, but extra fuel debit (CT-05), missing +2 (CT-04) and off-NAV liability (CT-10).
- **Observable+recoverable:** partial — specific notices exist, but the next-step hint is absent (CT-06).
- **Settled+durable:** **fail** for NAV completeness (CT-10) and fractional posting safety (CT-01).
- **Repeatable+economical:** not verifiable; no fixed-seed season was run.

Findings: CT-01, CT-04, CT-05, CT-06, CT-10.
