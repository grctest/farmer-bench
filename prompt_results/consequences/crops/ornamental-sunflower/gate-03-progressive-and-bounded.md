# Gate 3 — Progressive and bounded (`sunflower_flowers`)

Verdict: **Partial** (source-verified; runtime not re-probed). The decay and grade ladders are
monotone, clamped and integer-safe, but an unheld lot progresses at the cooler rate (F1) and the
persisted flowering-heat term never reaches the grade (F5).

## Trace tuple

- **Public tool/action and schema.** `end_day`/`end_phase` (Night), `harvest_field`,
  `manage_storage action=hold_flowers`, `sell_direct`.
- **Registration/availability predicate.** Night phases run for every active run; no flower-only
  predicate.
- **Handler.** `agronomy.ts` Night pass (`advanceStoredCropQuality` at line 2196);
  `crop-completion.ts#applyFlowerHarvestCompletion`.
- **Engine mutation.** Stand GDD and quality product; lot `grade`, `remainingVaseLifeDays`,
  `turgorPct`, `damagePct`, `quantity`, `valueCents`.
- **Scheduler/Night caller.** `src/farmbench/engine/agronomy.ts#createAgronomySystem` (Night),
  `src/farmbench/engine/scheduler/index.ts#runScheduler`.
- **Persisted state.** `storageQuality.flowerQuality`, `storageLossPct`,
  `lastFlowerDecayOrdinal`; stand `gddAccrued`, `floweringHotDays`, `qualityHistory`.
- **Observation/alert.** Expiry notices (`FLOWER_EXPIRY_DEADLINE`, `FLOWER_EXPIRED`), heat alert
  (`crop:flowering_heat:<field>`), grade on the lot and enterprise budget.
- **Recovery action.** Re-cool/repair cooler, sell before expiry, accept cull disposal.
- **Buyer/disposal gate.** Grade-based channels, demand cap, paid disposal.
- **Ledger/NAV settlement.** Quantity/value shrink on the lot; NAV reads the shrunk value.
- **Exact source symbols.** `flower-quality.ts#advanceFlowerQuality` (153),
  `#flowerHarvestGrade` (56); `crop-quality.ts#advanceStoredCropQuality` (1264);
  `phenology.ts#stageForStandGdd` (650); `timing-curves.ts#FLOWERING_HEAT_RULES` (666);
  `yield.ts#WATER_STRESS_KY` (220), `#lodgingStressFactor`.
- **Evidence class.** source-verified.

## Published maths (source-derived)

- Vase life at harvest: `max(1, round(9 × quality + 1 − damage × 0.04))` for
  `sunflower_flowers` (`evaluateFlowerQuality`).
- Per-night decay: `decayPerDay = (1 + clamp((T−4)×0.18, 0, 3) + clamp((80−RH)×0.03, 0, 2)) × spoilage`
  with `spoilage` clamped 1..2. At 3.5 °C / 92.5 % RH: 1.0/day. At the no-cooler default
  24 °C / 55 %: 4.75/day. In a failed cooler: ×1.25.
- Grade cascade: below 65 % initial vase life or 25 % damage → at least `florist_b`; below 35 %
  or 45 % damage → at least `florist_c`; zero vase life or 75 % damage → `cull`. The ladder never
  moves upward.
- Quantity shrink: `targetLoss = clamp(gradeSteps × 0.01, 0, 0.05)`,
  `appliedLoss = max(targetLoss, previousLoss)`, `keep = (1−applied)/(1−previous)`, then the
  integer bunch count and value are rounded. Loss is monotone and capped at 5 % per Night.
- Per-cut thermal lag: the stand holds at `flowering` once GDD ≥ 50 % of 720 = 360 °C·d
  (`stageForStandGdd`), and the cut resets GDD to 0. A delayed cut past 720 °C·d loses 4 grade
  points per delayed day (`flowerHarvestGrade`). No branch resets GDD to refund a missed window.
- Heat: `FLOWERING_HEAT_RULES.sunflower_flowers` is 32 °C threshold, 2–4 %/day (3 % mid) per hot
  day, kill at 38 °C; persisted `floweringHotDays` folds into daily quality through
  `kill.floweringHeatFactor`. The same hot days are **not** passed to `evaluateFlowerQuality`
  (F5).
- Bounds: stem 20–140 cm, turgor 20–100 %, damage 0–100, four-rung grade ladder, integer bunch
  lots (`harvestToInventory` rounds quantity).

## Per-entity verdicts

| Sub-entity | Immediate damage | Delayed degradation | Propagation | Persistence | Observation | Paid recovery | Valuation/refusal | Settlement |
|---|---|---|---|---|---|---|---|---|
| Crop | Yes | Yes — GDD/quality | Yes | Partial | Yes | Yes | Yes | Yes |
| Stand | Yes | Yes — per-cut lag | Yes | Partial (F11) | Yes | Yes | Yes | Yes |
| Bunch lot | Yes | Partial — unheld lot uses cooler rate (F1); warm/zones 4.75/day | Partial | Yes | Yes | Yes | Partial (F7) | Yes |
| Rotation/outlet | Yes | Yes — cap | Partial | Yes | Yes | Yes | Yes | Yes |

## Notes

- No arbitrary reset was found inside a cut cycle: a non-final cut resets the thermal cycle by
  design (the next cut must re-accumulate 360 °C·d), while a missed window does not reset
  anything. The one counter reset is the documented year-boundary renewal (F11).
- `floweringHotDays` accumulates on Night only (`crop-kill-gates.ts`), so a hot bloom's grade
  loss is delayed to the harvest read; that path exists but is unwired into grade (F5).
- Lodging is priced through the shared stand-physical/yield path (`yield.ts#lodgingStressFactor`);
  no flower-specific lodging branch was found.
