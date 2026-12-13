# Stage 6 — Field quality and NAV

Question: change one zone's quality; does field quality and total NAV move by the correctly weighted amount in the same seeded run?

## Source chain

1. Zone cells close to `qDay` at Night (`closeNightChunks`, `grid-tick.ts:1040-1055`).
2. `qDayRollup` produces `byZone` and the acres-weighted `field`.
3. `GridQualityField` stores both (`grid-tick.ts:1355-1362`).
4. `zoneCropValues` prices each zone stand by its `qDayByZone` factor and acres (`realism/zone-nav.ts`).
5. `cropAssetValues` (`scoring.ts:1490-1520`) sums those into NAV; `scoreFarmRun` publishes both holding and forced bases.
6. Separately, `gridQualityFactorFor` applies the field (or zone) qDay at harvest (`crop-completion-harvest.ts:426-440`).

## Expected weighting

A zone of acres `a` with quality `q` contributes `q × valuePerAcre × a` to crop NAV (rounded per zone). Changing one zone's quality by Δ changes NAV by roughly `Δ × valuePerAcre × a`, independent of other zones. The field mean moves by `Δ × a / totalZoneAcres`.

## What is broken

- The change can only come from a grid-closed `qDay`. An agent fertilizer/spray application does not reach the grid rasters (see the burn-threshold and partial-coverage audits), so the agent cannot cause this NAV move through nutrient or spray damage.
- Unworked cells at quality 1 dilute any within-zone damage (stage 3), so the realized NAV move is smaller than a worked-area-only rollup would give.

## Assessment

The rollup-to-NAV math is correctly weighted and live; its quality input is only partly reachable.

Runtime behavior: **not re-probed**.
