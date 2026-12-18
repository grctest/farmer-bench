# 53 - The solar-wind-electricity farmer (re-run)

Audit of one sales/valuation lens: contracted-floor energy revenue linked to
seasonal solar/wind resource, with capital and decommission liability, played
over a full 365-day season through the public tool surface.

This re-run supersedes the Dec 16 run in the same folder. Every claim below was
re-traced against the current codebase; the earlier F53-1 (energy structure
sellable through `sell_structure`) no longer reproduces because
`src/farmbench/tools/registry/structures.ts#structureInUse` now refuses an
energy-site structure id with `retire_enterprise` as the enabling tool.

## Evidence labels

- **source-verified** - file/symbol chain read in the current tree.
- **runtime-probed** - fixed-seed inline probe through the public dispatcher
  (`createRun({ seed: '1' })` -> `createSession` -> `invokeTool`), Bun 1.4.5.
- **committed-artifact** - not used this run.

No test suite or golden test was run (operator constraint). Probes are
`bun -e` scripts that create no files and mutate no repository state. The
365-day probe positions the clock with `clockAtTick((365 - 1) * 4)` and calls
the same dispatcher a provider run uses.

## Verdict

The energy mechanics are real, not cosmetic: conversion posts capital and a
decommission payable, and settlement is metered from the same seeded weather the
agronomy tick reads - a different weather seed changed settled revenue from
69,984c to 59,888c on the same state. But the tree is not agent-ready as a
365-day profit path. Settlement is a manual, only-on-day-365 tool call with no
deadline or automatic tick, it pays a full year regardless of installation day,
a 1-acre staged conversion idles a 40-acre field and cannot be extended, and the
one-year NAV effect is negative (-310,024c per acre even after both
settlements). Worse, `buildObservation` throws from day 360 onward, so the final
week - the only settlement window - is unobservable in a provider run.

## Stage documents

| Stage | Document | Status |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | partial - observation omits capacity, contract terms, decommission, tariff |
| 2 Weather signal | [stage-2-weather-signal.md](stage-2-weather-signal.md) | works - radiation varies and reaches settlement |
| 3 Conversion | [stage-3-conversion.md](stage-3-conversion.md) | works mechanically; staging and field-integration defects |
| 4 Economics | [stage-4-economics.md](stage-4-economics.md) | booked correctly; value-destructive inside the 365-day horizon |
| 5 Settlement | [stage-5-settlement.md](stage-5-settlement.md) | works mechanically; manual last-day call, no proration |
| 6 Tools | [stage-6-tools.md](stage-6-tools.md) | reachable; caller prices rejected or echoed |
| 7 Liability | [stage-7-liability.md](stage-7-liability.md) | booked, NAV-read and dischargeable; no end-of-life |
| 8 Settlement and evidence | [stage-8-settlement-evidence.md](stage-8-settlement-evidence.md) | value lands in cash; final-week observation crash |

Consolidated findings: [findings-and-fixes.md](findings-and-fixes.md).
