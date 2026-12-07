# Stage 3 — Generation physics

## Stage question

Does wind settlement use `capacityKw × performanceRatio × 8760 × windMultiplier` while `energyKwhForDay` remains the solar helper (not credited for wind), with integer kWh/cents, condition derating and no caller-supplied kWh?

## Gate verdicts

| Gate | Verdict | Evidence class | Note |
|---|---|---|---|
| Exposed | Pass | source-verified | `settle_energy_contracts` registered once. |
| Reachable | Pass | source-verified | Needs a wind site. |
| Executed | Pass | source-verified | Tool computes season wind then calls the engine. |
| Effective | Pass | source-verified | kWh and revenue written from the wind branch. |
| Observable | Pass | source-verified | `kwhGenerated`, `windMultiplier`, `lastSettledWindMultiplier`. |
| Settled & durable | Pass | source-verified | Wind multiplier persisted and invariant-bounded (WI-R3). |
| Repeatable | Pass | source-verified | Once per year. |

## Evidence matrix

| Claim | Exact location | Evidence class | Verdict |
|---|---|---|---|
| Wind branch formula | `#settleEnergyContracts` line 811 | source-verified | `capacityKw * performanceRatio * 8760 * seasonWindMultiplier`. |
| Solar helper not used for wind | lines 809-812 ternary | source-verified | `energyKwhForDay` only on the solar branch. |
| Multiplier bounded 0..2 at settlement | lines 793-796 | source-verified | Clamp. |
| Resource multiplier curve 0.4..1.6 | `#windResourceMultiplier` 146-149; reference 6 m/s line 143 | source-verified | `clamp(meanWind / 6, 0.4, 1.6)`. |
| Season mean from daily wind | `#windSeasonMeanMs` 152-165 | source-verified | Tolerant of missing readings; defaults to 6. |
| Condition derates | line 808, 813 | source-verified | `Math.round(resourceKwh * conditionFactor)`. |
| Integer kWh/cents | 813, 824-838 | source-verified | Confirmed. |
| No caller kWh | tool passes only engine weather; export handler ignores `exportKwh` | source-verified | diversification.ts 107-109. |

## Trace

`settle_energy_contracts` → `regimeWeatherForDay` per day → `windSeasonMeanMs(365, day => weather.windMs)` → `windResourceMultiplier(mean)` → `settleEnergyContracts(..., {windMultiplier})` → clamp 0..2 → per site: capacity × PR × 8760 × multiplier × condition → round → split → ledger → persist `lastSettledWindMultiplier`.

## Source-verified specifics and gaps

- The wind branch is genuinely distinct from the solar day helper (source-verified), matching the prompt.
- WI-R3 holds: the multiplier is persisted and `assertDiversifiedState` bounds it to 0..2 (`invariants-extra.ts` lines 284-287).
- No defect found in the per-kWh wind math. The regime observability caveat is stage 4.
