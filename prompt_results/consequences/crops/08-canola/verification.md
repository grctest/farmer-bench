# Verification - canola

Audit identity: seed 1, standard ruleset, 365-day horizon (730 for year-boundary),
full observability, herd livestock detail, baseline perturbation, standard
difficulty, pragmatist stance. Seeds 2 and 3 are the repeat identity; nothing was
run.

## Explicit non-re-probed statements

- **Runtime behavior is not re-probed.** No simulator, dispatcher, work order,
  tick or CLI command was executed.
- No `bun test`, vitest, lint, typecheck, `lat check` or full check chain was run.
- No live model provider was contacted.
- No source, test, catalog, configuration or `lat.md/` file was modified.
- All claims are source-derived or committed-artifact.

## Source-derived checks

| Check | Method | Result |
|---|---|---|
| Seed rate | `canola.json` 5.5 lb/ac; `seed-populations.ts#seedRateSeedsPerAcre` x 110,000 seeds/lb | 605,000 planted seeds/ac |
| Final stand | `seedPopulationForCrop` x 0.65; `crop-completion.ts#applyPlantCompletion` canola branch | 393,250 target; yield scaled 0.65 |
| Legume N credit | `crop-zones.ts#LEGUME_N_CREDIT_LB_AC` (no canola key), `legumeNCreditForCrop` | 0 for canola |
| +2% rotation bonus | `crop-quality.ts#LEGUME_QUALITY_CREDIT_INELIGIBLE_SUCCESSORS` contains canola; `refinedRotationQualityFactor` | not paid |
| Pollination | `bees.ts#CROP_POLLINATION.canola` [0.5, fs25_boosted]; `pollinationFactor` live callers | 0.925-1.075 |
| Shatter | `canolaShatterPct` (cap 25%) + `shatterLossFactor` | both applied (K3) |
| Crusting | `crustingEmergenceLossFraction` 20-35%; `crustLossPct`; alert >=10% | live |
| Frost hardiness | `hardinessThresholdC('canola')` -5; `FROST_CROP_HARDINESS_C.canola` -5 | consistent |
| Storage | handling class oilseed, test weight 50, safe 8-10%; shrink 1.25x | live |
| Contract fallback | `CONTRACT_DISCOUNTED_CROPS` has canola; `contractSaleMode` -> spot_fallback; `hasOpenContractForCrop` reads only market contracts | 0.8 even with specialty contract (K1) |
| Drying ceiling | `maxDryingAirTempCForCrop('canola')` 60 C | catalog note 43 C not enforced (K4) |

## Arithmetic

- 60 bu/ac x 1,050c/bu = 63,000c/ac gross at the ceiling.
- 605,000 x 0.65 = 393,250 plants/ac target (matches `REPLANT_TRIGGERS.canola`).
- Pollination range: 1 +/- 0.15 x 0.5 = 0.925..1.075.

## Replay / year-boundary (source-derived, not executed)

1. Harvest lot ids are deterministic; haul receipts and dryer batches are once-keyed.
2. `clock.ts#advancePhase` rolls the year without clearing stand, history, seedbank, lots or ledger.
3. `field-history.ts` retains four seasons, so rotation pressure crosses the boundary.
4. An unharvested canola stand creates no lot and no N credit.

## Seeds 2 and 3

Not run. Weather-dependent claims (crusting, frost, shatter wet nights) are bands,
not outcomes, and need an authorized fixed-seed probe to become runtime evidence.
