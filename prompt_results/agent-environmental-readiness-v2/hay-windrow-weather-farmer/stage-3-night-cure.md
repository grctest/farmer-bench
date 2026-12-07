# Stage 3 — Night cure

Does the Night pass dry windrows on the forage stream and charge spoilage independently?

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | n/a | automatic |
| Reachable | Yes | Night labor-system hook |
| Executed | Yes | `advanceForageNight` at `labor-system.ts:502` |
| Effective | Yes | moisture falls, quality drops, lots spoil |
| Observable | Yes | notices for combustion |
| Settled | Yes | inventory and ledger updated |
| Repeatable | Yes | isolated RNG streams |

## Trace

- Night caller: `advanceForageNight` (`src/farmbench/engine/forage.ts:680`) from `src/farmbench/engine/labor-system.ts:502`.
- Curing: `advanceCuring` (`:569`) uses `dailyWeather`: `drying = max(0,(tMax+tMin)/2 - 8)*0.45 + (100-RH)*0.12`, `+9` moisture when `precipMm > 1`, quality −6 on rain (`:574`–`:588`).
- Spoilage: stored lots lose mass at `monthlyLossPct × (moisture>22 ? 1.6 : 1)/100/30` on the `forage.spoilage` stream (`:702`–`:729`).
- Combustion: wet bales draw on the separate `forage.combustion` stream; burned share is capped (`:734`–`:758`).
- Source symbols: `src/farmbench/engine/forage.ts:569`, `:680`; `src/farmbench/engine/labor-system.ts:502`.
- Evidence class: source-verified.

## Notes

Cure and spoilage are independent streams, so a wet windrow and a stored lot cannot share a draw. One flaw: the Night map skips curing on the cut day itself (`:694`–`:697`), so rain on the cut day is not applied to the windrow (Low, FB56-L2).
