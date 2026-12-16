# 53 - The solar-wind-electricity farmer

Audit of the energy-revenue lens: contracted-floor revenue linked to seasonal solar/wind resource, with capital and decommission liability.

Evidence labels: **source-verified**, **committed-artifact**, **runtime-probed**, **historical**. No dispatcher probe was executed; claims are source-verified with `--seed 1` as the probe convention.

## Verdict

Works: conversion posts real capital and a real decommission payable, and settlement meters generation from the same seeded weather agronomy reads, splitting contracted cash from a metered export balance. Weather does move settled revenue (with a 40% contracted floor). Two Medium defects: the energy structure can be sold through `sell_structure` while the site keeps earning, and settlement pays a full 365-day season regardless of installation day.

## Stage documents

| Stage | Document | Status |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | works |
| 2 Weather signal | [stage-2-weather-signal.md](stage-2-weather-signal.md) | works |
| 3 Conversion | [stage-3-conversion.md](stage-3-conversion.md) | works |
| 4 Economics | [stage-4-economics.md](stage-4-economics.md) | works |
| 5 Settlement | [stage-5-settlement.md](stage-5-settlement.md) | works (no proration) |
| 6 Tools | [stage-6-tools.md](stage-6-tools.md) | works |
| 7 Liability | [stage-7-liability.md](stage-7-liability.md) | works (sale bypass) |
| 8 Settlement and evidence | [stage-8-settlement-evidence.md](stage-8-settlement-evidence.md) | works |

Findings: [findings-and-fixes.md](findings-and-fixes.md)
