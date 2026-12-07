# Stage 6 — Hub assertion

Confirm `assertStateInvariants` checks every quantity and money field on each
commit.

## Evidence matrix

| Field family | In `assertNonNegative` | Evidence |
| --- | --- | --- |
| inventory `quantity`, `valueCents` | Yes | `invariants.ts:1445-1448` |
| machinery resale/purchase | Yes | `1449-1458` |
| structures resale | Yes | `1459-1462` |
| livestock head/value/feed | Yes | `1463-1470` |
| apiary value/population | Yes | `1471-1480` |
| obligations amount | Yes | `1481-1484` |
| ledger debits/credits | Yes | `1485-1494` |
| scheduled amount/dueDay | Yes | `1495-1505` |
| work orders createdTick/acres | Yes (acres fractional-allowed) | `1506-1516` |
| fields acres | Yes (fractional-allowed) | `1517-1520` |
| land market/mortgage, finance counters | Yes | `1413-1444` |
| Every extended money field | No, fixed list | F-SI-02 |

## Per-stage trace

- **Tool/schema:** all mutating tools.
- **Registration/availability:** always.
- **Handler:** any.
- **Engine mutation:** any.
- **Scheduler/Night caller:** Night hub.
- **Persisted state/invariants:** this stage.
- **Observation/alert:** `state contains a negative or unsafe quantity: ...`.
- **Ledger/NAV:** ledger accounts included.
- **Source symbol:** `invariants.ts#assertNonNegative`.
- **Evidence class:** source-verified.

## What works

The sweep covers the fields that matter for the farming loop and reports the
exact offending label.

## What is broken or missing

It is a literal hand-maintained array, not a structural walk; a new extended
money field is invisible until someone adds it (F-SI-02).

## How to fix

See F-SI-02.
