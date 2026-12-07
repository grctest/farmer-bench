# Stage 1 — Orientation

Do observation tools surface quantities and money fields with their units before
any conversion?

## Evidence matrix

| Check | Result | Evidence |
| --- | --- | --- |
| Inventory lots expose quantity + unit | Yes | `observe.ts` storage views include `quantity`, `unit`, `capacityUnit` |
| Money exposed in cents | Yes | finance read tools return integer cents (e.g. `finance.ts:668`) |
| Units vocabulary is explicit | Yes | `units.ts#CANONICAL_UNITS` (`13-20`) |
| Conversion happens only on request | Yes | converters are pure functions exported from `public/core.ts` |

## Per-stage trace

- **Tool/schema:** observation and finance read tools.
- **Registration/availability:** always, read-only.
- **Handler:** reads state.
- **Engine mutation:** none.
- **Scheduler/Night caller:** none.
- **Persisted state/invariants:** read-only.
- **Observation/alert:** quantities with unit strings.
- **Ledger/NAV:** money in integer cents.
- **Source symbol:** `src/farmbench/engine/observe.ts`; `core/units.ts`.
- **Evidence class:** source-verified.

## What works

The agent sees the unit alongside the quantity, so it can choose the right
conversion before acting.

## What is broken or missing

Nothing for this lens.

## How to fix

No fix required.
