# Stage 4 — Reopening

**Verdict: Trafficability genuinely follows the retained water; the work-window gate is shared.**

## Design intent

`lat.md/crops.md#Soil` names `isTrafficable` as the field-work gate; `lat.md/weather.md#Work windows` describes `assessWorkWindow` combining trafficability with smoke/lightning.

## What works

- [source-verified] `drainageTrafficabilityGain` (`tile-drainage.ts:361-373`) is `0.25 × effectiveCoefficient/design`, so a retained/controlled outlet reduces the gain proportionally (runtime 0.1625 vs 0.25).
- [source-verified] `tileReopensField` uses the persisted `field.trafficabilityGain` when present, clamped and cross-checked against the live effective coefficient (`tile-drainage.ts:380-421`), so a stale high gain cannot reopen a controlled field.
- [source-verified] The night drainage seam publishes and persists the gain (`tile-drainage.ts:737-750`); `work-windows.ts#assessWorkWindow` then emits `TRAFFICABILITY` with `install_tile`/outlet guidance, and `field-work.ts` refuses closed windows with `WORK_WINDOW_CLOSED`.

## What is broken or missing for the agent

- [source-verified] A blocked outlet without `outletControl: 'controlled'` takes the constant 0.25 coefficient derate; its trafficability gain falls to 0.0625 of design but does not progressively worsen with days blocked (D-01).
- [source-verified] The observation shows the coefficient and a trafficability verdict, but not the derived retained fraction or the number of days until reopening (D-02, low).

## How to fix

- Apply the growing blocked-retention curve from Stage 2 so the reopening delay compounds with days blocked (D-01).

## Renewal (current source)

Renewed 2026-11-30 against current `src/`: drainageTrafficabilityGain (:368) reaches work windows; no change this pass.
