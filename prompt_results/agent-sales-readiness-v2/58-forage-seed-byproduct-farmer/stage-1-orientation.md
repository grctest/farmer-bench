# Stage 1 - Orientation

- Status: **works**.
- Probe convention: `--seed 1`; no dispatcher run executed (source-verified only).
- Symbols inspected: `src/farmbench/engine/observe.ts:139` (`sell_forage_byproduct`), `src/farmbench/engine/profit-opportunities.ts:366-368`, `:651`, `:930`, `src/farmbench/tools/registry-work-order-forage.ts` status (`:300`).

## What works

- Forage inventory lots (hay/silage), their storage quality, `testedRfv` and value are on state and readable through `manage_forage status`; the lab turnaround is published as `labTurnaroundDays` (`registry-work-order-forage.ts:300`).
- `sell_forage_byproduct` is a registered profit opportunity whose tool is `sell_forage` (`profit-opportunities.ts:366-368`), so the opportunity readout points the agent at the live sale.
- The observation tail joins forage lots and pending tests with alerts from `forageAlerts`.

## What is broken

The opportunity is named "byproduct" but routes to the general forage sale; there is no separate seed or byproduct opportunity entry. An agent looking for a seed sale finds none (stage 5).

## Fix

Rename the lever to `sell_forage` or add explicit seed/byproduct levers with an honest "not supported" reason.
