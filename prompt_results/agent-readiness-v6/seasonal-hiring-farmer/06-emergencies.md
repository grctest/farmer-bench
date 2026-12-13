# Stage 6 - Emergencies

Fixed setup: seed 42, standard ruleset, standard opening scenario, 365-day
horizon. Runtime not re-probed. Evidence class: **source-verified**.

## Verdict

**Partially functional.** The reserve tools exist with the published kinds,
hours and head cap, and a Night caller now exists - so prior H-01's literal
"no Night caller" is no longer true. But the Night path settles no overtime
cash and none of the uncovered losses, the bond is not escrowed, and the
public resolver trusts caller wage and hours without a once-key.

## Evidence matrix

| Gate | Public tool/action | Schema/registration | Handler | Mutation | Scheduler/Night caller | Persisted state/invariants | Observation/alert | Ledger/NAV | Exact source symbol | Class |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Exposed | `set_labour_reserve` M/A/E | order 49.6 | labor entry | writes reserve | - | `labourReserve` | reserveHours | no posting | `src/farmbench/tools/registry/labor.ts:1537-1598`; `labour-management.ts:204-226` | source-verified |
| Exposed | `resolve_night_emergency` M/A/E | order 49.7 | labor entry | reserve, losses | - | notice | covered/loss notice | labor/cash or losses | `labor.ts:1604-1874`; `labour-management.ts:273-326` | source-verified |
| Executed | head/bond bounds | - | `setLabourReserve` | refuses outside bounds | - | - | `VALIDATION_ERROR` | - | `labour-management.ts:204-226`; `labor.ts:1555-1581` | source-verified |
| Executed | cash check | - | - | refuses bond > cash | - | - | `INSUFFICIENT_FUNDS` | no escrow | `labor.ts:1569-1581` | source-verified |
| Effective | covered draw (tool) | - | - | bond reduced | - | `lastDrawDay` | covered notice | labor/cash debit | `labor.ts:1663-1709` | source-verified |
| Effective | uncovered (tool) | - | - | stock/milk/repair | - | bond unchanged | loss notice | write-offs | `labor.ts:1711-1872` | source-verified |
| Executed | Night resolver | - | `resolvePersistedNightEmergencies` | bond reduced | `runNightDomainPasses` | notice | covered/uncovered notice | no posting | `src/farmbench/engine/labor-system.ts:477-535, 570` | source-verified |
| Reachable | burst/cooler triggers | - | burst state / event | - | Night | - | - | - | `labor-system.ts:484-492` | source-verified |
| Alternative | reassignment | `assign_task`, `delegate_work_order` | chore planning | worker hours | - | tasks | night premium | wages | `task-assignments.ts#planChore`; `delegation.ts#delegateWorkOrder` | source-verified |

## Trace

- `set_labour_reserve` validates an integer head in `[0,10]` and a
  non-negative integer bond, refuses a bond above cash, and stores both; it
  posts nothing, so the bond is a promise rather than escrowed cash
  (`labour-management.ts:204-226`; `labor.ts:1543-1598`).
- The public resolver draws overtime `hours x wage x 1.5`. On cover it debits
  `labor` and credits cash, and reduces the bond (`labor.ts:1663-1709`). On
  no cover it removes livestock and posts a write-off, dumps milk at a priced
  loss, and posts a burst-pipe repair (`labor.ts:1711-1872`).
- The Night resolver triggers on an active field burst or `cooler_failure`
  event, calls the same engine helper with the persisted reserve, updates the
  bond and emits one notice per kind/day (`labor-system.ts:477-535`). It does
  not post the overtime wage, the repair bill, the milk loss or stock loss;
  it also never triggers `night_calving`.
- `assign_task` and `delegate_work_order` remain the ordinary, priced ways to
  cover work; `planChore` quotes a night premium.

## Findings

- **SH-03 (High).** The Night emergency path is notice-only for the loss side
  and free for the overtime side: `labor-system.ts:506-534` copies
  `bondAfterCents` but never debits cash or applies `stockLostHead`,
  `productLostUnits` or `repairBillCents`, unlike the tool path
  (`labor.ts:1663-1872`). Prior H-01 is only partly closed. Fix: settle the
  outcome in `resolvePersistedNightEmergencies` with the same helpers the
  tool uses, and post the overtime draw to the ledger.
- **SH-04 (High).** The public resolver accepts caller `wageCentsPerHour` and
  `hoursNeeded` (`labor.ts:1621-1653`), so `{wageCentsPerHour: 1, hoursNeeded: 1}`
  clears an emergency for 2 cents, and there is no once-key: repeated calls
  append the same notice id and can repeat losses. Fix: derive hours and wage
  from state (kind table and bound worker wage), and key the resolution by
  kind/year/day.
- **SH-09 (Medium).** The bond is not escrowed: cash is only checked when set
  (`labor.ts:1569-1581`), can be spent afterwards, and the Night covered draw
  reduces the bond without a cash debit (`labor-system.ts:506-520`). Fix:
  escrow the bond in the ledger, or re-check cash at draw time.
