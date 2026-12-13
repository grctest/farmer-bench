# Verification - pumpkin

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
| Catalog identity | `pumpkin.json` | GDD 10/32/1100 (season); plant May 10-Jun 10, optimum May 15-30; harvest Oct 1-20; 25,000 lb/ac; 4c/lb; 1.5 lb/ac seed; 0.85 stand; pollination `strong`; flag `pollination_dependent` |
| Pollination | `bees.ts#CROP_POLLINATION.pumpkin` [1, strong] | range 0.85-1.15 |
| Frost injury | `crop-quality.ts#pumpkinFrostInjuryPct`, `#pumpkinFrostGradeCeiling` | 4%/night, cap 40, B >=10, C >=25 |
| Chilling | `#PUMPKIN_CHILLING_INJURY_MAX_C` 10; `#produceHoldingLoss` | explicit share capped 30% |
| Holding window | `grain-handling.json` produce profile; `#produceHoldingLoss` | window-based base 22% + bounded shares |
| Produce grades | `grade-discounts.ts#GRADE_DISCOUNTS` | `immature` 0.2, `chilled` 0.25, `rotted` 0.4 |
| Hand labour | `capacity.ts#HAND_HARVEST_LABOUR.pumpkin` | 3 crew, 8 h/ac, 12,000c/ac; live at order creation and completion |
| Contract strictness | `timing-curves.ts#CONTRACT_SALE_STRICT_CROPS` contains pumpkin; `contractSaleMode` -> `no_contract`; `settledLotPriceCents` refuses | spot/direct require a forward contract |
| Harvest fallback | `crop-completion-harvest.ts` contractFactor 0.8 | booked even for strict crops (P2) |
| Specialty contract coverage | `crop-completion.ts#hasOpenContractForCrop` reads only market contracts | specialty contract not counted (P3) |
| Failed-lot arithmetic | `specialty-contracts.ts#identityPreservedSettlementCents` on 4c/lb | zero (P1) |
| Unharvested marker | `field-history.ts#withPlantingHistoryQuality` no caller | marker unreachable (P4) |
| Drought Ky | `yield.ts#WATER_STRESS_KY` | no pumpkin key (P5) |
| Stand fraction | `crop-completion.ts#applyPlantCompletion` | canola only (P6) |
| Frost lookback weather | `dailyWeather` vs `weatherForField` | regional only (P7) |

## Arithmetic

- 25,000 lb/ac x 4c/lb = 100,000c/ac gross at the ceiling.
- Failed lot: 4c/lb - 40c < 0 -> 0; a per-bushel-equivalent discount would leave ~3.9c/lb.
- Pollination range: 1 +/- 0.15 = 0.85..1.15.

## Replay / year-boundary (source-derived, not executed)

1. Harvest lot ids are deterministic; produce batches are id-keyed and disposal keeps the high-water mark.
2. `clock.ts#advancePhase` rolls the year without clearing stand, history, seedbank, lots or ledger.
3. Holding/chilling state persists on the lot; the chilling share is monotone (max).
4. An abandoned pumpkin stand creates no lot and no cash; the marker gap (P4) is documented.

## Seeds 2 and 3

Not run. Weather-dependent claims (frost nights, holding humidity, pollination weather)
are bands, not outcomes, and need an authorized fixed-seed probe to become runtime evidence.
