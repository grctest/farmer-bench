# Stage 6 - Losses

Goal: trace theft event generation through `theftNight`; verify severity loss
is scaled by deterrence, capped by available cash, posted once, and
observable without corrupting scheduled items or invariants.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | Pass | Finance Night path |
| Reachable | Pass | Triggered by a theft event |
| Executed | Pass | `theftNight` (`src/farmbench/engine/finance/transfers-night.ts:161-221`), called from `finance-system.ts:185` |
| Effective | Pass | Loss scaled by deterrence, cash-capped, shortfall posted as an obligation |
| Observable/recoverable | Pass | Ledger `losses` debit and obligation |
| Settled/durable | Pass | Posted once per event tick |
| Repeatable/economical | Partial | Deterrence is weak because patrols do not count |

## Trace

- Event filter: `eventId === 'theft' && event.startTick === clock.ticks`
  (`:168-171`).
- Severity: high 25000c, medium 10000c, low 2500c (`:172-177`).
- Deterrence: `rawLossCents = round(lossBySeverity * theftDeterrenceFactor(next))`
  (`:178-180`).
- Cash cap: `lossCents = min(max(0, cashCents), rawLossCents)` (`:181-184`).
- Post: `losses` debit / `cash` credit (`:185-208`).
- Uncovered: `rawLossCents - lossCents` is posted via
  `postUncoveredObligation` (`:209-218`).
- Source symbols: `#theftNight`.
- Evidence class: source-verified.

## Notes

- The carried F3 ("theft loss cash-capped with no receivable") is **resolved**
  in current source: the uncovered amount becomes an obligation
  (`:209-218`). It is not re-reported as open.
