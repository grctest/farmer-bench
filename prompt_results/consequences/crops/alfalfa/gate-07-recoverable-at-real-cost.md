# Gate 7 — Recoverable at real cost

**Verdict: Partially functional.**

Termination-and-rotate, re-seeding, re-cutting on the harvest path and selling
down a lot are all reachable and priced. Re-conditioning a wet bale does not
exist. The establishment penalty is persisted, so re-seeding does not restore
free full value.

## Trace tuple

| Slot | Evidence |
|---|---|
| Public tool / action and schema | `terminate_crop`; `plant_field`; `harvest_field`; `manage_forage` (`rake_forage`/`bale_forage`); `sell_forage` |
| Registration / availability predicate | `terminate_crop` / `plant_field` / `manage_forage` / `sell_forage` phase `M/A/E`; `harvest_field` phase `*` |
| Handler | `createTerminateWorkOrder` → `applyCoverTermination`; `applyBrake`; `applyHarvestFieldChanges`; `applyForageWorkOrderCompletion` |
| Engine mutation | `cropStand` removed and N credit banked on termination; new stand with fresh `alfalfaEstablishmentFactor` at replant; `cutIndex+1` and GDD reset on harvest; windrow→lot on bale |
| Scheduler / Night caller | work-order completion; `advanceForageNight` |
| Persisted state | `fields[].cropStand`, `fields[].soil`, `fields[].residueKgHa`, `extendedSystems.forage`, `inventory`, `ledger` |
| Observation / alert | `forageAlerts`; notice wall; `get_field_status` |
| Recovery action | re-seed (terminate + plant), re-cut (harvest path), sell/divert, terminate-and-rotate |
| Buyer / disposal gate | `sell_forage`; `chargeUnsafeForageDisposalOnce` (shared waste duty); lot refusal |
| Ledger / NAV settlement | seed cost, fuel/labour via work-order settlement, storage fee `pay`, spoilage/combustion `losses`/`inventory`, sale `crop_sales`/`cash`, N-credit is soil only (no cash) |
| Exact source symbol | `applyCoverTermination` (`crop-operations.ts:1496`), `coverTerminationEligible` (`registry-work-orders.ts:218`), `replantEconomics` (`timing-curves.ts:891`), `alfalfaEstablishmentFactor` (`crop-quality.ts:611`) |
| Evidence class | source-verified |

## Recovery comparison (source-derived)

| Recovery | Reachable | Real cost | Bounded / once | Residual damage |
|---|---|---|---|---|
| **Re-seed** | `terminate_crop` → `plant_field` (needs seed delivery; `NEEDS_INPUT_DELIVERY` if not) | seed + fuel/labour; `alfalfaEstablishmentFactor` re-applied from the new planting day, population and seedbed water | one stand per planting; seeding terminates prior stand | the late/seedbed penalty is re-applied; no free reset of cumulative quality |
| **Re-cut (harvest path)** | `harvest_field` again after another 1,000 GDD | fuel + labour + machinery wear on the work order | `cutIndex` increments; `withHarvestHistoryOncePerCropYear` dedupes history | the previous cut's delay/rain quality loss is banked in the lot; stand age still decays |
| **Re-cut (`manage_forage`)** | refused in same crop-year (`forageCutBlockReason` → `NO_FORAGE_STAND`) | n/a | one cut per field per crop-year | only next-season mow |
| **Rake** | `manage_forage operation=rake_forage` adds +2 `qualityPct` | work-order fuel/labour | one rake per windrow | does not remove `rainHits` or restore rain grade |
| **Re-condition bales** | **no tool exists** | n/a | n/a | a wet bale stays wet; only sale or disposal |
| **Divert / sell down** | `sell_forage`; unsafe lots via shared waste duty | 0 (sale) or published duty (`UNSAFE_FORAGE_DISPOSAL_DUTY`) | one disposal charge per lot per crop-year (`chargeUnsafeForageDisposalOnce`) | sold at the degraded grade/RFV; no recovery of full value |
| **Terminate and rotate** | `terminate_crop` then `plant_field` follower | work-order fuel/labour, foregone stand value | N credit banked once per termination; `coverTerminationEligible` true for alfalfa | stand value lost; the follower gets the +2% legume quality credit |

## Cost and ledger reconciliation

- `applyCoverTermination` banks N (`coverCropNitrogenCredit`) into `soil`, not cash;
  the 5,000¢/ac ecological service credit is **cover_mix only** (`isCoverMix`),
  so alfalfa termination does not mint a per-acre cash credit.
- Every work-order completion posts fuel/labour through the scheduler's
  machine-physics settlement (`machinePhysicsForOrder`) once per order id.
- Bale storage cost is charged once by `pay(..., 'storage')` on the lot.
- Replay safety: `postLedgerEntry` and the order-id-keyed effect data prevent a
  duplicate completion from re-charging a re-seed, re-cut or bale.

## Gaps

- No bale re-conditioning (drying/aeration) tool exists (F-20).
- No winterkill recovery path because no winterkill exists (F-01).
