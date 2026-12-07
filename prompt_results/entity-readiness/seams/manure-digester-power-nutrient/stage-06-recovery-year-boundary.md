# Stage 6 — Recovery and year boundary

A failed stage leaves no stranded cash, lot or nutrient credit, and the chain
repeats in a second year without double counting.

## Evidence matrix

| Concern | Behaviour | Evidence |
|---|---|---|
| Build refusal | returns original `state` (handler passes `state` through) | source-verified `diversification.ts:341-344` |
| Settlement refusal | returns original `state` | source-verified `diversification.ts:359-361` |
| Apply refusal | returns original `state` | source-verified `diversification.ts:398-418` |
| Immutable state | every success returns a new object; ledger is append-only | source-verified `diversified-enterprises.ts:1190-1214`, `:1308-1317` |
| Year idempotency | `lastSettledYearIndex` per digester | source-verified `diversified-enterprises.ts:1107-1109`, `:1211` |
| Unique lot per year | `DIGESTATE-<id>-<yearIndex>` | source-verified `diversified-enterprises.ts:1177` |
| Apply idempotency | `lastDigestateYearIndex`/`lastDigestateDay` per field | source-verified `diversified-enterprises.ts:1237-1251`, `:1302-1303` |
| Invariants | `assertDiversifiedState` bounds digester ids, dates, capital/revenue | source-verified (documented) `lat.md/invariants.md:21` |

## Trace

Failures short-circuit before mutation, so nothing is stranded: a refused
build posts no capital, a refused settlement posts no cash, a refused
application consumes no lot. State is immutable, so a mid-handler failure
cannot half-commit a ledger. Across a year boundary `lastSettledYearIndex`
differs from the new `yearIndex`, so settlement is allowed again and mints a
new correctly-suffixed lot; the previous year's lot, if unconsumed, is consumed
first by `applyDigestate` (`:1252-1255`). No path re-credits the same nitrate
because each lot is consumed once.

## Gates

- Guard failure safety: **pass**.
- Second-year repeat: **pass** (source-derived).
- 365-day terminal state: **not verified** (no runtime probe; the phase clock and
  Night systems are outside this seam's static evidence).

## Caveat

The decommission liability booked at build (F1) persists across the year
boundary and is never released within the horizon, so terminal NAV carries it
while `digesterNavDeltaCents` does not.
