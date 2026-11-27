# Stage 9 — Settlement and ledger/NAV

**Stage verdict: Partially functional.** Both the immediate and future paths post a single balanced `contractor_expense`/`cash` posting, and cash is persisted consistently. But a pending 9-week-ahead booking is not counted as a NAV liability (CH-07), the default cost is 10× under the published rate (CH-02), and fractional costs crash the Night posting (CH-01). Evidence labels: **source-verified**; runtime **not re-probed**.

## Evidence matrix

| Claim | Gate | Evidence (file:symbol:line) | Class | Result |
| --- | --- | --- | --- | --- |
| Immediate hire debits `contractor_expense`, credits cash once | Settled | `machinery.ts#postLedgerEntry` :1317–1329; cash set from `accountBalanceCents(chargedLedger,'cash')` :1397 | source-verified | Pass |
| Booked-window hire posts full locked cost exactly once at due date | Settled | `coop-system.ts#settleDueContractorBookings` :480–492; notice-id dedupe :417–418 prevents a second posting; item removed :500 | source-verified | Pass |
| Separate delivery path never double-charges the hire | Settled | Booking and delivery are distinct scheduled kinds (`contractor_booking` vs `delivery`) and distinct ledger memos; no shared posting code | source-verified | Pass |
| Amount equals `ratePerAcre × acres` | Settled | `machinery.ts:1130`, `:1213`, `coop-system.ts:419`; but `ratePerAcre` defaults to dime units (CH-02) | source-verified | Partial (CH-02) |
| Ledger amounts are positive safe integers | Settled | `ledger.ts#validateEntries` :389–404 (integer check :399–402); fractional locked cost (CH-01) violates this at Night | source-verified | **Fail (CH-01)** |
| `scoreFarmRun` counts expense and real inventory change in NAV | Settled | `scoring.ts#scoreFarmRun` :813; NAV breakdown cash from `state.finance.cashCents` :506–508; `outstandingObligationsCents` :1015–1027 uses `state.obligations` only — pending `contractor_booking` excluded (CH-07) | source-verified | Partial (CH-07) |
| Booking record, expense and reputation survive tick/year boundary | Durable | `runTick` advances phase then runs systems `tick.ts:80–104` and asserts invariants :99; settlement posts at due-year stamp `coop-system.ts:408–413`; standing persisted `reputation.ts:134–150` | source-verified | Pass |
| Insufficient cash at due date defers safely (≤3 deferrals, then expiry) | Recoverable | `coop-system.ts:448–477` deferral with `CONTRACTOR_BOOKING_DEFERRED` notice; expiry :425–447 with `CONTRACTOR_BOOKING_EXPIRED` | source-verified | Pass |
| Ledger cash equals finance cash after settlement | Invariant | `state/invariants.ts:699–700` | source-verified | Pass |

## Full trace

| Trace element | Source reality |
| --- | --- |
| Public tool/action + exact schema | `hire_contractor` :888–893 (booking holds no cash per comment :1012–1015); `cancel_contractor_booking` :1431–1436; no standalone settlement tool |
| Registration / availability predicate | `machinery.ts:885, 1428`; `registry.ts:380–429, 498–517` |
| Handler | `machinery.ts:894–1424`, `:1437–1503` |
| Engine mutation | `scheduled` addition :1160–1164; `ledger` posting :1317–1329 / `coop-system.ts:480–492`; `finance.cashCents` from ledger :1397, :493–499 |
| Scheduler/Night caller | `labor-system.ts#runNightDomainPasses` :606–611 → `settleDueContractorBookings` :402–515 inside the `labor` TickSystem :622–629; `runTick` orders systems and asserts invariants `tick.ts:80–104` |
| Persisted state + invariants | `scheduled` item :1149–1159; ledger postings :1317–1329; cash equality `invariants.ts:699–700`; `postLedgerEntry` rejects closed ledgers :136–139 |
| Observation / alert | `CONTRACTOR_BOOKING_SETTLED` / `DEFERRED` / `EXPIRED` notices `coop-system.ts:417–511`; `upcomingObligationItems` read-only wall lists contractor bookings `obligations-night.ts#PAYABLE_SCHEDULED_KINDS` :46–50, push :104–114 |
| Ledger / NAV settlement | `postLedgerEntry` `contractor_expense` debit + `cash` credit :1317–1329 / :480–492; `profitAndLossCents` `ledger.ts:247`; NAV `scoring.ts:506–508` |
| Evidence class | source-verified |

**Conclusion.** Settlement plumbing is real and once-only. The three defects above (CH-01/02/07) prevent a "fully functional" settlement verdict.
