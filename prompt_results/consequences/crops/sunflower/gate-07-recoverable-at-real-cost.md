# Gate 7 — Recoverable at real cost (sunflower)

Run identity: seed `1`, ruleset `standard`, opening `baseline`, observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365-day horizon.

Required proof: *replant, spray, drying/aeration and disposal are reachable, bounded and charged once with residual damage.*

**Verdict: PARTIAL (source-verified).** Replant, protectant spray, aeration and disposal are reachable and charged once. Mechanical drying is not reachable for a pounds-denominated sunflower lot (F1), even though the spot-sale rejection names it as the remedy.

| Trace field | Record |
|---|---|
| Public tool/action and schema | `get_replant_advice`; `plant_field` with `replant`; `spray_field`; `manage_storage action=aerate` / `dry_batch`; `donate`; `sell_direct` (`oil_crush`); `harvest_field`. |
| Registration and availability predicate | replant through planting tool (`*`); spray `M/A/E`; storage `M/A/E`; donate `M/A/E`. |
| Handler | `registry-work-order-planting.ts#createPlantingWorkOrder`, `registry/storage.ts#storageToolEntries`, `registry/community.ts#donate`. |
| Engine mutation | Replant: `applyPlantCompletion` overwrites the failed stand and consumes seed. Spray: `applySprayWorkOrder` + label gates. Aeration: `drying.ts#aerateGrainLot` moves moisture toward equilibrium and writes `storageQuality.moisturePct`. Disposal: inventory consumption + standing neutralisation. |
| Scheduler/Night caller | `scheduler/index.ts` seed settlement (`seedSettled`); Night storage pass. |
| Persisted state | new stand, order `seedSettled`, lot moisture/grade after aeration, inventory after sale/donation, ledger. |
| Observation/alert | `REPLANT_REQUIRED` with `replantEconomics`; `crop:replant:*`; aeration/fan readouts; storage status. |
| Recovery action | See verdict table. |
| Buyer/disposal gate | donation preconditions and daily cap; direct/crush channel capacities; grade/moisture gates. |
| Ledger/NAV settlement | Replant seed debit (again), spray chemical/fuel, aeration `utilities`, donation neutralises NAV (no credit), sale cash/crop_sales. |
| Exact source symbols | `registry-work-order-planting.ts` replant gate (~841–885), `timing-curves.ts#replantEconomics`; `storage.ts#dryBatch` (1151, `NON_GRAIN_LOT` at 1183), `#aerateStorage` (1705); `drying.ts#dryGrainLot` (788, bushel-only), `#aerateGrainLot` (2138); `crop-completion-harvest.ts#harvestPollinationValueFactor`; `scheduler/index.ts` seed once-key (1440–1500); `apiary-booking-fee.ts#pollinationDepositOnceKey`, `#pollinationSettlementOnceKey`; `specialty-contracts.ts#clampSpecialtyDiscountCents`. |
| Evidence class | source-verified. |

Recovery verdicts:

| Recovery | Reachable | Bounded / once | Residual damage | Verdict |
|---|---|---|---|---|
| Replant a failed stand | Yes: `plant_field replant:true` after `get_replant_advice` | Seed posts once behind `seedSettled`; the order id owns the posting | The failed season stays in field history (rotation interval/consecutive penalty), and the new stand pays full seed, fuel and labour again | Live |
| Sclerotinia protectant | Yes inside the flowering window; the harvest settlement reads `CROP_SPRAY_WINDOWS.dry_bean` ±7/+10 days. The fungicide label is `bloomRestricted`, so with colonies foraging at bloom a strict run refuses the pass and a standard run books it as a violation with an efficacy cut; spraying in the 7 days before bloom is the clean route. | One efficacy share (0.6) applied to the untreated loss; grade cap remains | Pressure ≥0.55 still caps grade at sample even when sprayed (`sclerotiniaTimingGrade` returns US No. 2 only above 0.6) | Live, but the window has no sunflower alert (F5) |
| Aeration | Yes for `lb` lots (`aerateGrainLot` has no unit gate) | Fan-hours charged to `utilities`; moisture only approaches air equilibrium; wet clock clears only when dry | Cannot reach below the air equilibrium; no removal of mycotoxin or grade damage | Live, bounded |
| Mechanical drying | **No**: `dryBatch` returns `NON_GRAIN_LOT` for `unit !== 'bu'`, and the Night dryer calls the same bushel-only `dryGrainLot` | n/a | Wet-holding, heating, grade ceiling and spot rejection persist | **Gap (F1)** |
| Disposal / alternate outlet | Yes: `donate` (sound unsellable lots; standing neutralised in NAV so a gift books no NAV credit), `oil_crush` direct channel for sunflower in pounds, other direct channels | Daily intake/capacity caps; book value consumed | Donation returns no cash; crush pays a 4% premium quote, not full value | Live |
| Hive cost / pollination | Yes: establish colonies (catalog-gated `hive_value_cents`) or rent through a pollination contract with a 25% booking deposit and once-keyed final settlement | Deposit, refund and settlement each once | Colony health/placement still bound the service | Live |

Residual-damage rule: no recovery erases the persisted stand history, lot grade, storage loss or refusal reason. Aeration clears only the wet clock when the moisture is genuinely safe; replant does not clear the prior season's rotation record; spray does not clear the head-rot pressure that already capped the grade.
