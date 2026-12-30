# Stage 4 — Payment

## Claim under audit

Paying the call posts one cash expense and closes the call once; a duplicate payment posts nothing.

## Verdict

**Functional** (evidence class: `source-verified`).

Both settlement paths (agent tool and Night auto-pay) post the same two-line ledger entry and remove the scheduled item, so the second attempt finds no outstanding call and returns `NO_OUTSTANDING_CALL` without posting.

## Gate check

| Gate | Result | Evidence |
|---|---|---|
| One ledger path | Pass | Both `coop_capital_call` (`src/farmbench/tools/registry/finance.ts:2458-2467`) and `settleDueCoopCapitalCalls` (`src/farmbench/engine/coop-system.ts:628-645`) post `debit coop_equity / credit cash` for `amountCents`, then add to `coop.equityCents` and `coop.capitalCallCents`. |
| Cash expense | Pass | `finance.cashCents` re-read from the ledger (`accountBalanceCents(ledger, 'cash')`). |
| Closes the call once | Pass | Scheduled item filtered out (`finance.ts:2478-2480`; `coop-system.ts:651-653`). |
| Duplicate payment posts nothing | Pass | Second invocation selects no matching item → `NO_OUTSTANDING_CALL` with `enablingTool: 'schedule_coop_capital_call'` (`finance.ts:2379-2394`); returns input state. |
| Insufficient funds rejected | Pass | `INSUFFICIENT_FUNDS` with `requiredCents`/`shortfallCents` and `enablingTool: 'borrow_operating_line'` (`finance.ts:2456-2473`). |
| Invariant parity | Pass | `coop.equityCents` increment equals the `coop_equity` ledger debit; `assertCoopState` enforces equality (`src/farmbench/engine/state/invariants.ts:322-333`). |
| Notice emitted | Pass | `COOP_CAPITAL_CALL` notice (`coop-system.ts:655-661`); agent-paid calls return data only (no notice). |

## End-to-end trace

| Field | Detail |
|---|---|
| Public tool | `coop_capital_call` (no `defer`) (`finance.ts:2354`) |
| Handler | `coop_capital_call` invoke (`finance.ts:2368`), pay branch `2456-2515` |
| Mutation | Posts ledger entry; sets `finance.cashCents`; removes scheduled item; increments `extendedSystems.coop.equityCents` and `capitalCallCents` |
| Night caller | `settlementSweepsNight` → `settleDueCoopCapitalCalls` (`lending-night.ts:163`) runs when cash ≥ `amountCents` on the due day |
| Observation | `get_coop_status` publishes equity, haircut value and cumulative `capitalCallCents` (`registry/observe.ts:1641-1675`); `buildObservation` coop block (`observe.ts:6346-6358`); payable wall drops the item on the next read |
| Ledger effect | Debit `coop_equity` $X; credit `cash` $X; NAV-neutral (asset swap) except for the cash outflow |
| Exact source symbols | `settleDueCoopCapitalCalls` (`coop-system.ts:536`), `coop_capital_call` (`finance.ts:2354`), `accountBalanceCents` (`src/farmbench/engine/ledger.ts`) |
| Evidence class | `source-verified` |

## Duplicate-payment trace

1. First call: item found (`finance.ts:2381-2391`), ledger posted, item removed.
2. Second call, same state: `scheduled.find(...)` returns `undefined` → `NO_OUTSTANDING_CALL`, state returned unchanged (`finance.ts:2385-2394`). No ledger postings, no cash change.

## Night auto-pay

- On the due day, if `cashCents >= amountCents`, `settleDueCoopCapitalCalls` posts the same ledger lines and removes the call (`coop-system.ts:617-661`).
- That payment is idempotent because the item is removed; a re-run of the same Night finds no matching due item (`coop-system.ts:540-548`).
- The item is matched on `dueYearIndex === clock.yearIndex && dueDay === clock.day`, so a call deferred into the next crop year is still settled on its shifted date.

## Caveat

- `coop_capital_call` accepts any scheduled call with `dueYearIndex <= clock.yearIndex` (`finance.ts:2381-2384`), so paying before the due date is allowed. Combined with the missing issue-year guard in `schedule_coop_capital_call`, this enables the double-charge in COOP-04. This stage was not runtime-probed.

