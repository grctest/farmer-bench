# Stage 9 — Settlement and ledger/NAV

**Stage verdict: Partially functional.** `postLedgerEntry` debits
`contractor_expense` and credits cash exactly once for immediate use and for a
due Night booking; the enabling `plant_field` does not double-charge. But the
booked settlement can charge for work that was never enabled/performed (CD-01,
CD-10) and does not apply the +2 honouring reputation (CD-02).

## Persona anchors

Seed `1`, `standard`, day 1–365. The persona reconciles one locked cost, one
seed drawdown, one contractor expense line and one stand into NAV at year end.

## Evidence matrix

| Claim | Class | Source symbol (file:line) | Result |
|---|---|---|---|
| Debit `contractor_expense`, credit cash | source-verified | `ledger.ts:90` account; `machinery.ts:1317-1329`; `coop-system.ts:480-492` | pass |
| Exactly once at `ratePerAcre × acres` | source-verified | `machinery.ts:1130, 1154`; `coop-system.ts:419-420, 480-492` | locked cost stored once, charged once at due Night |
| Enabling drilling does not charge a second time | source-verified | `registry-work-order-planting.ts:1069-1078` posts seed only; no contractor posting | pass |
| +2 honouring applied once | source-verified | `machinery.ts:1391-1406` immediate only; `coop-system.ts:401-515` no reputation | **fail** for drill — CD-02 |
| Booking/stand/expense survive next tick/year | source-verified | `tick.ts:99-104`; `coop-system.ts:408-414` due comparison uses `dueYearIndex` | pass with caveats |
| `scoreFarmRun` counts expense and stand/seed in NAV | source-verified | `scoring.ts` (ledger + field/inventory NAV lines); `coop-system.ts:480-492` | source-consistent; **not runtime-probed** |
| Scoring includes the relevant assets/liabilities | source-verified | `ledger.ts:90`, `observe-views.ts:2372-2384` payable wall | contractor expense is a ledger expense account |
| Fractional cents possible | source-verified | `machinery.ts:1003, 1130, 1154` | CD-05 |

## Full trace

| Trace element | Detail |
|---|---|
| Public tool/action + exact schema | `hire_contractor` (booking or immediate), `cancel_contractor_booking`, `plant_field`; no dedicated settlement tool. |
| Registration / availability predicate | See stages 2, 4, 7. |
| Handler | `machinery.ts#hire_contractor` :894-1425; `#cancel_contractor_booking` :1437-1503. |
| Engine mutation | `state.scheduled` booking; `state.finance.cashCents`; `state.ledger`; `state.fields`; `state.reputation`. |
| Scheduler/Night caller | `labor-system.ts#runNightDomainPasses` :582-614 → `coop-system.ts#settleDueContractorBookings` :402-515 on every Night, including owner-only farms (`labor-system.ts:649-672`); wired via `systems.ts:195-197`. |
| Persisted state + invariants | cash/ledger/scheduled/stands/standing; `assertStateInvariants` `tick.ts:102-103`; payable wall `finance/obligations-night.ts:46-50, 104-114`. |
| Observation / alert | notices `CONTRACTOR_BOOKING_SETTLED` / `DEFERRED` / `EXPIRED` (`coop-system.ts:434-444, 464-474, 501-511`); `get_financial_report` / obligations wall. |
| Ledger / NAV settlement | Immediate `postLedgerEntry` :1317-1329 (plus optional fuel :1355-1367); Night `postLedgerEntry` :480-492; cancellation penalty :1459-1475. |
| Exact source symbols | `ledger.ts#postLedgerEntry#LEDGER_ACCOUNTS`, `coop-system.ts#settleDueContractorBookings`, `machinery.ts#hire_contractor#cancel_contractor_booking`, `scoring.ts#scoreFarmRun`, `tick.ts#runTick`, `registry-work-order-planting.ts#postPlantingSeedExpense`. |
| Evidence class | source-verified; NAV outcome not runtime-probed. |

## Gate disposition

- **Exposed / Reachable:** pass.
- **Executed:** pass — a real Night caller exists (the historical "no caller" claim is superseded by `labor-system.ts:606-611`).
- **Effective:** partial — cost posts once, but for unperformed work it can post at all (CD-01/CD-10).
- **Observable/recoverable:** partial — notices are specific; no honouring notice/reputation change (CD-02).
- **Settled/durable:** partial — single posting and cross-year due comparison are correct; fractional costs (CD-05) persist.
- **Repeatable/economical:** not verifiable — no fixed-seed 365-day dispatcher run was authorized.

## Related findings

CD-01, CD-02, CD-05, CD-10, CD-13.
