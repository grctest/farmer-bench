# Stage 4 — Night writer

**Verdict: Functional — the ledger posts one loss and regrades the lot.**

## Design intent

`lat.md/finance.md#Night settlement` promises nightly posting; `lat.md/crops.md#Yield and harvest` covers shrink and grade.

## What works

- [source-verified] The market Night pass calls `grainNightShrinkLoss` once per lot with `stagedOutdoor` and `storageSensitive`, debits `quantity = max(0, lot.quantity - loss - heatingLossBu)`, reprices `valueCents`, and regrades via `grainGradeAfterAging` + `settlementGradeAfterStorage` (`market-system.ts:419-469`).
- [source-verified] `grainNightShrinkLoss` also handles root-weight units, oilseed lb conversions and the `storage_sensitive` multiplier through one canonical helper (`drying.ts:374-405`).
- [runtime-probed] A staged 10,000 bu lot returned a one-night loss of **10 bu** and `mixingShare: 0` from the current helper.

## What is broken or missing for the agent

- [source-verified] The posted loss is correct for the *default* exposure curve but understates an uncovered/vermin-cut pile by ~2.1× because of G-01; the ledger and the published multipliers disagree.

## How to fix

- Fix G-01 first, then assert the posted loss equals `openAirExposureLossBu(..., coverMultiplier, verminMultiplier)` in a nightly invariant (`G-01`).

## Renewal (current source)

Renewed 2026-11-30 against current `src/`: grainNightShrinkLoss (:376) posts once via market-system.ts:445; no change this pass.
