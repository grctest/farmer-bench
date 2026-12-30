# Gate 7 — Recoverable at real cost

Re-verified against the current checkout on the audit date. **Verdict: Partially functional (source-verified).**

Replant (on a failed stand), fungicide spray, drying/aeration and disposal are
reachable and charged through the ledger. The population-thinning replant
recommendation path is missing for sunflower.

## Trace tuple

| Link | Evidence |
|---|---|
| Public tool/action & schema | `plant_field` with `replant:true`, `spray_field`, `manage_storage` (`dry_batch`, `aerate`, `set_drying_temp`), `harvest_field`, `terminate_crop`. |
| Registration & availability predicate | `registry-work-order-planting.ts`; `registry-work-order-spray.ts`; `storage.ts`. |
| Handler | `registry-work-order-planting.ts:873-922` (REPLANT_REQUIRED → `replantEconomics`), `registry/storage.ts#storageToolEntries`, `drying.ts#dryBatch`/`#aerateGrainLot`. |
| Engine mutation | `applyPlantCompletion` clears the old stand and creates a new one; `drying.ts` mutates lot moisture and charges fuel/fee; `postLedgerEntry`. |
| Scheduler / Night caller | `scheduler/work-orders.ts`; `market-system.ts` shrink; `tick.ts`. |
| Persisted state | New `cropStand` (same year, `plantingDay` updated, `seedQuality` reduced by `failedStandRisk`), lot `moisturePct`, ledger postings, `dryingBatches`. |
| Observation / alert | `REPLANT_REQUIRED` data with `replantEconomics`; `get_replant_advice`; `crop:frost`; `crop:head_rot`. |
| Recovery action | Replant, spray, dry, aerate, dispose. |
| Buyer / disposal gate | Refused/damaged lots route to `disposeRefusedLot`; sale gates. |
| Ledger / NAV | Seed, fuel, labour, drying fee and disposals post once through `postLedgerEntry` (with once keys for drying batches); NAV follows cash + inventory. |
| Source symbols | `timing-curves.ts#replantEconomics`, `#replantFeasibleForDay`, `#replantTriggered`, `#REPLANT_TRIGGERS`; `crop-completion.ts:947-960` (`frostStandFailed` reduces `planterPopulationFactor`); `drying.ts#dryBatch`, `#aerateGrainLot`; `storage.ts#store_grain`. |
| Evidence class | source-verified |

## Bounded, once-only recovery

- **Replant.** `plant_field` on a `failed` stand without `replant:true`
  returns `REPLANT_REQUIRED` with `replantEconomics`; with `replant:true` it
  clears the stand and creates a new one. `failedStandRisk` persists in the
  planting effect and reduces `planterPopulationFactor` at completion
  (`crop-completion.ts:955`), so the recovery is paid (seed, fuel, loss of the
  season) and residual risk is kept.
- **Spray.** `spray_field` creates a work order; the completed spray is read at
  harvest by `sclerotiniaHarvestSettlement` (fungicide inside the flowering
  window reduces loss by the 0.6 treatment efficacy). Timing outside the
  window does not count.
- **Drying.** `dry_batch` charges the catalog fee/fuel and shrinks the lot
  (`drying.ts`, with batch once keys); aeration is capped at 24 fan-hours per
  day per lot and charged at 120 c/h.
- **Disposal.** `terminate_crop`, `disposeRefusedLot` remove the lot without
  minting value.

## Gap

- `REPLANT_TRIGGERS` has no `sunflower` entry, so a thin (not dead) stand
  cannot become `replantRecommended`; `get_replant_advice` returns
  `replantRecommended: false` for sunflower. The replant economics/path is
  still reachable only through a failed stand. Finding F4.
