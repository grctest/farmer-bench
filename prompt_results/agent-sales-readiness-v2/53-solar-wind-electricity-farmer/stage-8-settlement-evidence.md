# Stage 8 - Settlement and evidence

Question: does a fixed-seed 365-day year show the value actually landing in cash, receivables, NAV or buyer standing, or is the mechanic cosmetic?

## What works (static evidence)

- The energy loop is complete in source: conversion books capital, structure, field seam and liability (`src/farmbench/engine/diversified-enterprises.ts:639-800`); settlement meters weather-driven kWh once per site-year and posts cash (`diversified-enterprises.ts:855-985`); export settles through the separate meter; retirement discharges the liability and removes the asset (`diversified-enterprises.ts:1369-1500`).
- Weather is consumed through the same regime-aware source as observation (`src/farmbench/tools/registry/diversification.ts:56-83`).
- NAV counts the structure resale and the decommission payable, so conversion moves the score in both directions.

## What is not established

- **No runtime probe was authorized** for this batch. No `--seed 1` season converted a field, settled energy, or retired a site, so no observed cash/NAV delta is claimed. Runtime not re-probed.
- Actual annual revenue for a given seed is not measured; only the formula is verified.

## Fix / next step

When probing is authorized, on `--seed 1`: convert one field, settle on day 1 and again after a year boundary, assert cash credits exactly once per site-year, assert a drier/high-solar seed changes the metered revenue above the floor, then retire and assert the payable is discharged and cash falls by the liability net of proceeds.
