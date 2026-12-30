# Gate 7 — Recoverable at real cost

## Scope

Replant, re-scheduled harvest, scoped lifter, careful re-lift, clamp protection, sorting and feed diversion must be reachable, bounded and charged once without restoring full value for free.

## Trace tuple

| Recovery action | Public call | Cost / charge | Bounded once? | Residual damage kept? | Live caller | Evidence |
|---|---|---|---|---|---|---|
| Replant a failed / crusted / frost-killed stand | `plant_field` with `replant:true` after `REPLANT_REQUIRED` | New seed purchase at `buy_inputs`; `replantEconomics` quotes expected net; `plantingFitness` recomputed | One new order; the failed stand is replaced by the new stand | Failed stand's `deathCause`/loss is gone from the stand, but the field history is unchanged (nothing was written); no free yield restoration beyond a new planting | `registry-work-order-planting.ts:883-915`; `crop-completion.ts#applyPlantCompletion` | `source-verified` |
| Terminate a failed/unwanted sugar-beet stand | `terminate_crop` (`fieldId`) | Order/machine cost if dispatched; no direct ledger | Yes (removes `cropStand`) | Soil/crop history stays; no cash refund | `field-work.ts:585`; `crop-completion.ts:1783` | `source-verified` |
| Re-scope to the correct lifter | `configure_machine` (header) or `buy_machine` (`beet_defoliator_lifter`, 42-day lead) | Machine purchase/lease; fuel at activation | Yes | Prior wrong-scope rejection leaves no field damage | `registry-work-order-harvest.ts`; `machine-capability.ts` | `source-verified` |
| Timely/early harvest inside Sep 20–Nov 15 | `harvest_field` (with `frostOverride` if gated) | Fuel/operator; frost override prices `qualityRisk` 0.15–0.40 (not free) | One completion per order; a duplicate is idempotent at harvest summary | Frost risk applied to lot value; no free clean grade | `harvest-gates.ts#harvestFrostOutcome`; `crop-completion-harvest.ts:1385` | `source-verified` |
| Paid clamp protection | `manage_storage action:protect_clamp` (`lotId`) | 1,200 c (`PROTECT_CLAMP_COST_CENTS`), debited `storage` / credited `cash` once; second call `PRECONDITION_FAILED` | Yes (already-protected guard) | `storability` +0.1 capped 0.95, `clampCondition:'protected'`; existing `storageLossPct` and lost sugar/tare are NOT restored | `storage.ts#protectClampPaid` → `crop-quality.ts#protectClampLot` | `source-verified` |
| Configure root-store readings | `configure_root_store` | Free (owner time not posted) | n/a (records temp/RH) | Does not protect, cool or restore a lot; used for advisories only | `storage.ts:3487` | `source-verified` |
| Sort / wash / grade | `process_harvest_lot` | Labour + energy (e.g. `grader_sizer` 0.4 min/kg + 1 c/kg), 4 % trim | One pass (`ALREADY_GRADED`) | **Fails the no-free-restoration rule:** it regrades a sample/frozen lot to `A`, adds 10–22 % and drops the storageQuality dock (F-01). No sugar/tare restoration should be allowed. | `postharvest.ts#processHarvestLot` | `source-verified` |
| Feed / donation diversion | `donate` (`product`, `quantity`, `lotId`, `neighbourId`) | No cash; standing change; donation NAV-neutralised | One transfer per lot/day; `DUPLICATE_DONATION` guard | Lot retired; no saleable lot remains; no safety gate for sugar beet (F-08) | `community.ts#donate` | `source-verified` |
| Re-lift / careful re-lift | **Not modelled.** No `beet_defoliator`/re-lift operation; harvest completion is one-shot | n/a | n/a | n/a | absence in `WORK_ORDER_OPERATIONS` | `source-verified` |
| Next-season plow | `start_work_order operation:'till'` | Fuel/machine/operator; clears `plowRequiredNext` for the current crop year only | Yes (one clearing till) | Removes the `PLOW_REQUIRED` block and 0.85 legacy penalty; does not restore lost yield | `crop-operations.ts:2047-2060` | `source-verified` |

## Recovery cost arithmetic (source-derived)

- Clamp protection: 1,200 c flat per call, one call allowed per lot; raises `storability` by 0.1 (e.g. 0.92 → 0.95) and changes monthly multiplier to 1. It cannot undo `storageLossPct` or lost sugar/tare because those fields are monotone.
- Donation: zero cash, no NAV credit (donated portion neutralised); consumes quantity once.
- Replant: pays a second seed bill and a new full season; the original planting cost is sunk.
- Post-harvest line: e.g. `grader_sizer` charges 0.4 min/kg labour + 1 c/kg energy, trims 4 % of mass, and (as implemented) adds a 22 % value premium and resets grade to `A` — a net value restoration, contrary to the contract (F-01).

## Verdict

Partial. The paid clamp path, replant, termination, scoped lifter, plow and donation are reachable, bounded once and charged. There is no defoliation reschedule or re-lift. The post-harvest "recovery" path actively restores value instead of preserving residual damage (F-01). Evidence: `source-verified`; no probe.
