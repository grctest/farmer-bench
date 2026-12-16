# Stage 5 - Fertility and yield debit

## What works (source-verified)

- `src/farmbench/engine/soil.ts#applyErosionSoilDebit` removes organic matter
  (1.5x the loss fraction, capped at the pool), mineral N, P and K (surface
  enrichment 2, capped at each pool) and returns `soilLostKgHa` plus the
  structured losses. It is called from the agronomy Night pass on the settled
  soil, so the debit reaches the persisted `SoilState` that growth reads.
- Downstream, lower N/P/K lowers `nutrientSufficiency` and organic matter
  lowers water holding and mineralisation, so yield is affected through the
  normal sufficiency path (`lat.md/crops.md#Soil`).
- The erosion loss is also persisted on the field (`erosionLossKgHa`) and feeds
  the next season's managed-field detection and the complaint signal.

## Gaps for an agent

- The debit is Night-only and its loss fraction is capped at 0.002 per night;
  over 365 nights that is a large potential cumulative removal, but the actual
  magnitude is small because `nightlySoilLossKgHa` is the annual rate / 365.
  There is no per-field ledger line or notice for the erosion debit, so the
  agent cannot see what was lost when (Medium): the only trace is the silent
  soil change plus the persisted rate.
- No nutrient-management consequence is attached: a field losing P to runoff
  is not flagged for a soil test or a reduced rate recommendation.

## Verdict

**Functional**: topsoil and nutrient loss mutate real pools and therefore
yield. It is under-observed, not cosmetic.
