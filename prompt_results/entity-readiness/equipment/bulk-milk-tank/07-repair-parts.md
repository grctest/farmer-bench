# Stage 7 — Repair and parts

**Status: pass (repair is real; the tank is not a work-order machine so calming
works via `outOfService`).** Evidence class: `source-verified`.

## Quote and downtime authorities

| Helper | Behaviour | Source |
|---|---|---|
| `repairQuoteCents` | `max(1, round(resale × gain/100))`, ×1.5 express | `src/farmbench/engine/machinery.ts:1090` |
| `repairPartsDelayDays` | 0 in stock, 5 peak season, 2 otherwise | `machinery.ts:1045` |
| `repairDowntimeDays` | base 2 (gain ≤20) or 4; + parts delay; −1 express; −1 yard; min 1 | `machinery.ts:1059` |
| `machineRepairQuote` | single record: `partsCents + labourCents = totalCents` | `machinery.ts:1191` |
| `machineRepairQuote` yard | half labour, stocked `spare-parts` lot | `machinery-repair.ts:168-260` |

## Tool

`repair_machine` (`src/farmbench/tools/registry/machinery-repair.ts:57`,
`domain: 'machinery'`, `phase: 'M/A/E'`) accepts `machineId`, `conditionGain`,
`vendor: dealer|yard`, `workerId`, `express`.

- Refuses `UNKNOWN_MACHINE`, `MACHINE_AT_FULL_CONDITION`,
  `REPAIR_ALREADY_PENDING`, `INSUFFICIENT_SKILL` (<0.5 for yard),
  `OPERATOR_EXHAUSTED`, `PARTS_UNAVAILABLE`, `INSUFFICIENT_CASH`,
  `ALREADY_SETTLED`.
- Sets `outOfService: true` and `readyTick = ticks + days*4`; a tank under
  repair therefore fails `bulkTankServiceable` on the next collect
  (`COOLER_UNAVAILABLE`) and contributes 0 cooling.
- Posts one once-keyed ledger entry: `repairs` debit = total, `cash` credit =
  labour, `inventory` credit = parts (yard).
- A rejected repair writes nothing (`state` unchanged) — the pre-payment gates
  all return before `postOnceKeyedLedgerEntry`.
- `assertStateInvariants` runs on the result (`machinery-repair.ts:430`).

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | One `repair_machine` entry with closed argument schema. |
| Reachable | Pass | Delivered tank is in `state.machinery.machines`. |
| Executed | Pass | Handler validates, quotes and writes. |
| Effective | Pass | Condition, resale, `outOfService`, `readyTick` and ledger change. |
| Observable | Pass | Response returns quote, days, parts, condition, nav delta, ready tick. |
| Recoverable | Pass | Rejection is non-destructive; retry after failure is allowed (except while pending). |
| Settled | Pass | Amounts are integer cents, once-keyed; no double debit. |

## Notes

- Peak season is `isPeakRepairSeason(day)` (`machinery.ts:1054`): days 110–150
  and 270–310; parts lead for a tank repair ordered without stock is 5 days in
  peak, 2 otherwise; a yard repair is always 1 day shorter and needs a
  `spare-parts` lot.
- `repair_machine` uses `dealerRepairQuoteCents` (realistic resale basis); the
  full-condition `repairQuoteCents` is published only for audit. That is
  consistent with the "quote and condition change post once" check.
