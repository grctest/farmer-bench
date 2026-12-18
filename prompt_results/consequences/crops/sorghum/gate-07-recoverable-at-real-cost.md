# Gate 7 — Recoverable at real cost

> Required proof: replant, spray, drying/aeration and disposal are reachable, bounded and charged once
> with residual damage.

**Verdict: Partial.**
Run identity: seed 1, `realism_v1`, 365 days, `full`/`individual` resolved, `baseline`/`standard`/`pragmatist`. Runtime not re-probed.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action and schema | `plant_field` with `replant: true` on a failed stand; `terminate_crop`; `spray_field`; `manage_storage` (`dry_batch`, `aerate`, `bait`, `enter_bin`); `dispose_expired_finished_good` / refused-lot disposal; `repair_machine`. |
| Registration and availability predicate | `src/farmbench/tools/registry.ts#availableToolsForState`; replant only after a failed or replant-recommended stand. |
| Handler | `#createPlantingWorkOrder` (replant branch), storage handlers, spray work-order handler. |
| Engine mutation | New stand replaces the failed one; drying moves lot moisture/grade and posts fuel; aeration lowers moisture/risk; bait zeroes storage pest population and clears lot flags; disposal removes the lot. |
| Scheduler/Night caller | Work-order completion; Night dryer controller (`src/farmbench/engine/automation-effects.ts`); market-system Night shrink. |
| Persisted state | New `cropStand`, lot `moisturePct`/`grade`/`storageQuality`, `dryingBatches`, pest population, notices, ledger. |
| Observation/alert | Replant advice (`replantEconomics`), label/drying readouts, pest exposure view. |
| Recovery action | All of the above. |
| Buyer/disposal gate | Refused lots pay zero and expose one lawful disposal cost (2,500¢) through the shared refusal path. |
| Ledger/NAV settlement | Seed debit at planting; fuel/utilities debit for drying; disposal loss; each guarded by once keys (`dryerBatchOnceKey`, `postOnceKeyedLedgerEntry`, `hasLedgerOnceKey`). |
| Exact source symbols | `src/farmbench/engine/timing-curves.ts#replantEconomics`, `#replantTriggered`; `src/farmbench/engine/drying.ts#planDryerBatch`, `#recordFinishedDryingBatch`, `#dryerBatchOnceKey`; `src/farmbench/engine/storage-logistics.ts#baitStoragePests`; `src/farmbench/engine/food-safety.ts#disposeContaminatedEggs` (pattern for once-keyed disposal); `src/farmbench/engine/ledger.ts#postOnceKeyedLedgerEntry`. |
| Evidence class | source-verified. |

## Boundedness and residual damage

- **Replant** is paid seed plus machine/crew time; it does not refund the failed season's inputs. The
  replant advice uses the same remaining-season GDD path as settlement
  (`src/farmbench/engine/varieties.ts#remainingSeasonGddForDay`), so a late replant is priced honestly
  rather than resetting the calendar. Residual: the failed stand's history/quality and the lost GDD
  remain.
- **Drying/aeration** is charged once per batch (`dryerBatchOnceKey`) and conserves dry matter
  (`output = qty × (100 − m)/(100 − target)`); a moisture-removing batch resets the aging clock and
  drops the stale aeration equilibrium, but the shrink is irreversible. Residual: lost bushels and
  any heat damage.
- **Storage pest bait** costs 4,000¢, zeroes the structure population and clears contamination flags;
  a missing/uninfested structure or insufficient cash returns `PRECONDITION_FAILED` with no state
  change.
- **Disposal** removes a refused lot at a posted integer-cent cost; there is no free delete.

## Gap

There is **no sorghum-targeted spray recovery** for pest/disease: no sorghum `PEST_PROFILES` entry
means `#profileForCropState` is undefined, so a spray cannot be matched to a sorghum pest guild and
there is no sorghum infection pressure to reduce. Herbicide/mechanical weed control still works
through the weed ladder. See `findings-and-fixes.md` F1.

No duplicate charge was found on these paths: once keys are checked against the journal before cash
or condition writes (`hasLedgerOnceKey` / `postOnceKeyedLedgerEntry`), and the drying batch record is
idempotency-stamped.
