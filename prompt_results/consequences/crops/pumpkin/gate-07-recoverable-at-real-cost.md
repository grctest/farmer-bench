# Gate 7 — Recoverable at real cost (pumpkin)

Verdict: **Partially functional** (source-verified; not re-probed).

Replant and post-harvest sorting are real paid recoveries with bounded, once-only effects and residual damage. But "re-cool" is a free caller reading, no frost-salvage or re-hand-pick action exists, and the hand-harvest cost that recovery should carry can be skipped.

## Trace tuple

| Element | Record |
|---|---|
| Public tool/action and schema | `plant_field` (replant), `terminate_crop`, `hold_produce` (re-record conditions), `process_harvest_lot`, `donate`, `sell_direct` (forced-sale disposal), `manage_harvest action=crew`, `settle_specialty_contract`. |
| Registration/availability predicate | Phase-only; `terminate_crop` M/A/E, `hold_produce` M/A/E, `process_harvest_lot` via value-added/field-work group, `donate` M/A/E. |
| Handler | Planting handler (replant guard), terminate handler, storage handlers, post-harvest line handler, community donation handler. |
| Engine mutation | `engine/crop-completion.ts#applyPlantCompletion` replaces a failed stand; `engine/crop-quality.ts#advanceStoredCropQuality` keeps `storageLossPct` monotone; `engine/postharvest.ts#processHarvestLot` caps grade from loss/bruise/chill; `engine/food-safety.ts#disposeRefusedLot` posts the disposal once. |
| Scheduler/Night caller | Scheduler completion; Night agronomy holding pass; Night post-harvest ageing (`advancePostharvestNight`). |
| Persisted state | New stand after replant; lot `storageLossPct`, `chillingPct`, `gradedShelfLifeDays`, `gradedSpoiled`; `ledger`; `foodBankIntake`. |
| Observation/alert | Replant advice (`get_replant_advice`), storage slice, post-harvest graded-life notices, donation standing. |
| Recovery action | See cost table. |
| Buyer/disposal gate | `gradedLotSaleGate` blocks expired graded lots; forced-sale disposal at `sell_direct`; donation intake cap. |
| Ledger/NAV settlement | Seed and replant costs debit cash; post-harvest premium debits `inventory` and credits `other_income`; disposal debits `losses` and credits `cash` under a once key. |
| Exact source symbols | `engine/timing-curves.ts#replantTriggered` (559-576), `#replantEconomics` (891-951); `tools/registry-work-order-planting.ts:841-885`; `engine/crop-quality.ts#protectClampLot` (2557-2582); `engine/postharvest.ts#processHarvestLot` (500-732), `#postharvestProduceGrade` (107-126); `engine/food-safety.ts#disposeRefusedLot` (739-800). |
| Evidence class | source-verified |

## Recovery comparison

| Recovery | Reachable | Cost (source) | Bounded once-only | Residual damage |
|---|---|---|---|---|
| Replant | Yes, only a failed/replant-recommended stand, before the day-155 trigger deadline | New seed + planting machine/labour; `replantEconomics` prices recovered yield against cost | The old stand is replaced; the abandoned season is sunk | Field history keeps the failed season; rotation/weed pressure remains |
| Terminate | Yes, failed stand or cover crop only | Work-order labour/fuel | Stand record removed once | History marker remains |
| Re-cool / correct holding | Yes (`hold_produce`) | **Zero cash and zero hours** | Next Night uses the new reading | `storageLossPct` and `chillingPct` floors never fall |
| Sort/grade line | Yes (`process_harvest_lot`) | Capital line + $0.30/min labour + energy | One pass per lot (`ALREADY_GRADED`); 7-day graded life | Grade capped by persisted loss; premium not grade-gated (F-11) |
| Donate | Yes for sound lots | No cash received; daily intake cap | Transfer id replay guard | Damaged book value written off |
| Disposal | Only when the lot is blocked unsound; via `sell_direct` forced sale | `lotDisposalCostCents` = max(2,500 ¢, 5 ¢/unit) capped 50,000 ¢ | `refused-lot-disposal:<lotId>` once key | Lot removed |
| Frost salvage | No dedicated action; only harvest with `frostOverride` | Normal harvest cost | Harvest completion is single-shot | Frost injury is already priced |
| Re-hand-pick | No action exists | — | — | — |
| Crew booking | Yes (`manage_harvest action=crew`) | max(45,000 ¢/day, 12,000 ¢/ac) | Per booking row, cap 8 | Bypassed by activation (F-02) |

No recovery restores full value: the lot's `storageLossPct` is monotone, the stand's `cumulativeQuality` is a product that cannot rise, and the specialty premium is the only positive adjustment.
