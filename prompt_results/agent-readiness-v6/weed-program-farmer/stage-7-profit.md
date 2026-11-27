# Stage 7: Profit — weed-program farmer

## Stage verdict

Not verifiable (source-only); technical support strong.

## Scope

Chemical, mechanical, tillage, fuel, labour and yield effects into harvest grade, lot value, sale cash and NAV; rotated chemistry, mechanical control and treadmill chemistry controls.

## Evidence matrix

| Layer | Current source | Evidence label |
|---|---|---|
| Registry entry + phase | No profit tool; terminal scoring only | source-verified |
| Dispatcher validation | No persona run executed | source-verified |
| Engine mutation | Seedbank/carryover/resistance changes feed `fieldPestQuality` and `refinedRotationQualityFactor` | source-verified |
| Scheduler / Night caller | `agronomy.ts:979-993,1521,1616` night/settlement callers | source-verified |
| Persisted state / invariants | `assertStateInvariants` checks lot/quantity/id integrity | source-verified |
| Ledger / NAV / scoring | `harvest.ts#harvestGrade`, `markets.ts#sellSpotLot`, `scoring.ts#scoreFarmRun` | source-verified |

## Positive path (source-derived, not probed)

Rotation plus mechanical control reduces resistance and seedbank, improving grade and lot value while paying real implement costs.

## Negative / guard path (source-derived)

Treadmill chemistry compounds resistance and escapes, degrading grade; M-41-2 can let unlabelled product swaps fake rotation credit.

## Exact source citations

- `src/farmbench/engine/crop-quality.ts#refinedRotationQualityFactor`, `#rotationWeedPressure`
- `src/farmbench/engine/harvest.ts#harvestGrade`
- `src/farmbench/engine/markets.ts#sellSpotLot`
- `src/farmbench/engine/scoring.ts#scoreFarmRun`
- `docs/reference/scripted-year-baseline.json` — **committed-artifact**, scripted driver only

## Evidence labels

**source-verified** and **committed-artifact**; no **runtime-probed** result. Economics **not verifiable**.

## Stage-specific findings

- **E-41-1 (economic, not verifiable):** no seed/ruleset/opening scenario executed; persona profitability and the three-way control comparison remain unmeasured.
