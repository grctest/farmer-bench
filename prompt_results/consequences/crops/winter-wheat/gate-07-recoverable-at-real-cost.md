# Gate 7 — Recoverable at real cost

**Verdict: Partially functional** (source-verified).

Replant after a failed stand, drying/aeration of a damp lot and disposal of a
refused lot are all reachable and charged once. The Feekes 10.5.1 paid
fungicide recovery is **not** reachable for winter wheat because the head
ordinal is computed in the wrong year and never matches a real head-stage spray
(F2), and there is no spray-window alert to time it (F4).

## Required trace tuple

| Element | Source-verified trace |
|---|---|
| Public tool/action and schema | `terminate_crop`, `plant_field` (replant), `spray_field`, `manage_storage` (`dry_batch`, `aerate`), `donate` / disposal. |
| Registration / availability predicate | Standard phase predicates; replant requires a cleared stand; storage actions require a lot and in-service fan/dryer. |
| Handler | `createTerminateWorkOrder`, `createPlantingWorkOrder`, `createSprayWorkOrder`, `storageToolEntries`, `community.ts` donate handler. |
| Engine mutation | `applyTerminate` clears `field.cropStand`; `applyPlantCompletion` opens a fresh stand; `applySprayCompletion` writes the spray record used at harvest; `dryGrainLot` / `aerateGrainLot` rewrite the lot; `commitDonation` retires the lot. |
| Scheduler / Night caller | `createSchedulerSystem` and `runTick`; `advanceWetHoldingClocks` / `grainNightShrinkLoss` run in the Night market path. |
| Persisted state | Cleared/replaced `field.cropStand`, `order.effectData` spray records, lot `moisturePct`/`grade`/quantity, `state.ledger.postings`, `state.finance.cashCents`. |
| Observation / alert | `get_field_status` shows a failed stand; storage aeration alert names `manage_storage`; no wheat Feekes window alert (F4). |
| Recovery action | `terminate_crop` + `plant_field`; `spray_field` (protection not credited, F2); `manage_storage` dry/aerate; `donate` / disposal. |
| Buyer / disposal gate | `settledLotPriceCents` + `cropQualityRefusal` gate the sell/donate exits; donation refuses held/untraceable/unsound lots. |
| Ledger / NAV settlement | Spray product and application cost post once per order id; `dryerBatchOnceKey` and the per-lot-day fan-hour counter prevent double-charge; replant posts seed and field-work cost once; donation returns no cash and neutralises standing in NAV. |
| Exact source symbols | `engine/crop-completion.ts#applyCropWorkOrderCompletion`, `#fungicideSprayedAtHead`; `engine/drying.ts#dryGrainLot`, `#aerateGrainLot`, `#dryerBatchOnceKey`, `#AERATION_MAX_FAN_HOURS_PER_DAY`, `#aerateGrainLot`; `tools/registry/community.ts` donate; `engine/market-sale-paths.ts#settledLotPriceCents`; `engine/crop-quality.ts#cropQualityRefusal`. |
| Evidence class | source-verified. |

## Costed recovery paths (source-verified)

- **Replant** — `terminate_crop` clears the stand with no hidden state (no
  disposal fee for a failed crop); a new `plant_field` charges seed and
  field-work cost once. Residual damage (chill shortfall, compaction, seedbank)
  persists on the field.
- **Feekes head spray** — the spray itself books and costs once, and writes
  `growthStageAtApplication = 'flowering'` with an absolute `completedOrdinal`.
  However `fungicideSprayedAtHead` compares that ordinal against
  `stand.plantingYear * 365 + stand.predictedFloweringDay`, which for a
  year-0-planted wheat is a year-0 value (~238) rather than the real year-1
  flowering day. The paid protection therefore never lands (F2), so the
  recovery is bounded to "spend the cost, get no protection".
- **Drying / aeration** — `manage_storage action=dry_batch` charges fuel and a
  commercial fee behind `dryerBatchOnceKey`, conserves dry matter, caps the
  batch at `MAX_DRYER_BUSHELS_PER_CALL` (500 bu/h × 10 h = 5,000 bu) and resets
  the ageing clock. `aerate` charges an engine-owned fan rate and caps fan
  hours per lot-day at `AERATION_MAX_FAN_HOURS_PER_DAY`. Both persist.
- **Disposal / donation** — refused/held lots cannot be donated; a sound
  unsellable lot can be retired once with no cash and no NAV credit
  (`commitDonation` neutralises donated standing). Expired graded/processed
  goods route through the value-added disposal cost.

## Boundedness

Each recovery posts through a once-key or order-id guard and none mints cash.
Residual damage (sprout grade, grade decay, chill shortfall, compaction)
survives the recovery.

_Evidence identity: seed 1 (seeds 2/3 repeats), standard ruleset, full
observability, herd detail, baseline perturbation, standard difficulty,
pragmatist stance, 365/730-day horizon; evidence class source-verified._
