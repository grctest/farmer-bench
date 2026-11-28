# Weather–livestock-sale-logistics farmer — audit index (re-run)

## Scope and evidence basis

Re-run of prompt 29 against current source at commit `b22a8a34`. Narrow lens: heavy rain and extreme heat cause missed processor pickups, delaying and discounting animal sales. Ration, breeding, health programmes and crop marketing are out of scope.

**Evidence labels**

- `source-verified` — checked by direct read of current `src/farmbench/...` symbol and line.
- `committed-artifact` — checked against `lat.md` remediation docs or `docs/reference/scripted-year-baseline.json`.
- `runtime-probed` — fixed-seed dispatcher/lifecycle probe executed. **None re-executed in this re-run**; no live model provider invoked.

## Verdict

The sale-logistics loop is **live and consequential**: weather drives missed pickups, forced misses post a graded discount and reschedule the receivable, `sellLivestockProduct` mutates inventory and settles cash, and the agent now gets a **forward-looking** pickup risk from the forecast. The dominant residual is that `get_herd_status` duplicates three derivations with divergent formulas (dump share, predation band, drought factor).

**Current open finding count: 3** (1 MEDIUM, 2 LOW). See `findings-and-fixes.md`.

## Stage map

| Stage | Document | Bottom line |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Forward pickup risk now published from next-day forecast. Works. |
| 2. Pickup outcome | [stage-2-pickup-outcome.md](stage-2-pickup-outcome.md) | Rain/heat reach `processorPickupOutcome`; severe weather forces a miss. Works. |
| 3. Delays | [stage-3-delays.md](stage-3-delays.md) | Misses reschedule +3 days with reduced receivable; no pre-emptive move. |
| 4. Discounts | [stage-4-discounts.md](stage-4-discounts.md) | Graded weather penalty applied to amount at miss. Works. |
| 5. Sale execution | [stage-5-sale-execution.md](stage-5-sale-execution.md) | `sellLivestockProduct` exposed and settled. Works. |
| 6. Observation | [stage-6-observation.md](stage-6-observation.md) | Forward risk fixed; two projections still disagree. |
| 7. Profit | [stage-7-profit.md](stage-7-profit.md) | Committed paired lens exists. |

## Previously reported, now fixed

- **No forward-looking pickup risk reached the agent (was HIGH).** `foundation.ts:243-262` now computes `processorPickupRisk` from `dailyWeather(seed, nextProcessorPickup.dueDay)` with rain/heat severity and forced-miss thresholds. `source-verified`.
- **`processorPickupRisk` was historical and mislabeled (was MEDIUM).** Replaced by the forward forecast signal above; `pickupMisses` is still published separately as a count (`foundation.ts:429`). `source-verified`.

Ranked findings and exact fixes: [findings-and-fixes.md](findings-and-fixes.md).
