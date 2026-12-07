# Stage 8 - Profit, invariants and repeatability

State, controls and sightings are persisted `FieldState` members validated by
invariants, and year-boundary age/elapsed math is correct, so a second season sees the
same seeded curve and surviving controls. Profit reconciliation is not runtime-probed
and source economics are overstated.

## Evidence matrix

| Gate | Symbol | Source | Evidence | Result |
|---|---|---|---|---|
| Settled | cash/ledger | `wildlife.ts:696-727` | source-verified | One balanced post; cash from ledger |
| Durable | persisted state | `engine/state/field-state.ts:223-224`, `346-365` | source-verified | Canonical `FarmState`; generic JSON persistence |
| Durable | invariants | `engine/state/invariants-extra.ts:521-550` | source-verified | Caps, ids, day/value bounds |
| Durable | year-boundary age | `wildlife.ts:280-285`, `:543-545` | source-verified | Absolute-day math |
| Effective | NAV | `scoring.ts:1190-1220` | source-verified | Lower stand quality -> lower asset value |
| Repeatable | second season | stateless RNG keyed by yearIndex | source-verified | Same curve; controls expire/persist by elapsed days |
| Economical | payback gate | `wildlife.ts:366-404`, `:506-531` | source-verified arithmetic | Saturating benefit; not reconciled at runtime |

## Trace

Rabbit damage lowers `cumulativeQuality`, hence harvest biological yield
(`crop-completion-harvest.ts:444-447`) and standing-crop NAV. Control cost is real cash.
A fixed-seed year would compare cost with quality loss avoided, but that needs a
dispatcher probe that is not authorized here, so no profit number is claimed. Source
arithmetic shows the decision treats almost any above-threshold pressure as an 18%
preventable loss, and the 30-day repellent cannot protect the 90-day window at full
efficacy.

## Gate verdict

Settled/Durable/Repeatable: **pass**. Economical: **not established**.
