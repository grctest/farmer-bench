# Stage 3 — Wet bin

**Verdict: Functional — per-hour spoilage applies to damp lots entering storage.**

## Design intent

`lat.md/crops.md#Yield and harvest` describes stored-grain moisture/shrink; `lat.md/machinery-labor.md#Machinery, labor, and stores` covers storage assets.

## What works

- [source-verified] `WET_BIN_SPOILAGE_RATE_PER_HOUR = 0.001` (`drying.ts:273`); `wetBinSpoilageBu` computes `quantity × (1 - (1-rate)^hours) × prepMultiplier` (`:202-229`).
- [source-verified] `grainNightShrinkLossBase` applies it for lots with `wetHoldingLimitHours !== undefined` (`drying.ts:332-343`), and `grainStorageRiskReadout` publishes `nextDaySpoilagePct` over 24 h (`:948-959`) — both share the same constant.
- [source-verified] Aeration lowers moisture and calls `clearWetClockIfDry` (`drying.ts:1228-1334`), so a dried lot leaves the wet-bin branch.

## What is broken or missing for the agent

- [source-verified] The Night pass applies a flat 24 h for wet-bin spoilage (`drying.ts:951` readout; `:336` Night uses 1 day), regardless of when in the day the lot was binned; the prompt's "per hour when a damp lot enters storage" is approximated at day granularity (G-04, low).

## How to fix

- Persist a `binnedAtTick` and use elapsed hours since binning for the first Night debit (G-04).

## Renewal (current source)

Renewed 2026-11-30 against current `src/`: WET_BIN_SPOILAGE_RATE_PER_HOUR (:273) applies per hour once resolved.
