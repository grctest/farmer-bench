# Stage 6 — Losses (farm-security farmer)

## Stage verdict

**Functional.** Theft loss is generated on a seeded night, scaled by deterrence, capped by available cash, posted once to the ledger and observable without corrupting scheduled items or invariants.

## Scope

Theft event generation through `theftNight`; severity loss scaled by deterrence, cash cap, once-only ledger post, observation and invariant safety.

## Evidence chain

| Gate | Current source | Label |
|---|---|---|
| Registry entry + phase | No theft tool; Night-only system | source-verified |
| Provider schema / aliases | n/a | source-verified |
| Dispatcher validation | n/a | source-verified |
| Handler | `src/farmbench/engine/events.ts#createEventSystem` rolls the seeded theft day and activates the theft event | source-verified |
| Engine mutation | `src/farmbench/engine/finance/transfers-night.ts#theftNight:143-189` | source-verified |
| Scheduler / Night caller | Composed by `src/farmbench/engine/finance-system.ts#createFinanceSystem` in fixed night order | source-verified |
| Persisted state / invariants | Events, ledger, `finance.cashCents`; `src/farmbench/engine/state/invariants.ts#assertStateInvariants` rechecks ledger balance | source-verified |
| Observation | Theft event and loss notice reach `buildObservation` | source-verified |
| Ledger / NAV / scoring | Balanced `losses` debit / `cash` credit; no separate double posting from `events.ts` | source-verified |

## Positive path

On the seeded theft night, `lossBySeverity × theftDeterrenceFactor` is rounded, capped at cash and posted once with memo `Theft loss: ...`; a hardened farm with factor 0.25 realizes a quarter of the unhardened loss.

## Negative / guard path

No matching `eventId === 'theft'` with `startTick === clock.ticks` means no posting; zero cash means no posting; the same event is not double-posted because the Night pass runs once per tick.

## Citations

`src/farmbench/engine/finance/transfers-night.ts#theftNight`, `src/farmbench/engine/farm-security.ts#theftDeterrenceFactor`, `src/farmbench/engine/events.ts#createEventSystem`, `src/farmbench/engine/finance-system.ts#createFinanceSystem`, `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants`.

## Evidence labels

All claims source-verified. Runtime not re-probed.

## Stage findings

No stage-specific structural defect was found in current source.
