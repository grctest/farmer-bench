# Gate 7 - Recoverable at real cost

Verdict: **Functional.** Replant, re-hand-pick, re-cool, sort, diversion and disposal are reachable and charged; none restores full value for free.

Audit identity: seed 1, standard ruleset, 365-day horizon, full observability,
herd livestock detail, baseline perturbation, standard difficulty, pragmatist
stance. No runtime probe was run.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action and schema | `plant_field` (replant), `harvest_field`, `manage_storage`, `sell_direct`/diversion, disposal |
| Registration and availability predicate | crop tools `M/A/E` |
| Handler | `crop-completion.ts`; `storage.ts` produce holding; `value-added-processing.ts#disposeExpiredFinishedGood` |
| Engine mutation | stand replacement; holding readings and loss; lot removal on disposal |
| Scheduler/Night caller | scheduler; Night holding |
| Persisted state | stand, lot, ledger |
| Observation/alert | replant advice; holding notices |
| Recovery action | see tools |
| Buyer/disposal gate | produce grades; disposal cost |
| Ledger/NAV settlement | seed/labour on replant, disposal cost; NAV |
| Source symbols | `timing-curves.ts#replantTriggered`; `crop-quality.ts#produceHoldingLoss`; `postharvest.ts#disposeExpiredGradedLot` |
| Evidence class | source-verified |

| Recovery | Reachable | Cost | Bounded | Residual |
|---|---|---|---|---|
| Replant | Yes (failed/thin stand) | Seed + inputs | Yes | Lost season |
| Re-hand-pick | Yes | 12,000c/ac hand labour | Yes | Existing bruise/frost |
| Re-cool / correct holding | Yes | Handled at Night; fan/electricity in the holding profile | Per pass | Prior chilling share is kept |
| Sort and divert | Yes | Labour | Yes | Rejected fraction |
| Disposal | Yes | `LOT_DISPOSAL_COST_CENTS` | Yes | Full value loss |

Chilling is irreversible in the model: `advanceStoredCropQuality` keeps `max(prior, outcome.chillingPct)` and the bruise floor, so re-cooling stops further injury but does not clear it.
