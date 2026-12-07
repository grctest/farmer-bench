# Stage 8 - Profit, invariants and repeatability

State, controls and sightings are persisted `FieldState` members validated by
invariants, and year-boundary age/elapsed math is correct, so a second season sees the
same seeded curve and surviving controls. Profit reconciliation is not runtime-probed
and the source economics are overstated.

## Evidence matrix

| Gate | Symbol | Source | Evidence | Result |
|---|---|---|---|---|
| Settled | cash/ledger | `wildlife.ts:696-727` | source-verified | One balanced post; cash from ledger |
| Durable | persisted state | `engine/state/field-state.ts:223-224,346-365` | source-verified | `field.wildlife` is canonical `FarmState`; generic JSON persistence |
| Durable | invariants | `engine/state/invariants-extra.ts:521-550` | source-verified | Caps, ids, day bounds, value bounds |
| Durable | year-boundary age | `wildlife.ts:280-285`, `:543-545` | source-verified | Uses `(yearIndex-record.yearIndex)*365 + day - record.day` |
| Effective | NAV | `scoring.ts:1190-1220` | source-verified | Wildlife lowers stand quality -> asset value |
| Repeatable | second season | `wildlife.ts` stateless RNG keyed by yearIndex | source-verified | Same curve next year; controls persist/expire by elapsed days |
| Economical | payback gate | `wildlife.ts:366-404`, `:506-531` | source-verified arithmetic | Benefit term saturates; not reconciled at runtime (`WLD-VOLE-03`) |

## Trace

Damage lowers `cumulativeQuality`, which lowers harvest biological yield
(`crop-completion-harvest.ts:444-447`) and standing-crop NAV. Control cost is a real
cash expense. A fixed-seed year would compare cost against the quality loss avoided,
but that requires a dispatcher probe that is not authorized here, so no profit number
is claimed. Source arithmetic shows the payback decision will treat almost any
above-threshold pressure as an 18% preventable loss.

## Gate verdict

Settled/Durable/Repeatable: **pass**. Economical: **not established** (source indicates
overstatement).
